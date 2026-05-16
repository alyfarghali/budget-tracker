import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Receipt, TrendingUp, Bot, Download } from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { to: "/transactions", label: "Transactions", icon: <Receipt size={18} /> },
  { to: "/earnings", label: "Earnings", icon: <TrendingUp size={18} /> },
  { to: "/coach", label: "AI Coach", icon: <Bot size={18} /> },
  { to: "/export", label: "Export", icon: <Download size={18} /> },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-slate-900">
      {/* Sidebar */}
      <nav className="w-56 bg-slate-800 border-r border-slate-700 flex flex-col py-6 px-3 fixed h-full">
        <div className="px-3 mb-8">
          <div className="text-emerald-400 font-bold text-lg">Budget Tracker</div>
          <div className="text-slate-500 text-xs">Personal Finance</div>
        </div>
        <div className="space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-500 text-white"
                    : "text-slate-400 hover:text-white hover:bg-slate-700"
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Main content */}
      <main className="ml-56 flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
