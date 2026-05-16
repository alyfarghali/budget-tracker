import io
import csv
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter


def _header_style(ws, row, headers: list, fill_color: str = "2D6A4F"):
    fill = PatternFill(start_color=fill_color, end_color=fill_color, fill_type="solid")
    font = Font(bold=True, color="FFFFFF")
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=row, column=col, value=header)
        cell.fill = fill
        cell.font = font
        cell.alignment = Alignment(horizontal="center")


def _auto_width(ws):
    for col in ws.columns:
        max_len = max((len(str(cell.value)) for cell in col if cell.value), default=10)
        ws.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 4, 40)


def generate_excel(profile: dict, accounts: list, transactions: list, tax_data: dict | None) -> bytes:
    wb = Workbook()

    # ── Sheet 1: Profile & Accounts ──────────────────────────────────────────
    ws_profile = wb.active
    ws_profile.title = "Profile & Accounts"

    ws_profile["A1"] = "Budget Tracker — Financial Profile"
    ws_profile["A1"].font = Font(bold=True, size=14)
    ws_profile["A2"] = f"Name: {profile.get('name', '')}"
    ws_profile["A3"] = f"Filing Status: {profile.get('filing_status', '')}"
    ws_profile["A4"] = f"State: {profile.get('state', '')}"

    ws_profile.append([])
    headers = ["Account Name", "Type", "Balance", "Credit Limit", "Current Debt",
               "Utilization %", "APR %", "Paid By", "Due Date Day"]
    _header_style(ws_profile, ws_profile.max_row + 1, headers)

    for acc in accounts:
        utilization = ""
        if acc["account_type"] == "credit" and acc.get("credit_limit"):
            utilization = round(acc["current_debt"] / acc["credit_limit"] * 100, 1)
        ws_profile.append([
            acc["name"], acc["account_type"], acc["balance"],
            acc.get("credit_limit", ""), acc.get("current_debt", ""),
            utilization, acc.get("interest_rate", ""), acc.get("paid_by", ""),
            acc.get("due_date_day", "")
        ])
    _auto_width(ws_profile)

    # ── Sheet 2: All Transactions ─────────────────────────────────────────────
    ws_tx = wb.create_sheet("All Transactions")
    tx_headers = ["Date", "Vendor", "Category", "Amount", "Account", "Notes",
                  "Food Item", "Quantity", "Unit", "Cost/Unit"]
    _header_style(ws_tx, 1, tx_headers, fill_color="1B4332")

    for t in transactions:
        food = t.get("food_detail") or {}
        ws_tx.append([
            t["date"], t["vendor"], t["category"], t["amount"],
            t.get("account_name", ""), t.get("notes", ""),
            food.get("item_name", ""), food.get("quantity", ""),
            food.get("unit", ""), food.get("cost_per_unit", "")
        ])
    _auto_width(ws_tx)

    # ── Sheet 3: Spending by Card ─────────────────────────────────────────────
    ws_card = wb.create_sheet("By Card")
    card_totals: dict = {}
    for t in transactions:
        name = t.get("account_name", "Unknown")
        card_totals[name] = card_totals.get(name, 0) + t["amount"]

    _header_style(ws_card, 1, ["Account", "Total Spent"], fill_color="1B4332")
    for acc_name, total in card_totals.items():
        ws_card.append([acc_name, round(total, 2)])
    _auto_width(ws_card)

    # ── Sheet 4: Food Detail ──────────────────────────────────────────────────
    ws_food = wb.create_sheet("Food Detail")
    food_headers = ["Date", "Vendor", "Item", "Quantity", "Unit", "Cost/Unit", "Total"]
    _header_style(ws_food, 1, food_headers, fill_color="52B788")

    for t in transactions:
        if t.get("food_detail"):
            f = t["food_detail"]
            ws_food.append([
                t["date"], t["vendor"], f.get("item_name", ""),
                f.get("quantity", ""), f.get("unit", ""),
                f.get("cost_per_unit", ""), t["amount"]
            ])
    _auto_width(ws_food)

    # ── Sheet 5: Tax Projection ───────────────────────────────────────────────
    ws_tax = wb.create_sheet("Tax Projection")
    if tax_data:
        _header_style(ws_tax, 1, ["Field", "Amount"], fill_color="1B4332")
        fields = [
            ("Federal Tax", tax_data.get("federal_tax")),
            ("State Tax", tax_data.get("state_tax")),
            ("Self-Employment Tax", tax_data.get("self_employment_tax")),
            ("Total Tax", tax_data.get("total_tax")),
            ("Effective Rate", f"{tax_data.get('effective_rate', 0)}%"),
            ("Monthly Take-Home", tax_data.get("monthly_take_home")),
            ("Annual Take-Home", tax_data.get("annual_take_home")),
            ("Notes", tax_data.get("notes")),
        ]
        for field, value in fields:
            ws_tax.append([field, value])
    else:
        ws_tax["A1"] = "No tax projection data yet. Use the Earnings section to generate it."
    _auto_width(ws_tax)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.read()


def generate_csv(transactions: list) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Vendor", "Category", "Amount", "Account",
                     "Notes", "Food Item", "Quantity", "Unit", "Cost/Unit"])
    for t in transactions:
        food = t.get("food_detail") or {}
        writer.writerow([
            t["date"], t["vendor"], t["category"], t["amount"],
            t.get("account_name", ""), t.get("notes", ""),
            food.get("item_name", ""), food.get("quantity", ""),
            food.get("unit", ""), food.get("cost_per_unit", "")
        ])
    return output.getvalue()
