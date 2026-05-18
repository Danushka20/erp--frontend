import {
  GlJournalLine,
  GlTransactionGroup,
  chartByCodeMap,
  flattenGlLines,
  pairGlLines,
  prefValue,
  resolveBankGlCode,
} from "./glJournalLinesCore";

export type { GlJournalLine, GlTransactionGroup };
export { flattenGlLines };

export const TRANS_TYPE_LABELS: Record<number, string> = {
  0: "Journal Entry",
  10: "Sales Invoice",
  11: "Customer Credit Note",
  12: "Customer Payment",
  13: "Delivery Note",
  30: "Sales Order",
};

export function buildSalesGlJournalGroups(params: {
  debtorTransList: any[];
  journals: any[];
  chartMasters: any[];
  sysPrefs: { name: string; value: string }[];
  bankAccounts: any[];
  bankTransList: any[];
  reference?: string;
  orderNo?: number | string | null;
}): GlTransactionGroup[] {
  const {
    debtorTransList,
    journals,
    chartMasters,
    sysPrefs,
    bankAccounts,
    bankTransList,
    reference,
    orderNo,
  } = params;

  const receivable = prefValue(sysPrefs, "receivableAccount", "1200");
  const sales = prefValue(sysPrefs, "salesAccount", "4010");
  const inventory = prefValue(sysPrefs, "inventoryAccount", "1510");
  const cogs = prefValue(sysPrefs, "cogsAccount", "5010");
  const chartByCode = chartByCodeMap(chartMasters);

  const refKey = reference ? String(reference) : "";
  const orderKey = orderNo != null && orderNo !== "" ? Number(orderNo) : null;

  const related = (debtorTransList || []).filter((dt: any) => {
    if (refKey && String(dt.reference) === refKey) return true;
    if (orderKey != null && !Number.isNaN(orderKey) && Number(dt.order_no) === orderKey) return true;
    return false;
  });

  const typesOrder = [10, 11, 13, 12];
  const sorted = [...related].sort(
    (a, b) =>
      typesOrder.indexOf(Number(a.trans_type)) - typesOrder.indexOf(Number(b.trans_type)) ||
      Number(a.trans_no) - Number(b.trans_no)
  );

  const groups: GlTransactionGroup[] = [];

  for (const dt of sorted) {
    const transType = Number(dt.trans_type);
    const transNo = Number(dt.trans_no);
    const tranDate = dt.tran_date ? String(dt.tran_date).split("T")[0] : "";
    const ref = dt.reference ?? reference ?? "";
    const title = TRANS_TYPE_LABELS[transType] ?? `Transaction type ${transType}`;
    const transactionLabel = `${title} #${transNo}`;
    const amount = Number(dt.ov_amount ?? dt.alloc ?? 0);
    const lines: GlJournalLine[] = [];

    const journalHdr = (journals || []).find(
      (j: any) => Number(j.type) === transType && Number(j.trans_no) === transNo
    );
    const journalAmount = journalHdr ? Number(journalHdr.amount) : amount;
    const journalRef = journalHdr?.reference ?? ref;

    if (transType === 10 && journalAmount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: receivable,
          creditAccount: sales,
          amount: journalAmount,
          memo: journalRef || "Sales invoice",
          chartByCode,
        })
      );
    }

    if (transType === 11 && journalAmount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: sales,
          creditAccount: receivable,
          amount: journalAmount,
          memo: journalRef || "Customer credit note",
          chartByCode,
        })
      );
    }

    if (transType === 12 && journalAmount > 0) {
      const bankGl = resolveBankGlCode(
        bankTransList,
        bankAccounts,
        12,
        transNo,
        prefValue(sysPrefs, "defaultCashAccount", "1060")
      );
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: String(bankGl),
          creditAccount: receivable,
          amount: journalAmount,
          memo: journalHdr?.source_ref || journalRef || "Customer payment",
          chartByCode,
        })
      );
    }

    if (transType === 13 && amount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: cogs,
          creditAccount: inventory,
          amount,
          memo: ref || "Delivery / cost of sales",
          chartByCode,
        })
      );
    }

    if (lines.length > 0) {
      groups.push({
        transType,
        transNo,
        reference: ref,
        tranDate,
        title: transactionLabel,
        lines,
      });
    }
  }

  return groups;
}
