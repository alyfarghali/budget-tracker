import os
import json
import anthropic
from dotenv import load_dotenv

load_dotenv()

client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
MODEL = "claude-sonnet-4-6"


def estimate_taxes(salary: float, freelance: float, investment: float, other: float,
                   filing_status: str, state: str) -> dict:
    total_income = salary + freelance + investment + other

    prompt = f"""You are a tax advisor. Estimate taxes for this person:

Total Annual Income: ${total_income:,.2f}
- W2 Salary: ${salary:,.2f}
- Freelance/Self-employment: ${freelance:,.2f}
- Investment income: ${investment:,.2f}
- Other income: ${other:,.2f}
Filing status: {filing_status}
State: {state}

Return ONLY valid JSON with this exact structure:
{{
  "federal_tax": <number>,
  "state_tax": <number>,
  "self_employment_tax": <number>,
  "total_tax": <number>,
  "effective_rate": <number>,
  "monthly_take_home": <number>,
  "annual_take_home": <number>,
  "notes": "<brief explanation of key factors>"
}}"""

    message = client.messages.create(
        model=MODEL,
        max_tokens=512,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = message.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


def evaluate_purchase(item_name: str, estimated_cost: float, accounts: list,
                      recent_spending: float, monthly_income: float) -> dict:
    account_summary = "\n".join([
        f"- {a['name']} ({a['account_type']}): balance ${a['balance']:,.2f}, "
        f"{'limit $' + str(a['credit_limit']) + ', debt $' + str(a['current_debt']) if a['account_type'] == 'credit' else ''}"
        for a in accounts
    ])

    prompt = f"""You are a personal finance advisor. Evaluate this purchase request:

Item: {item_name}
Estimated cost: ${estimated_cost:,.2f}
Monthly income (take-home): ${monthly_income:,.2f}
Recent 30-day spending: ${recent_spending:,.2f}

Available accounts:
{account_summary}

Return ONLY valid JSON with this exact structure:
{{
  "can_afford": <true or false>,
  "urgency_score": <integer 1-10, where 10 is extremely urgent/necessary>,
  "urgency_label": "<Luxury | Want | Useful | Important | Essential>",
  "recommendation": "<2-3 sentence recommendation>",
  "best_payment_account": "<account name or null>",
  "warning": "<spending warning if relevant, or null>"
}}"""

    message = client.messages.create(
        model=MODEL,
        max_tokens=512,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = message.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)


def spending_coach(transactions: list, accounts: list, monthly_income: float) -> dict:
    category_totals: dict = {}
    for t in transactions:
        cat = t["category"]
        category_totals[cat] = category_totals.get(cat, 0) + t["amount"]

    spending_breakdown = "\n".join([f"- {cat}: ${amt:,.2f}" for cat, amt in category_totals.items()])
    total_spent = sum(category_totals.values())

    credit_accounts = [a for a in accounts if a["account_type"] == "credit"]
    credit_summary = "\n".join([
        f"- {a['name']}: ${a['current_debt']:,.2f} / ${a['credit_limit']:,.2f} limit "
        f"({round(a['current_debt'] / a['credit_limit'] * 100) if a['credit_limit'] else 0}% utilization)"
        for a in credit_accounts
    ]) or "No credit accounts"

    prompt = f"""You are a personal finance coach. Analyze this person's finances:

Monthly take-home income: ${monthly_income:,.2f}
Total spent this month: ${total_spent:,.2f}

Spending breakdown:
{spending_breakdown}

Credit card utilization:
{credit_summary}

Return ONLY valid JSON with this exact structure:
{{
  "overall_status": "<Healthy | Caution | Warning | Critical>",
  "summary": "<1-2 sentence overall assessment>",
  "alerts": ["<alert 1>", "<alert 2>"],
  "stop_spending": ["<category to cut back>"],
  "positive_habits": ["<good habit observed>"],
  "top_advice": "<single most important action to take now>"
}}"""

    message = client.messages.create(
        model=MODEL,
        max_tokens=768,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = message.content[0].text.strip()
    raw = raw.replace("```json", "").replace("```", "").strip()
    return json.loads(raw)
