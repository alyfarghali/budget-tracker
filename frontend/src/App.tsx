import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Setup from "./pages/Setup";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Earnings from "./pages/Earnings";
import Coach from "./pages/Coach";
import Export from "./pages/Export";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/setup" element={<Setup />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/earnings" element={<Earnings />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/export" element={<Export />} />
        </Route>
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
