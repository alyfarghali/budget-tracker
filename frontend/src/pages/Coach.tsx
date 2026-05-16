import { useState } from "react";
import { getSpendingCoach, getCreditRecommendations, evaluatePurchase } from "../api";
import { Bot, CreditCard, ShoppingCart, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";

const STATUS_COLOR: Record<string, string> = {
  Healthy: "text-emerald-400 border-emerald-400",
  Caution: "text-yellow-400 border-yellow-400",
  Warning: "text-orange-400 border-orange-400",
  Critical: "text-red-400 border-red-400",
};

export default function Coach() {
  const [coach, setCoach] = useState<any>(null);
  const [credit, setCredit] = useState<any>(null);
  const [purchase, setPurchase] = useState<any>(null);
  const [purchaseForm, setPurchaseForm] = useState({ item: "", cost: "" });
  const [loading, setLoading] = useState({ coach: false, credit: false, purchase: false });

  const runCoach = async () => {
    setLoading((l) => ({ ...l, coach: true }));
    try {
      const result = await getSpendingCoach(1) as any;
      setCoach(result);
    } finally {
      setLoading((l) => ({ ...l, coach: false }));
    }
  };

  const runCredit = async () => {
    setLoading((l) => ({ ...l, credit: true }));
    try {
      const result = await getCreditRecommendations(1) as any;
      setCredit(result);
    } finally {
      setLoading((l) => ({ ...l, credit: false }));
    }
  };

  const runPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading((l) => ({ ...l, purchase: true }));
    try {
      const result = await evaluatePurchase(1, purchaseForm.item, parseFloat(purchaseForm.cost)) as any;
      setPurchase(result);
    } finally {
      setLoading((l) => ({ ...l, purchase: false }));
    }
  };

  const UTIL_BAR = (pct: number) => (
    <div className="w-full bg-slate-600 rounded-full h-2 mt-1">
      <div
        className={`h-2 rounded-full ${pct <= 30 ? "bg-emerald-400" : pct <= 60 ? "bg-yellow-400" : "bg-red-400"}`}
        style={{ width: `${Math.min(pct, 100)}%` }}
      />
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">AI Financial Coach</h1>
        <p className="text-slate-400 text-sm">Get personalized spending advice, credit score tips, and purchase evaluations</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Spending Coach */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Bot size={20} className="text-emerald-400" /> Spending Coach
            </h2>
            <button
              onClick={runCoach}
              disabled={loading.coach}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-xl"
            >
              {loading.coach ? "Analyzing..." : "Analyze"}
            </button>
          </div>

          {!coach ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              <Bot size={36} className="mx-auto mb-3 opacity-30" />
              Click Analyze to get a spending health check based on your last 30 days.
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`border rounded-xl px-4 py-3 ${STATUS_COLOR[coach.overall_status] || "text-slate-300 border-slate-600"}`}>
                <div className="font-bold">{coach.overall_status}</div>
                <div className="text-sm text-slate-300 mt-1">{coach.summary}</div>
              </div>

              {coach.alerts?.length > 0 && (
                <div>
                  <div className="text-xs text-yellow-400 font-semibold mb-2 flex items-center gap-1">
                    <AlertTriangle size={12} /> Alerts
                  </div>
                  {coach.alerts.map((a: string, i: number) => (
                    <div key={i} className="text-sm text-slate-300 bg-slate-700 rounded-lg px-3 py-2 mb-1">{a}</div>
                  ))}
                </div>
              )}

              {coach.stop_spending?.length > 0 && (
                <div>
                  <div className="text-xs text-red-400 font-semibold mb-2">Stop / Reduce Spending</div>
                  {coach.stop_spending.map((c: string, i: number) => (
                    <div key={i} className="text-sm text-red-300 bg-slate-700 rounded-lg px-3 py-2 mb-1 capitalize">{c}</div>
                  ))}
                </div>
              )}

              {coach.positive_habits?.length > 0 && (
                <div>
                  <div className="text-xs text-emerald-400 font-semibold mb-2 flex items-center gap-1">
                    <CheckCircle size={12} /> Good Habits
                  </div>
                  {coach.positive_habits.map((h: string, i: number) => (
                    <div key={i} className="text-sm text-emerald-300 bg-slate-700 rounded-lg px-3 py-2 mb-1">{h}</div>
                  ))}
                </div>
              )}

              {coach.top_advice && (
                <div className="bg-emerald-900/40 border border-emerald-700 rounded-xl p-3">
                  <div className="text-xs text-emerald-400 font-semibold mb-1">Top Action</div>
                  <div className="text-sm text-emerald-200">{coach.top_advice}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Credit Score Optimizer */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <TrendingUp size={20} className="text-blue-400" /> Credit Score Optimizer
            </h2>
            <button
              onClick={runCredit}
              disabled={loading.credit}
              className="bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-xl"
            >
              {loading.credit ? "Loading..." : "Optimize"}
            </button>
          </div>

          {!credit ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              <CreditCard size={36} className="mx-auto mb-3 opacity-30" />
              Click Optimize to get ML-powered credit score recommendations.
            </div>
          ) : (
            <div className="space-y-4">
              {credit.score_estimate && (
                <div className={`border rounded-xl px-4 py-3 border-slate-600`}>
                  <div className="text-xs text-slate-400">Estimated Score Band</div>
                  <div className={`font-bold text-lg text-${credit.score_estimate.color}-400`}>
                    {credit.score_estimate.band}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Overall Utilization: {credit.overall_utilization}%
                  </div>
                  {UTIL_BAR(credit.overall_utilization)}
                </div>
              )}

              {credit.recommendations?.map((r: string, i: number) => (
                <div key={i} className="text-sm text-slate-300 bg-slate-700 rounded-lg px-3 py-2">{r}</div>
              ))}

              {credit.priority_payments?.length > 0 && (
                <div>
                  <div className="text-xs text-blue-400 font-semibold mb-2">Priority Payment Order</div>
                  {credit.priority_payments.map((p: any, i: number) => (
                    <div key={i} className="bg-slate-700 rounded-xl px-4 py-3 mb-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-sm">{p.name}</span>
                        <span className="text-blue-400 font-bold text-sm">Pay ${p.suggested_payment.toLocaleString()}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">{p.reason}</div>
                      {UTIL_BAR(p.utilization)}
                      <div className="text-xs text-slate-500 mt-1">{p.utilization}% utilized</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Purchase Evaluator */}
      <div className="mt-6 bg-slate-800 rounded-2xl p-6">
        <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
          <ShoppingCart size={20} className="text-yellow-400" /> Purchase Evaluator
        </h2>
        <p className="text-slate-400 text-sm mb-4">Tell the AI what you want to buy — it'll evaluate affordability, urgency, and give a recommendation.</p>

        <form onSubmit={runPurchase} className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-400">What do you want to buy?</label>
            <input
              className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              value={purchaseForm.item}
              onChange={(e) => setPurchaseForm({ ...purchaseForm, item: e.target.value })}
              placeholder="e.g. New iPhone 16 Pro, Nike Air Max, PS5..."
              required
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Estimated Cost ($)</label>
            <input
              type="number"
              step="0.01"
              className="w-full mt-1 bg-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              value={purchaseForm.cost}
              onChange={(e) => setPurchaseForm({ ...purchaseForm, cost: e.target.value })}
              placeholder="0.00"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading.purchase}
            className="sm:col-span-3 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-slate-900 font-bold py-2 rounded-xl"
          >
            {loading.purchase ? "AI is thinking..." : "Evaluate This Purchase"}
          </button>
        </form>

        {purchase && (
          <div className="bg-slate-700 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className={`text-lg font-bold ${purchase.can_afford ? "text-emerald-400" : "text-red-400"}`}>
                {purchase.can_afford ? "✓ You can afford this" : "✗ Out of budget"}
              </div>
              <div className="bg-slate-600 rounded-lg px-3 py-1 text-sm">
                Urgency: <span className="font-bold text-yellow-400">{purchase.urgency_score}/10</span>
              </div>
              <div className="bg-slate-600 rounded-lg px-3 py-1 text-sm text-purple-300">
                {purchase.urgency_label}
              </div>
            </div>

            <div className="text-sm text-slate-200">{purchase.recommendation}</div>

            {purchase.best_payment_account && (
              <div className="text-sm">
                <span className="text-slate-400">Best payment method: </span>
                <span className="text-emerald-400 font-semibold">{purchase.best_payment_account}</span>
              </div>
            )}

            {purchase.warning && (
              <div className="bg-red-900/40 border border-red-700 rounded-xl p-3 flex items-start gap-2">
                <AlertTriangle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-red-200">{purchase.warning}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
