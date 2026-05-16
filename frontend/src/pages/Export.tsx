import { downloadXlsx, downloadCsv } from "../api";
import { FileSpreadsheet, FileText, Database } from "lucide-react";

export default function Export() {
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Export & Power BI</h1>
        <p className="text-slate-400 text-sm">Download your data or connect it to Power BI</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Excel Export */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <FileSpreadsheet size={32} className="text-emerald-400 mb-3" />
          <h2 className="font-semibold text-lg">Excel Export</h2>
          <p className="text-slate-400 text-sm mt-2 mb-5">
            Downloads a full .xlsx workbook with sheets for: Profile, All Transactions, By Card, Food Detail, and Tax Projection.
          </p>
          <button
            onClick={() => downloadXlsx(1)}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-semibold py-3 rounded-xl"
          >
            Download Excel (.xlsx)
          </button>
        </div>

        {/* CSV Export */}
        <div className="bg-slate-800 rounded-2xl p-6">
          <FileText size={32} className="text-blue-400 mb-3" />
          <h2 className="font-semibold text-lg">CSV Export</h2>
          <p className="text-slate-400 text-sm mt-2 mb-5">
            Downloads a flat CSV of all transactions. Use this to connect Power BI to your live data via a URL.
          </p>
          <button
            onClick={() => downloadCsv(1)}
            className="w-full bg-blue-500 hover:bg-blue-400 text-white font-semibold py-3 rounded-xl"
          >
            Download CSV
          </button>
        </div>

        {/* Power BI Instructions */}
        <div className="md:col-span-2 bg-slate-800 rounded-2xl p-6">
          <Database size={32} className="text-yellow-400 mb-3" />
          <h2 className="font-semibold text-lg mb-3">Connect Power BI</h2>
          <div className="space-y-4 text-sm text-slate-300">
            <div className="bg-slate-700 rounded-xl p-4">
              <div className="font-semibold text-white mb-2">Option A — Excel File (Easiest)</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-400">
                <li>Download the Excel file above</li>
                <li>Open Power BI Desktop → Get Data → Excel Workbook</li>
                <li>Select your downloaded file and choose which sheets to import</li>
                <li>Build your visuals — spending by category, utilization gauges, etc.</li>
              </ol>
            </div>
            <div className="bg-slate-700 rounded-xl p-4">
              <div className="font-semibold text-white mb-2">Option B — Live CSV URL (Auto-refresh)</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-400">
                <li>Open Power BI Desktop → Get Data → Web</li>
                <li>Enter: <code className="bg-slate-600 px-2 py-0.5 rounded text-emerald-400">http://localhost:8000/export/csv/1</code></li>
                <li>Power BI will pull live data from your running backend</li>
                <li>Set a refresh schedule to keep it up to date</li>
              </ol>
              <p className="text-slate-500 text-xs mt-2">Note: For Power BI Service (cloud), you'll need to publish your app with a public URL.</p>
            </div>
            <div className="bg-slate-700 rounded-xl p-4">
              <div className="font-semibold text-white mb-2">Suggested Power BI Visuals</div>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>Donut chart — spending by category</li>
                <li>Gauge — credit utilization per card</li>
                <li>Line chart — spending over time</li>
                <li>Bar chart — top vendors by spend</li>
                <li>Card KPIs — net worth, total debt, take-home pay</li>
                <li>Table — full transaction log with filters</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
