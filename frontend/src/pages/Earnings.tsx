import { useEffect, useState } from "react";
import { saveEarnings, getEarnings, getTaxEstimate, getProfile } from "../api";
import { Sparkles, DollarSign } from "lucide-react";

export default function Earnings() {
  const [userId, setUserId] = useState<number | null>(null);
  const [form, setForm] = useState({
    salary: "",
    freelance_income: "",
    investment_income: "",
    other_income: "",
    pay_frequency: "monthly",
  });
  const [tax, setTax] = useState<any>(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [taxLoading, setTaxLoading] = useState(false);
  const [taxError, setTaxError] = useState("");

  useEffect(() => {
    getProfile().then((p: any) => {
      if (!p) return;
      setUserId(p.id);
      getEarnings(p.id).then((e: any) => {
        if (e) {
          setForm({
            salary: e.salary || "",
            freelance_income: e.freelance_income || "",
            investment_income: e.investment_income || "",
            other_income: e.other_income || "",
            pay_frequency: e.pay_frequency || "monthly",
          });
        }
      });
    });
  }, []);

  const totalAnnual =
    (parseFloat(form.salary as string) || 0) +
    (parseFloat(form.freelance_income as string) || 0) +
    (parseFloat(form.investment_income as string) || 0) +
    (parseFloat(form.other_income as string) || 0);

  const handleSave = async () => {
    if (!userId) return;
    await saveEarnings(userId, {
      ...form,
      salary: parseFloat(form.salary as string) || 0,
      freelance_income: parseFloat(form.freelance_income as string) || 0,
      investment_income: parseFloat(form.investment_income as string) || 0,
      other_income: parseFloat(form.other_income as string) || 0,
    });
    setSavedMsg("Saved!");
    setTimeout(() => setSavedMsg(""), 2000);
  };

  const handleTaxEstimate = async () => {
    if (!userId) return;
    setTaxLoading(true);
    setTaxError("");
    setTax(null);
    try {
      await handleSave();
      const result = await getTaxEstimate(userId) as any;
      setTax(result);
    } catch (e: any) {
      setTaxError(e.message);
    } finally {
      setTaxLoading(false);
    }
  };

  const Field = ({ label, field }: { label: string; field: keyof typeof form }) => (
    <div>
      <label className="text-xs text-slate-400">{label} (annual $)</label>
      <input
        type="number"
        className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
        value={form[field]}
        onChange={(e) => setForm({ ...form, [field]: e.target.value })}
        placeholder="0.00"
      />
    </div>
  );

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Earnings & Tax Projection</h1>
        <p className="text-slate-400 text-sm">Enter your income sources — AI will estimate your taxes</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Income Form */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-emerald-400" /> Income Sources
          </h2>
          <div className="space-y-4">
            <Field label="W2 Salary" field="salary" />
            <Field label="Freelance / Self-Employment" field="freelance_income" />
            <Field label="Investment Income" field="investment_income" />
            <Field label="Other Income" field="other_income" />
            <div>
              <label className="text-xs text-slate-400">Pay Frequency</label>
              <select
                className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                value={form.pay_frequency}
                onChange={(e) => setForm({ ...form, pay_frequency: e.target.value })}
              >
                {["weekly", "biweekly", "monthly", "annual"].map((f) => (
                  <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 bg-slate-700 rounded-xl p-3 text-center">
            <div className="text-slate-400 text-xs">Total Annual Income</div>
            <div className="text-2xl font-bold text-emerald-400">${totalAnnual.toLocaleString()}</div>
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSave}
              className="flex-1 border border-slate-600 hover:border-emerald-400 text-slate-400 hover:text-emerald-400 py-2 rounded-xl text-sm"
            >
              {savedMsg || "Save"}
            </button>
            <button
              onClick={handleTaxEstimate}
              disabled={taxLoading || totalAnnual === 0}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold py-2 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <Sparkles size={16} />
              {taxLoading ? "Estimating..." : "Estimate Taxes (AI)"}
            </button>
          </div>
          {taxError && <p className="text-red-400 text-sm mt-2">{taxError}</p>}
        </div>

        {/* Tax Results */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <Sparkles size={20} className="text-yellow-400" /> AI Tax Estimate
          </h2>
          {!tax ? (
            <div className="text-center py-16 text-slate-500">
              <Sparkles size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Enter your income and click "Estimate Taxes" to get an AI-powered tax projection.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[
                { label: "Federal Tax", value: `$${(tax.federal_tax || 0).toLocaleString()}`, color: "text-red-400" },
                { label: "State Tax", value: `$${(tax.state_tax || 0).toLocaleString()}`, color: "text-orange-400" },
                { label: "Self-Employment Tax", value: `$${(tax.self_employment_tax || 0).toLocaleString()}`, color: "text-yellow-400" },
                { label: "Total Tax", value: `$${(tax.total_tax || 0).toLocaleString()}`, color: "text-red-400", bold: true },
                { label: "Effective Rate", value: `${tax.effective_rate || 0}%`, color: "text-slate-300" },
                { label: "Monthly Take-Home", value: `$${(tax.monthly_take_home || 0).toLocaleString()}`, color: "text-emerald-400", bold: true },
                { label: "Annual Take-Home", value: `$${(tax.annual_take_home || 0).toLocaleString()}`, color: "text-emerald-400" },
              ].map((row) => (
                <div key={row.label} className="flex justify-between items-center bg-slate-700 rounded-lg px-4 py-2">
                  <span className="text-sm text-slate-400">{row.label}</span>
                  <span className={`text-sm font-${row.bold ? "bold" : "medium"} ${row.color}`}>{row.value}</span>
                </div>
              ))}
              {tax.notes && (
                <div className="bg-slate-700 rounded-xl p-3 mt-3">
                  <p className="text-xs text-slate-400">{tax.notes}</p>
                </div>
              )}
              <p className="text-xs text-slate-500 mt-2">* Estimates only. Consult a tax professional for official advice.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
