import api from "../apiClient";

export interface BudgetPeriodRow {
  tran_date: string;
  amount: number;
}

export const getBudgetTrans = async (params: {
  fiscal_year_id: number;
  account: string;
  dimension_id?: number;
}) => {
  const { data } = await api.get("/api/budget-trans", { params });
  return data as { tran_date: string; amount: number }[];
};

export const saveBudgetTrans = async (payload: {
  fiscal_year_id: number;
  account: string;
  dimension_id?: number;
  periods: BudgetPeriodRow[];
}) => {
  const { data } = await api.post("/api/budget-trans", payload);
  return data;
};

export const deleteBudgetTrans = async (params: {
  fiscal_year_id: number;
  account: string;
  dimension_id?: number;
}) => {
  const { data } = await api.delete("/api/budget-trans", { params });
  return data;
};
