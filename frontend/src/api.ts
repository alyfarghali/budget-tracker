const BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

// Profile
export const createProfile = (data: object) =>
  request("/profile", { method: "POST", body: JSON.stringify(data) });
export const getProfile = () => request("/profile");

// Accounts
export const createAccount = (data: object) =>
  request("/accounts", { method: "POST", body: JSON.stringify(data) });
export const getAccounts = () => request<any[]>("/accounts");
export const updateAccount = (id: number, data: object) =>
  request(`/accounts/${id}`, { method: "PATCH", body: JSON.stringify(data) });
export const deleteAccount = (id: number) =>
  request(`/accounts/${id}`, { method: "DELETE" });

// Transactions
export const addTransaction = (data: object) =>
  request("/transactions", { method: "POST", body: JSON.stringify(data) });
export const getTransactions = (accountId?: number) =>
  request<any[]>(`/transactions${accountId ? `?account_id=${accountId}` : ""}`);

// Earnings
export const saveEarnings = (userId: number, data: object) =>
  request(`/earnings/${userId}`, { method: "POST", body: JSON.stringify(data) });
export const getEarnings = (userId: number) => request(`/earnings/${userId}`);

// Dashboard
export const getDashboard = (userId: number) => request<any>(`/dashboard/${userId}`);

// AI
export const getTaxEstimate = (userId: number) =>
  request("/ai/tax-estimate", { method: "POST", body: JSON.stringify({ user_id: userId }) });
export const evaluatePurchase = (userId: number, item_name: string, estimated_cost: number) =>
  request("/ai/evaluate-purchase", {
    method: "POST",
    body: JSON.stringify({ user_id: userId, item_name, estimated_cost }),
  });
export const getSpendingCoach = (userId: number) =>
  request(`/ai/spending-coach/${userId}`, { method: "POST" });

// ML
export const getCreditRecommendations = (userId: number) =>
  request<any>(`/ml/credit-recommendations/${userId}`);

// Export
export const downloadXlsx = (userId: number) => {
  window.open(`${BASE}/export/xlsx/${userId}`, "_blank");
};
export const downloadCsv = (userId: number) => {
  window.open(`${BASE}/export/csv/${userId}`, "_blank");
};
