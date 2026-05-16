import numpy as np
from datetime import datetime


def get_credit_recommendations(accounts: list) -> dict:
    """
    Rule-based + weighted scoring model for credit score optimization.
    Key factors (FICO weights):
      - Payment history: 35%
      - Credit utilization: 30%
      - Length of credit: 15%
      - Credit mix: 10%
      - New credit: 10%
    We focus on utilization and payment recommendations since those are actionable.
    """
    credit_accounts = [a for a in accounts if a["account_type"] == "credit" and a.get("credit_limit", 0) > 0]

    if not credit_accounts:
        return {
            "score_estimate": None,
            "recommendations": ["Add a credit card profile to get credit score recommendations."],
            "priority_payments": [],
            "utilization_summary": []
        }

    utilization_data = []
    for acc in credit_accounts:
        utilization = (acc["current_debt"] / acc["credit_limit"]) * 100 if acc["credit_limit"] else 0
        utilization_data.append({
            "account_id": acc["id"],
            "name": acc["name"],
            "debt": acc["current_debt"],
            "limit": acc["credit_limit"],
            "utilization": round(utilization, 1),
            "interest_rate": acc.get("interest_rate", 0) or 0,
            "due_date_day": acc.get("due_date_day"),
        })

    # Score utilization health (target: each card < 30%, total < 10% is ideal)
    total_debt = sum(a["current_debt"] for a in credit_accounts)
    total_limit = sum(a["credit_limit"] for a in credit_accounts)
    overall_utilization = (total_debt / total_limit * 100) if total_limit else 0

    # Estimate rough credit score impact from utilization alone
    if overall_utilization <= 10:
        utilization_score = 150
    elif overall_utilization <= 30:
        utilization_score = 100
    elif overall_utilization <= 50:
        utilization_score = 50
    else:
        utilization_score = 0

    estimated_score_band = _estimate_score_band(utilization_score, overall_utilization)

    # Build priority payment list using avalanche + utilization hybrid
    # Avalanche: pay highest interest first (saves money)
    # Utilization: pay highest % utilization first (boosts score faster)
    for acc in utilization_data:
        # Combined score: 60% weight on utilization, 40% on interest rate
        acc["priority_score"] = (acc["utilization"] * 0.6) + (acc["interest_rate"] * 0.4)

    priority_payments = sorted(utilization_data, key=lambda x: x["priority_score"], reverse=True)

    recommendations = _build_recommendations(utilization_data, overall_utilization, priority_payments)

    return {
        "score_estimate": estimated_score_band,
        "overall_utilization": round(overall_utilization, 1),
        "recommendations": recommendations,
        "priority_payments": [
            {
                "name": p["name"],
                "current_debt": p["debt"],
                "utilization": p["utilization"],
                "suggested_payment": _suggest_payment(p),
                "reason": _payment_reason(p),
            }
            for p in priority_payments
        ],
        "utilization_summary": utilization_data,
    }


def _estimate_score_band(utilization_score: int, utilization_pct: float) -> dict:
    if utilization_pct <= 10:
        return {"band": "Excellent (750+)", "color": "green"}
    elif utilization_pct <= 30:
        return {"band": "Good (700–749)", "color": "blue"}
    elif utilization_pct <= 50:
        return {"band": "Fair (650–699)", "color": "yellow"}
    elif utilization_pct <= 75:
        return {"band": "Poor (580–649)", "color": "orange"}
    else:
        return {"band": "Very Poor (<580)", "color": "red"}


def _suggest_payment(account: dict) -> float:
    """Suggest payment to bring utilization to 30% or pay minimum meaningful amount."""
    target_utilization = 0.30
    target_debt = account["limit"] * target_utilization
    if account["debt"] > target_debt:
        return round(account["debt"] - target_debt, 2)
    return round(account["debt"] * 0.1, 2)  # pay at least 10% if already under 30%


def _payment_reason(account: dict) -> str:
    if account["utilization"] > 75:
        return f"Critical: {account['utilization']}% utilization is severely hurting your score"
    elif account["utilization"] > 30:
        return f"High utilization ({account['utilization']}%) — bring below 30% to improve score"
    elif account["interest_rate"] > 20:
        return f"High APR ({account['interest_rate']}%) — pay down to reduce interest charges"
    return f"Maintaining good utilization ({account['utilization']}%)"


def _build_recommendations(utilization_data: list, overall_utilization: float, priority: list) -> list:
    recs = []

    if overall_utilization > 30:
        recs.append(f"Your overall credit utilization is {overall_utilization:.1f}%. Aim to get it below 30% to boost your score.")

    if overall_utilization > 75:
        recs.append("URGENT: High utilization is the #1 factor dragging down your credit score right now.")

    for acc in utilization_data:
        if acc["utilization"] > 75:
            recs.append(f"Pay down {acc['name']} immediately — {acc['utilization']}% utilization is critical.")
        elif acc["utilization"] > 50:
            recs.append(f"{acc['name']} is at {acc['utilization']}% — try to pay it below 30%.")

    if overall_utilization < 10:
        recs.append("Great job! Your utilization is excellent. Keep balances low and pay on time.")

    if not recs:
        recs.append("Your credit utilization looks healthy. Focus on consistent on-time payments.")

    return recs
