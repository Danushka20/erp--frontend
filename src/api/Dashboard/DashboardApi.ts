import api from "../apiClient";

export interface DashboardKpi {
  value: number;
  change: number;
}

export interface DashboardSummary {
  as_at: string;
  period: {
    mtd_start: string;
    mtd_end: string;
  };
  kpis: {
    sales_mtd: DashboardKpi;
    purchases_mtd: DashboardKpi;
    receivables: DashboardKpi;
    payables: DashboardKpi;
    inventory_value: DashboardKpi;
    bank_balance: DashboardKpi;
  };
  sales_vs_purchases: { name: string; sales: number; purchases: number }[];
  module_distribution: { name: string; value: number }[];
  cash_flow: { name: string; inflow: number; outflow: number }[];
  recent_activity: {
    id: string;
    type: string;
    ref: string;
    amount: number | null;
    status: string;
    time: string;
  }[];
  alerts: { label: string; severity: "warning" | "info" }[];
}

export const getDashboardSummary = async (): Promise<DashboardSummary> => {
  const { data } = await api.get<DashboardSummary>("/api/dashboard");
  return data;
};
