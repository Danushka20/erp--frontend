import api from "../apiClient";

export interface BankingLine {
  account_code?: string;
  accountCode?: string;
  selectedAccountCode?: string;
  amount?: number;
  debit?: number;
  credit?: number;
  memo?: string;
  dimension?: string;
}

export const postBankingPayment = async (payload: {
  bank_account_id: number;
  trans_date: string;
  reference?: string;
  memo?: string;
  lines: BankingLine[];
}) => {
  const { data } = await api.post("/api/banking/payment", payload);
  return data;
};

export const postBankingDeposit = async (payload: {
  bank_account_id: number;
  trans_date: string;
  reference?: string;
  memo?: string;
  lines: BankingLine[];
}) => {
  const { data } = await api.post("/api/banking/deposit", payload);
  return data;
};

export const postBankingTransfer = async (payload: {
  from_account_id: number;
  to_account_id: number;
  amount: number;
  trans_date: string;
  reference?: string;
  bank_charge?: number;
  memo?: string;
}) => {
  const { data } = await api.post("/api/banking/transfer", payload);
  return data;
};

export const postBankingJournal = async (payload: {
  tran_date: string;
  reference?: string;
  currency?: string;
  source_ref?: string;
  event_date?: string;
  doc_date?: string;
  lines: BankingLine[];
}) => {
  const { data } = await api.post("/api/banking/journal", payload);
  return data;
};

export const getUnreconciledBankTrans = async (bankAccountId: number) => {
  const { data } = await api.get(`/api/banking/reconcile/${bankAccountId}`);
  return data;
};

export const postBankReconcile = async (payload: {
  bank_account_id: number;
  reconcile_date: string;
  ending_balance: number;
  transaction_ids: number[];
}) => {
  const { data } = await api.post("/api/banking/reconcile", payload);
  return data;
};

export function mapFormLines(
  rows: Array<{
    selectedAccountCode?: string;
    accountCode?: string;
    amount?: string;
    debit?: string;
    credit?: string;
    memo?: string;
    dimension?: string;
  }>
): BankingLine[] {
  return rows
    .filter((r) => r.selectedAccountCode || r.accountCode)
    .map((r) => ({
      account_code: String(r.selectedAccountCode || r.accountCode || ""),
      amount: parseFloat(String(r.amount || "0")) || undefined,
      debit: parseFloat(String(r.debit || "0")) || undefined,
      credit: parseFloat(String(r.credit || "0")) || undefined,
      memo: r.memo,
      dimension: r.dimension,
    }))
    .filter((l) => l.account_code);
}
