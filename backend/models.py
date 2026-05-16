from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    filing_status = Column(String, default="single")  # single, married, head_of_household
    state = Column(String, default="CA")
    created_at = Column(DateTime, default=datetime.utcnow)

    accounts = relationship("Account", back_populates="user")
    earnings = relationship("EarningsProfile", back_populates="user")


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user_profiles.id"))
    name = Column(String, nullable=False)           # e.g. "Chase Sapphire", "BofA Checking"
    account_type = Column(String, nullable=False)   # debit, credit, savings, checking
    balance = Column(Float, default=0.0)
    credit_limit = Column(Float, nullable=True)     # only for credit cards
    current_debt = Column(Float, default=0.0)       # only for credit cards
    interest_rate = Column(Float, nullable=True)    # APR %
    paid_by = Column(String, default="self")        # self, parents, shared
    due_date_day = Column(Integer, nullable=True)   # day of month bill is due
    is_active = Column(Boolean, default=True)

    user = relationship("UserProfile", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"))
    date = Column(DateTime, default=datetime.utcnow)
    vendor = Column(String, nullable=False)
    category = Column(String, nullable=False)       # food, transport, entertainment, etc.
    amount = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    account = relationship("Account", back_populates="transactions")
    food_detail = relationship("FoodDetail", back_populates="transaction", uselist=False)


class FoodDetail(Base):
    __tablename__ = "food_details"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), unique=True)
    item_name = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    unit = Column(String, default="item")           # item, lb, oz, kg, etc.
    cost_per_unit = Column(Float, nullable=False)

    transaction = relationship("Transaction", back_populates="food_detail")


class EarningsProfile(Base):
    __tablename__ = "earnings_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user_profiles.id"))
    salary = Column(Float, default=0.0)
    freelance_income = Column(Float, default=0.0)
    investment_income = Column(Float, default=0.0)
    other_income = Column(Float, default=0.0)
    pay_frequency = Column(String, default="monthly")  # weekly, biweekly, monthly, annual
    updated_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("UserProfile", back_populates="earnings")


class PurchaseEvaluation(Base):
    __tablename__ = "purchase_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String, nullable=False)
    estimated_cost = Column(Float, nullable=False)
    urgency_score = Column(Integer, nullable=True)      # 1-10 from AI
    can_afford = Column(Boolean, nullable=True)
    ai_recommendation = Column(Text, nullable=True)
    recommended_account_id = Column(Integer, ForeignKey("accounts.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
