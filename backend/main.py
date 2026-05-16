from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, Response
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import io

from database import engine, get_db, Base
import models
from ai import estimate_taxes, evaluate_purchase, spending_coach
from ml import get_credit_recommendations
from excel_export import generate_excel, generate_csv

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Budget Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic Schemas ──────────────────────────────────────────────────────────

class UserProfileCreate(BaseModel):
    name: str
    filing_status: str = "single"
    state: str = "CA"


class AccountCreate(BaseModel):
    name: str
    account_type: str
    balance: float = 0.0
    credit_limit: Optional[float] = None
    current_debt: float = 0.0
    interest_rate: Optional[float] = None
    paid_by: str = "self"
    due_date_day: Optional[int] = None


class AccountUpdate(BaseModel):
    balance: Optional[float] = None
    current_debt: Optional[float] = None


class FoodDetailCreate(BaseModel):
    item_name: str
    quantity: float
    unit: str = "item"
    cost_per_unit: float


class TransactionCreate(BaseModel):
    account_id: int
    date: Optional[str] = None
    vendor: str
    category: str
    amount: float
    notes: Optional[str] = None
    food_detail: Optional[FoodDetailCreate] = None


class EarningsCreate(BaseModel):
    salary: float = 0.0
    freelance_income: float = 0.0
    investment_income: float = 0.0
    other_income: float = 0.0
    pay_frequency: str = "monthly"


class TaxEstimateRequest(BaseModel):
    user_id: int


class PurchaseEvalRequest(BaseModel):
    user_id: int
    item_name: str
    estimated_cost: float


# ── Helper ────────────────────────────────────────────────────────────────────

def _serialize_account(acc: models.Account) -> dict:
    return {
        "id": acc.id,
        "name": acc.name,
        "account_type": acc.account_type,
        "balance": acc.balance,
        "credit_limit": acc.credit_limit,
        "current_debt": acc.current_debt,
        "interest_rate": acc.interest_rate,
        "paid_by": acc.paid_by,
        "due_date_day": acc.due_date_day,
        "is_active": acc.is_active,
    }


def _serialize_transaction(t: models.Transaction, account_name: str = "") -> dict:
    result = {
        "id": t.id,
        "account_id": t.account_id,
        "account_name": account_name,
        "date": t.date.isoformat() if t.date else None,
        "vendor": t.vendor,
        "category": t.category,
        "amount": t.amount,
        "notes": t.notes,
    }
    if t.food_detail:
        result["food_detail"] = {
            "item_name": t.food_detail.item_name,
            "quantity": t.food_detail.quantity,
            "unit": t.food_detail.unit,
            "cost_per_unit": t.food_detail.cost_per_unit,
        }
    else:
        result["food_detail"] = None
    return result


# ── Profile Routes ────────────────────────────────────────────────────────────

@app.post("/profile")
def create_profile(data: UserProfileCreate, db: Session = Depends(get_db)):
    existing = db.query(models.UserProfile).first()
    if existing:
        existing.name = data.name
        existing.filing_status = data.filing_status
        existing.state = data.state
        db.commit()
        db.refresh(existing)
        return {"id": existing.id, "name": existing.name}
    profile = models.UserProfile(**data.model_dump())
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return {"id": profile.id, "name": profile.name}


@app.get("/profile")
def get_profile(db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).first()
    if not profile:
        return None
    return {
        "id": profile.id,
        "name": profile.name,
        "filing_status": profile.filing_status,
        "state": profile.state,
    }


# ── Account Routes ────────────────────────────────────────────────────────────

