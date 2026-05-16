import { useEffect, useState } from "react";
import { addTransaction, getTransactions, getAccounts } from "../api";
import { PlusCircle, Receipt } from "lucide-react";

const CATEGORIES = ["food", "transport", "entertainment", "shopping", "utilities", "health", "education", "other"];

const emptyForm = () => ({
  account_id: "",
  date: new Date().toISOString().slice(0, 10),
  vendor: "",
  category: "food",
  amount: "",
  notes: "",
  food_detail: { item_name: "", quantity: "", unit: "item", cost_per_unit: "" },
});

export default function Transactions() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [form, setForm] = useState(emptyForm());
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getTransactions(), getAccounts()]).then(([tx, acc]) => {
      setTransactions(tx);
      setAccounts(acc);
      if (acc.length > 0) setForm((f) => ({ ...f, account_id: acc[0].id.toString() }));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload: any = {
        account_id: parseInt(form.account_id),
        date: form.date,
        vendor: form.vendor,
        category: form.category,
        amount: parseFloat(form.amount),
        notes: form.notes || null,
      };

      if (form.category === "food" && form.food_detail.item_name) {
        payload.food_detail = {
          item_name: form.food_detail.item_name,
          quantity: parseFloat(form.food_detail.quantity) || 1,
          unit: form.food_detail.unit,
          cost_per_unit: parseFloat(form.food_detail.cost_per_unit) || payload.amount,
        };
      }

      const newTx = await addTransaction(payload) as any;
      setTransactions((prev) => [newTx, ...prev]);
      setForm(emptyForm());
      setShowForm(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const setFoodField = (field: string, value: string) => {
    setForm((f) => ({ ...f, food_detail: { ...f.food_detail, [field]: value } }));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Transactions</h1>
          <p className="text-slate-400 text-sm">Log and review your expenses</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-2"
        >
          <PlusCircle size={18} /> Add Expense
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-800 rounded-2xl p-6 mb-6 space-y-4">
          <h2 className="font-semibold text-lg">New Transaction</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400">Date</label>
              <input
                type="date"
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Pay With</label>
              <select
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.account_id}
                onChange={(e) => setForm({ ...form, account_id: e.target.value })}
                required
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({a.account_type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Vendor</label>
              <input
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                placeholder="e.g. Whole Foods"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Category</label>
              <select
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Amount ($)</label>
              <input
                type="number"
                step="0.01"
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Notes (optional)</label>
              <input
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional note"
              />
            </div>
          </div>

          {form.category === "food" && (
            <div className="bg-slate-700 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-emerald-400 mb-3">Food Details</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Item Name</label>
                  <input
                    className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={form.food_detail.item_name}
                    onChange={(e) => setFoodField("item_name", e.target.value)}
                    placeholder="e.g. Chicken Breast"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Unit</label>
                  <select
                    className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={form.food_detail.unit}
                    onChange={(e) => setFoodField("unit", e.target.value)}
                  >
                    {["item", "lb", "oz", "kg", "g", "pack", "dozen", "can", "bottle"].map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Quantity</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={form.food_detail.quantity}
                    onChange={(e) => setFoodField("quantity", e.target.value)}
                    placeholder="1"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Cost per {form.food_detail.unit} ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={form.food_detail.cost_per_unit}
                    onChange={(e) => setFoodField("cost_per_unit", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          )}

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { setShowForm(false); setForm(emptyForm()); }}
              className="flex-1 border border-slate-600 text-slate-400 py-2 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold py-2 rounded-xl"
            >
              {loading ? "Saving..." : "Add Transaction"}
            </button>
          </div>
        </form>
      )}

      {/* Transaction List */}
      <div className="space-y-2">
        {transactions.length === 0 ? (
          <div className="text-center text-slate-500 py-12 bg-slate-800 rounded-xl">
            <Receipt size={40} className="mx-auto mb-3 opacity-30" />
            No transactions yet. Add your first expense above.
          </div>
        ) : (
          transactions.map((tx) => (
            <div key={tx.id} className="bg-slate-800 rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="text-xs text-slate-500 w-20">{tx.date?.slice(0, 10)}</div>
                <div>
                  <div className="font-medium text-sm">{tx.vendor}</div>
                  <div className="text-xs text-slate-400 flex gap-2">
                    <span className="capitalize bg-slate-700 px-2 py-0.5 rounded">{tx.category}</span>
                    <span>{tx.account_name}</span>
                    {tx.food_detail && (
                      <span className="text-emerald-400">
                        {tx.food_detail.quantity} {tx.food_detail.unit} · ${tx.food_detail.cost_per_unit}/{tx.food_detail.unit}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-red-400 font-semibold">-${tx.amount.toFixed(2)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
