import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProfile, createAccount } from "../api";
import { PlusCircle, Trash2, ChevronRight } from "lucide-react";

const ACCOUNT_TYPES = ["checking", "savings", "debit", "credit"];

const emptyAccount = () => ({
  name: "",
  account_type: "checking",
  balance: "",
  credit_limit: "",
  current_debt: "",
  interest_rate: "",
  paid_by: "self",
  due_date_day: "",
});

export default function Setup() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState({ name: "", filing_status: "single", state: "CA" });
  const [accounts, setAccounts] = useState([emptyAccount()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const addAccount = () => setAccounts((prev) => [...prev, emptyAccount()]);
  const removeAccount = (i: number) => setAccounts((prev) => prev.filter((_, idx) => idx !== i));
  const updateAccount = (i: number, field: string, value: string) => {
    setAccounts((prev) => prev.map((acc, idx) => idx === i ? { ...acc, [field]: value } : acc));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      await createProfile(profile);
      for (const acc of accounts) {
        if (!acc.name) continue;
        await createAccount({
          ...acc,
          balance: parseFloat(acc.balance as string) || 0,
          credit_limit: acc.credit_limit ? parseFloat(acc.credit_limit as string) : null,
          current_debt: parseFloat(acc.current_debt as string) || 0,
          interest_rate: acc.interest_rate ? parseFloat(acc.interest_rate as string) : null,
          due_date_day: acc.due_date_day ? parseInt(acc.due_date_day as string) : null,
        });
      }
      navigate("/dashboard");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-emerald-400">Budget Tracker</h1>
          <p className="text-slate-400 mt-1">Let's set up your financial profile</p>
          <div className="flex justify-center gap-2 mt-4">
            {[1, 2].map((s) => (
              <div key={s} className={`h-2 w-16 rounded-full ${s <= step ? "bg-emerald-400" : "bg-slate-700"}`} />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="bg-slate-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-4">Your Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400">Full Name</label>
                <input
                  className="w-full mt-1 bg-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  placeholder="Your name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-slate-400">Filing Status</label>
                  <select
                    className="w-full mt-1 bg-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={profile.filing_status}
                    onChange={(e) => setProfile({ ...profile, filing_status: e.target.value })}
                  >
                    <option value="single">Single</option>
                    <option value="married">Married Filing Jointly</option>
                    <option value="head_of_household">Head of Household</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-slate-400">State</label>
                  <input
                    className="w-full mt-1 bg-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    value={profile.state}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value.toUpperCase() })}
                    placeholder="CA"
                    maxLength={2}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={!profile.name}
              className="mt-6 w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2"
            >
              Next: Add Accounts <ChevronRight size={18} />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="bg-slate-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-4">Your Accounts & Cards</h2>
            <p className="text-slate-400 text-sm mb-4">Add all your bank accounts, debit cards, and credit cards.</p>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {accounts.map((acc, i) => (
                <div key={i} className="bg-slate-700 rounded-xl p-4 relative">
                  <button
                    onClick={() => removeAccount(i)}
                    className="absolute top-3 right-3 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs text-slate-400">Account Name</label>
                      <input
                        className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        value={acc.name}
                        onChange={(e) => updateAccount(i, "name", e.target.value)}
                        placeholder="e.g. Chase Sapphire, BofA Checking"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Type</label>
                      <select
                        className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        value={acc.account_type}
                        onChange={(e) => updateAccount(i, "account_type", e.target.value)}
                      >
                        {ACCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Paid By</label>
                      <select
                        className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        value={acc.paid_by}
                        onChange={(e) => updateAccount(i, "paid_by", e.target.value)}
                      >
                        <option value="self">Me</option>
                        <option value="parents">Parents</option>
                        <option value="shared">Shared</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Current Balance ($)</label>
                      <input
                        type="number"
                        className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                        value={acc.balance}
                        onChange={(e) => updateAccount(i, "balance", e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    {acc.account_type === "credit" && (
                      <>
                        <div>
                          <label className="text-xs text-slate-400">Credit Limit ($)</label>
                          <input
                            type="number"
                            className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                            value={acc.credit_limit}
                            onChange={(e) => updateAccount(i, "credit_limit", e.target.value)}
                            placeholder="5000"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-400">Current Debt ($)</label>
                          <input
                            type="number"
                            className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                            value={acc.current_debt}
                            onChange={(e) => updateAccount(i, "current_debt", e.target.value)}
                            placeholder="0.00"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-400">APR (%)</label>
                          <input
                            type="number"
                            className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                            value={acc.interest_rate}
                            onChange={(e) => updateAccount(i, "interest_rate", e.target.value)}
                            placeholder="22.99"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-400">Due Date (day of month)</label>
                          <input
                            type="number"
                            min={1} max={31}
                            className="w-full mt-1 bg-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
                            value={acc.due_date_day}
                            onChange={(e) => updateAccount(i, "due_date_day", e.target.value)}
                            placeholder="15"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={addAccount}
              className="mt-4 w-full border border-dashed border-slate-600 hover:border-emerald-400 text-slate-400 hover:text-emerald-400 py-2 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <PlusCircle size={16} /> Add Another Account
            </button>

            {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setStep(1)}
                className="flex-1 border border-slate-600 hover:border-slate-400 text-slate-400 py-3 rounded-xl"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-semibold py-3 rounded-xl"
              >
                {loading ? "Saving..." : "Save & Continue"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
