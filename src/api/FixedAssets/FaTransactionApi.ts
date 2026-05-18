import api from "../apiClient";

export const postFaPurchase = async (payload: {
  supplier_id: number;
  reference?: string;
  supp_reference?: string;
  trans_date?: string;
  due_date?: string;
  lines: { stock_id: string; quantity: number; price: number }[];
}) => {
  const { data } = await api.post("/api/fixed-assets/purchase", payload);
  return data;
};

export const postFaSale = async (payload: {
  debtor_no: number;
  branch_code?: number;
  reference?: string;
  tran_date?: string;
  due_date?: string;
  dimension_id?: number;
  lines: { stock_id: string; quantity: number; price: number }[];
}) => {
  const { data } = await api.post("/api/fixed-assets/sale", payload);
  return data;
};
