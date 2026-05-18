import {
  GlTransactionGroup,
  chartByCodeMap,
  pairGlLines,
  prefValue,
  resolveBankGlCode,
} from "./glJournalLinesCore";

export const PURCHASE_TRANS_TYPE_LABELS: Record<number, string> = {
  18: "Purchase Order",
  20: "Supplier Invoice",
  21: "Supplier Credit Note",
  22: "Supplier Payment",
  25: "Purchase Delivery (GRN)",
};

export function buildPurchasesGlJournalGroups(params: {
  suppTransList: any[];
  journals: any[];
  chartMasters: any[];
  sysPrefs: { name: string; value: string }[];
  bankAccounts: any[];
  bankTransList: any[];
  reference?: string;
  orderNo?: number | string | null;
}): GlTransactionGroup[] {
  const {
    suppTransList,
    journals,
    chartMasters,
    sysPrefs,
    bankAccounts,
    bankTransList,
    reference,
    orderNo,
  } = params;

  const payable = prefValue(sysPrefs, "payableAccount", "2100");
  const grnClearing = prefValue(sysPrefs, "grnClearingAccount", "1550");
  const inventory = prefValue(sysPrefs, "inventoryAccount", "1510");
  const chartByCode = chartByCodeMap(chartMasters);

  const refKey = reference ? String(reference) : "";
  const orderKey = orderNo != null && orderNo !== "" ? Number(orderNo) : null;

  const related = (suppTransList || []).filter((st: any) => {
    if (refKey && String(st.reference) === refKey) return true;
    if (orderKey != null && !Number.isNaN(orderKey) && Number(st.order_no) === orderKey) return true;
    return false;
  });

  const typesOrder = [25, 20, 21, 22];
  const sorted = [...related].sort(
    (a, b) =>
      typesOrder.indexOf(Number(a.trans_type)) - typesOrder.indexOf(Number(b.trans_type)) ||
      Number(a.trans_no) - Number(b.trans_no)
  );

  const groups: GlTransactionGroup[] = [];

  for (const st of sorted) {
    const transType = Number(st.trans_type);
    const transNo = Number(st.trans_no);
    const tranDate = st.tran_date ? String(st.tran_date).split("T")[0] : "";
    const ref = st.reference ?? reference ?? "";
    const title = PURCHASE_TRANS_TYPE_LABELS[transType] ?? `Transaction type ${transType}`;
    const transactionLabel = `${title} #${transNo}`;
    const amount = Number(st.ov_amount ?? st.alloc ?? 0);
    const lines = [];

    const journalHdr = (journals || []).find(
      (j: any) => Number(j.type) === transType && Number(j.trans_no) === transNo
    );
    const journalAmount = journalHdr ? Number(journalHdr.amount) : amount;
    const journalRef = journalHdr?.reference ?? ref;

    if (transType === 20 && journalAmount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: grnClearing || inventory,
          creditAccount: payable,
          amount: journalAmount,
          memo: journalRef || "Supplier invoice",
          chartByCode,
        })
      );
    }

    if (transType === 21 && journalAmount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: payable,
          creditAccount: grnClearing || inventory,
          amount: journalAmount,
          memo: journalRef || "Supplier credit note",
          chartByCode,
        })
      );
    }

    if (transType === 22 && journalAmount > 0) {
      const bankGl = resolveBankGlCode(
        bankTransList,
        bankAccounts,
        22,
        transNo,
        prefValue(sysPrefs, "defaultCashAccount", "1060")
      );
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: payable,
          creditAccount: String(bankGl),
          amount: journalAmount,
          memo: journalHdr?.source_ref || journalRef || "Supplier payment",
          chartByCode,
        })
      );
    }

    if (transType === 25 && amount > 0) {
      lines.push(
        ...pairGlLines({
          journalDate: tranDate,
          transaction: transactionLabel,
          debitAccount: inventory,
          creditAccount: grnClearing,
          amount,
          memo: ref || "Goods received",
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
