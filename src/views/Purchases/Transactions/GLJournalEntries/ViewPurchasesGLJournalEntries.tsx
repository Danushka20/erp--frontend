import React, { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import GLJournalEntriesPage from "../../../../components/GLJournalEntries/GLJournalEntriesPage";
import { getSuppTrans } from "../../../../api/SuppTrans/SuppTransApi";
import { getJournals } from "../../../../api/Journals/JournalApi";
import { getChartMasters } from "../../../../api/GLAccounts/ChartMasterApi";
import { getSysPrefs } from "../../../../api/OrganizationSettings/SysPrefsApi";
import { getBankAccounts } from "../../../../api/BankAccount/BankAccountApi";
import { getBankTrans } from "../../../../api/BankTrans/BankTransApi";
import {
  buildPurchasesGlJournalGroups,
  PURCHASE_TRANS_TYPE_LABELS,
} from "../../../../utils/purchasesGlJournalLines";

export default function ViewPurchasesGLJournalEntries() {
  const { state } = useLocation();
  const {
    reference,
    date,
    orderNo,
    trans_no: stateTransNo,
    trans_type: stateTransType,
  } = (state as Record<string, unknown>) || {};

  const displayDate = date ? String(date) : "";
  const displayRef = reference ? String(reference) : "";

  const { data: suppTrans = [] } = useQuery({ queryKey: ["suppTrans"], queryFn: getSuppTrans });
  const { data: journals = [] } = useQuery({ queryKey: ["journals"], queryFn: getJournals });
  const { data: chartMasters = [] } = useQuery({ queryKey: ["chartMasters"], queryFn: getChartMasters });
  const { data: sysPrefs = [] } = useQuery({ queryKey: ["sysPrefs"], queryFn: getSysPrefs });
  const { data: bankAccounts = [] } = useQuery({ queryKey: ["bankAccounts"], queryFn: getBankAccounts });
  const { data: bankTrans = [] } = useQuery({ queryKey: ["bankTrans"], queryFn: getBankTrans });

  const primaryTrans = useMemo(() => {
    const list = suppTrans || [];
    if (stateTransNo != null) {
      const found = list.find(
        (s: any) =>
          Number(s.trans_no) === Number(stateTransNo) &&
          (stateTransType == null || Number(s.trans_type) === Number(stateTransType))
      );
      if (found) return found;
    }
    if (displayRef) return list.find((s: any) => String(s.reference) === displayRef);
    if (orderNo != null) return list.find((s: any) => Number(s.order_no) === Number(orderNo));
    return null;
  }, [suppTrans, stateTransNo, stateTransType, displayRef, orderNo]);

  const groups = useMemo(
    () =>
      buildPurchasesGlJournalGroups({
        suppTransList: suppTrans,
        journals,
        chartMasters,
        sysPrefs,
        bankAccounts,
        bankTransList: bankTrans,
        reference: displayRef || primaryTrans?.reference,
        orderNo: orderNo ?? primaryTrans?.order_no,
      }),
    [suppTrans, journals, chartMasters, sysPrefs, bankAccounts, bankTrans, displayRef, orderNo, primaryTrans]
  );

  const pageTitle = primaryTrans
    ? `${PURCHASE_TRANS_TYPE_LABELS[Number(primaryTrans.trans_type)] ?? "Transaction"} — ${primaryTrans.reference ?? displayRef}`
    : displayRef
      ? `Reference ${displayRef}`
      : "Purchases GL Journal Entries";

  return (
    <GLJournalEntriesPage
      breadcrumbs={[
        { title: "Purchases", href: "/purchase" },
        { title: "Transactions", href: "/purchase/transactions" },
        { title: "GL Journal Entries" },
      ]}
      pageTitle={pageTitle}
      reference={displayRef || primaryTrans?.reference}
      transactionDate={
        displayDate ||
        (primaryTrans?.tran_date ? String(primaryTrans.tran_date).split("T")[0] : undefined)
      }
      transNo={primaryTrans?.trans_no ?? stateTransNo}
      transTypeLabel={
        primaryTrans
          ? PURCHASE_TRANS_TYPE_LABELS[Number(primaryTrans.trans_type)] ??
            String(primaryTrans.trans_type)
          : undefined
      }
      orderNo={orderNo ?? primaryTrans?.order_no}
      orderNoLabel="Purchase Order #"
      groups={groups}
      emptyMessage="No GL journal entries were found for this purchase transaction. Entries use accounts from Company GL Setup (payable, GRN clearing, inventory)."
    />
  );
}
