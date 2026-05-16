import { useEffect, useState } from "react";
import { getDashboard, getProfile } from "../api";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingDown, CreditCard, DollarSign, Wallet } from "lucide-react";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

const UTIL_COLOR = (pct: number) => {
  if (pct <= 30) return "text-emerald-400";
  if (pct <= 60) return "text-yellow-400";
  return "text-red-400";
};

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getProfile(), getDashboard(1)]).then(([p, d]) => {
      setProfile(p);
      setData(d);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-slate-400">Loading dashboard...</div>;
  if (!data) return <div className="p-8 text-slate-400">No data found.</div>;

  const categoryData = Object.entries(data.spending_by_category || {}).map(([name, value]) => ({
    name,
    value: Math.round(value as number * 100) / 100,
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          Hey, {profile?.name} 👋
        </h1>
        <p className="text-slate-400 text-sm">Here's your financial snapshot</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Balance", value: `$${data.total_balance.toLocaleString()}`, icon: <DollarSign size={20} />, color: "text-emerald-400" },
          { label: "Total Debt", value: `$${data.total_debt.toLocaleString()}`, icon: <CreditCard size={20} />, color: "text-red-400" },
          { label: "Net Worth", value: `$${data.net_worth.toLocaleString()}`, icon: <Wallet size={20} />, color: data.net_worth >= 0 ? "text-emerald-400" : "text-red-400" },
          { label: "Spent This Month", value: `$${data.monthly_spending.toLocaleString()}`, icon: <TrendingDown size={20} />, color: "text-yellow-400" },
        ].map((card) => (
          <div key={card.label} className="bg-slate-800 rounded-xl p-4">
            <div className={`${card.color} mb-1`}>{card.icon}</div>
            <div className={`text-xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-slate-400 text-xs mt-1">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Accounts */}
        <div className="bg-slate-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">Accounts</h2>
          <div className="space-y-3">
            {data.accounts.map((acc: any) => (
              <div key={acc.id} className="flex items-center justify-between bg-slate-700 rounded-lg px-4 py-3">
                <div>
                  <div className="font-medium text-sm">{acc.name}</div>
                  <div className="text-xs text-slate-400 capitalize">{acc.account_type} · {acc.paid_by}</div>
                </div>
                <div className="text-right">
                  {acc.account_type === "credit" ? (
                    <>
                      <div className={`font-semibold text-sm ${UTIL_COLOR(acc.current_debt / acc.credit_limit * 100)}`}>
                        ${acc.current_debt.toLocaleString()} debt
                      </div>
                      <div className="text-xs text-slate-400">
                        {acc.credit_limit ? `${Math.round(acc.current_debt / acc.credit_limit * 100)}% of $${acc.credit_limit.toLocaleString()}` : "No limit set"}
                      </div>
                    </>
                  ) : (
                    <div className="font-semibold text-emerald-400 text-sm">
                      ${acc.balance.toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Spending Chart */}
        <div className="bg-slate-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">Spending This Month</h2>
          {categoryData.length === 0 ? (
            <div className="text-slate-500 text-sm text-center py-8">No transactions logged yet</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name }) => name}>
                    {categoryData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => `$${v}`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-3 space-y-1">
                {categoryData.map((item, i) => (
                  <div key={item.name} className="flex justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full inline-block" style={{ background: COLORS[i % COLORS.length] }} />
                      {item.name}
                    </span>
                    <span className="text-slate-300">${item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Credit Utilization Bar */}
      {data.total_credit_limit > 0 && (
        <div className="mt-6 bg-slate-800 rounded-xl p-5">
          <div className="flex justify-between mb-2">
            <h2 className="text-lg font-semibold">Overall Credit Utilization</h2>
            <span className={`font-bold ${UTIL_COLOR(data.overall_utilization)}`}>
              {data.overall_utilization}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${data.overall_utilization <= 30 ? "bg-emerald-400" : data.overall_utilization <= 60 ? "bg-yellow-400" : "bg-red-400"}`}
              style={{ width: `${Math.min(data.overall_utilization, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>$0</span>
            <span className="text-emerald-400">Target: &lt;30%</span>
            <span>${data.total_credit_limit.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