@app.post("/accounts")
def create_account(data: AccountCreate, db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Create a profile first")
    acc = models.Account(user_id=profile.id, **data.model_dump())
    db.add(acc)
    db.commit()
    db.refresh(acc)
    return _serialize_account(acc)


@app.get("/accounts")
def list_accounts(db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(models.Account.is_active == True).all()
    return [_serialize_account(a) for a in accounts]


@app.patch("/accounts/{account_id}")
def update_account_balance(account_id: int, data: AccountUpdate, db: Session = Depends(get_db)):
    acc = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    if data.balance is not None:
        acc.balance = data.balance
    if data.current_debt is not None:
        acc.current_debt = data.current_debt
    db.commit()
    db.refresh(acc)
    return _serialize_account(acc)


@app.delete("/accounts/{account_id}")
def delete_account(account_id: int, db: Session = Depends(get_db)):
    acc = db.query(models.Account).filter(models.Account.id == account_id).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    acc.is_active = False
    db.commit()
    return {"ok": True}


# ── Transaction Routes ────────────────────────────────────────────────────────

@app.post("/transactions")
def add_transaction(data: TransactionCreate, db: Session = Depends(get_db)):
    acc = db.query(models.Account).filter(models.Account.id == data.account_id).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")

    tx_date = datetime.fromisoformat(data.date) if data.date else datetime.utcnow()

    tx = models.Transaction(
        account_id=data.account_id,
        date=tx_date,
        vendor=data.vendor,
        category=data.category,
        amount=data.amount,
        notes=data.notes,
    )
    db.add(tx)
    db.flush()

    if data.food_detail:
        food = models.FoodDetail(
            transaction_id=tx.id,
            **data.food_detail.model_dump()
        )
        db.add(food)

    # Update account balance / debt
    if acc.account_type == "credit":
        acc.current_debt += data.amount
    else:
        acc.balance -= data.amount

    db.commit()
    db.refresh(tx)
    return _serialize_transaction(tx, account_name=acc.name)


@app.get("/transactions")
def list_transactions(account_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Transaction)
    if account_id:
        query = query.filter(models.Transaction.account_id == account_id)
    transactions = query.order_by(models.Transaction.date.desc()).all()

    account_map = {a.id: a.name for a in db.query(models.Account).all()}
    return [_serialize_transaction(t, account_map.get(t.account_id, "")) for t in transactions]


# ── Earnings Routes ───────────────────────────────────────────────────────────

@app.post("/earnings/{user_id}")
def save_earnings(user_id: int, data: EarningsCreate, db: Session = Depends(get_db)):
    existing = db.query(models.EarningsProfile).filter(models.EarningsProfile.user_id == user_id).first()
    if existing:
        for field, value in data.model_dump().items():
            setattr(existing, field, value)
        existing.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return existing.id
    earnings = models.EarningsProfile(user_id=user_id, **data.model_dump())
    db.add(earnings)
    db.commit()
    db.refresh(earnings)
    return earnings.id


@app.get("/earnings/{user_id}")
def get_earnings(user_id: int, db: Session = Depends(get_db)):
    e = db.query(models.EarningsProfile).filter(models.EarningsProfile.user_id == user_id).first()
    if not e:
        return None
    return {
        "salary": e.salary,
        "freelance_income": e.freelance_income,
        "investment_income": e.investment_income,
        "other_income": e.other_income,
        "pay_frequency": e.pay_frequency,
    }


# ── AI Routes ─────────────────────────────────────────────────────────────────

@app.post("/ai/tax-estimate")
def tax_estimate(req: TaxEstimateRequest, db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).filter(models.UserProfile.id == req.user_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    earnings = db.query(models.EarningsProfile).filter(models.EarningsProfile.user_id == req.user_id).first()
    if not earnings:
        raise HTTPException(status_code=400, detail="Save earnings data first")
    result = estimate_taxes(
        salary=earnings.salary,
        freelance=earnings.freelance_income,
        investment=earnings.investment_income,
        other=earnings.other_income,
        filing_status=profile.filing_status,
        state=profile.state,
    )
    return result


@app.post("/ai/evaluate-purchase")
def evaluate(req: PurchaseEvalRequest, db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(
        models.Account.user_id == req.user_id,
        models.Account.is_active == True
    ).all()

    earnings = db.query(models.EarningsProfile).filter(
        models.EarningsProfile.user_id == req.user_id
    ).first()

    from datetime import datetime, timedelta
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    account_ids = [a.id for a in accounts]
    recent_tx = db.query(models.Transaction).filter(
        models.Transaction.account_id.in_(account_ids),
        models.Transaction.date >= thirty_days_ago
    ).all()
    recent_spending = sum(t.amount for t in recent_tx)

    monthly_income = 0.0
    if earnings:
        total_annual = earnings.salary + earnings.freelance_income + earnings.investment_income + earnings.other_income
        monthly_income = total_annual / 12

    result = evaluate_purchase(
        item_name=req.item_name,
        estimated_cost=req.estimated_cost,
        accounts=[_serialize_account(a) for a in accounts],
        recent_spending=recent_spending,
        monthly_income=monthly_income,
    )

    # Save evaluation to DB
    eval_record = models.PurchaseEvaluation(
        item_name=req.item_name,
        estimated_cost=req.estimated_cost,
        urgency_score=result.get("urgency_score"),
        can_afford=result.get("can_afford"),
        ai_recommendation=result.get("recommendation"),
    )
    db.add(eval_record)
    db.commit()

    return result


@app.post("/ai/spending-coach/{user_id}")
def coach(user_id: int, db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(
        models.Account.user_id == user_id,
        models.Account.is_active == True
    ).all()
    earnings = db.query(models.EarningsProfile).filter(
        models.EarningsProfile.user_id == user_id
    ).first()

    from datetime import timedelta
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    account_ids = [a.id for a in accounts]
    recent_tx = db.query(models.Transaction).filter(
        models.Transaction.account_id.in_(account_ids),
        models.Transaction.date >= thirty_days_ago
    ).all()

    monthly_income = 0.0
    if earnings:
        total_annual = earnings.salary + earnings.freelance_income + earnings.investment_income + earnings.other_income
        monthly_income = total_annual / 12

    account_map = {a.id: a.name for a in accounts}
    result = spending_coach(
        transactions=[_serialize_transaction(t, account_map.get(t.account_id, "")) for t in recent_tx],
        accounts=[_serialize_account(a) for a in accounts],
        monthly_income=monthly_income,
    )
    return result


# ── ML Route ──────────────────────────────────────────────────────────────────

@app.get("/ml/credit-recommendations/{user_id}")
def credit_recommendations(user_id: int, db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(
        models.Account.user_id == user_id,
        models.Account.is_active == True
    ).all()
    return get_credit_recommendations([_serialize_account(a) for a in accounts])


# ── Dashboard Summary ─────────────────────────────────────────────────────────

@app.get("/dashboard/{user_id}")
def dashboard(user_id: int, db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(
        models.Account.user_id == user_id,
        models.Account.is_active == True
    ).all()

    total_balance = sum(a.balance for a in accounts if a.account_type in ("checking", "savings", "debit"))
    total_debt = sum(a.current_debt for a in accounts if a.account_type == "credit")
    total_limit = sum(a.credit_limit for a in accounts if a.account_type == "credit" and a.credit_limit)
    net_worth = total_balance - total_debt

    from datetime import timedelta
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    account_ids = [a.id for a in accounts]
    recent_tx = db.query(models.Transaction).filter(
        models.Transaction.account_id.in_(account_ids),
        models.Transaction.date >= thirty_days_ago
    ).all()

    category_totals: dict = {}
    for t in recent_tx:
        category_totals[t.category] = category_totals.get(t.category, 0) + t.amount

    return {
        "total_balance": round(total_balance, 2),
        "total_debt": round(total_debt, 2),
        "total_credit_limit": round(total_limit, 2),
        "overall_utilization": round(total_debt / total_limit * 100, 1) if total_limit else 0,
        "net_worth": round(net_worth, 2),
        "monthly_spending": round(sum(t.amount for t in recent_tx), 2),
        "spending_by_category": category_totals,
        "accounts": [_serialize_account(a) for a in accounts],
    }


# ── Export Routes ─────────────────────────────────────────────────────────────

@app.get("/export/xlsx/{user_id}")
def export_xlsx(user_id: int, db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).filter(models.UserProfile.id == user_id).first()
    accounts = db.query(models.Account).filter(models.Account.user_id == user_id).all()
    account_ids = [a.id for a in accounts]
    account_map = {a.id: a.name for a in accounts}
    transactions = db.query(models.Transaction).filter(
        models.Transaction.account_id.in_(account_ids)
    ).order_by(models.Transaction.date.desc()).all()

    profile_dict = {"name": profile.name, "filing_status": profile.filing_status, "state": profile.state} if profile else {}
    accounts_list = [_serialize_account(a) for a in accounts]
    tx_list = [_serialize_transaction(t, account_map.get(t.account_id, "")) for t in transactions]

    file_bytes = generate_excel(profile_dict, accounts_list, tx_list, None)
    return Response(
        content=file_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=budget_tracker.xlsx"}
    )


@app.get("/export/csv/{user_id}")
def export_csv(user_id: int, db: Session = Depends(get_db)):
    accounts = db.query(models.Account).filter(models.Account.user_id == user_id).all()
    account_ids = [a.id for a in accounts]
    account_map = {a.id: a.name for a in accounts}
    transactions = db.query(models.Transaction).filter(
        models.Transaction.account_id.in_(account_ids)
    ).order_by(models.Transaction.date.desc()).all()

    tx_list = [_serialize_transaction(t, account_map.get(t.account_id, "")) for t in transactions]
    csv_content = generate_csv(tx_list)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=transactions.csv"}
    )
