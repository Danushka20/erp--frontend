import React, { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import GLJournalEntriesPage from "../../../../components/GLJournalEntries/GLJournalEntriesPage";
import { getDebtorTrans } from "../../../../api/DebtorTrans/DebtorTransApi";
import { getJournals } from "../../../../api/Journals/JournalApi";
import { getChartMasters } from "../../../../api/GLAccounts/ChartMasterApi";
import { getSysPrefs } from "../../../../api/OrganizationSettings/SysPrefsApi";
import { getBankAccounts } from "../../../../api/BankAccount/BankAccountApi";
import { getBankTrans } from "../../../../api/BankTrans/BankTransApi";
import {
  buildSalesGlJournalGroups,
  TRANS_TYPE_LABELS,
} from "../../../../utils/salesGlJournalLines";

export default function ViewSalesGLJournalEntries() {
  const { state } = useLocation();
  const {
    reference,
    date,
    invoiceDate,
    orderNo,
    trans_no: stateTransNo,
    trans_type: stateTransType,
  } = (state as Record<string, unknown>) || {};

  const displayDate = (invoiceDate as string) || (date as string) || "";
  const displayRef = reference ? String(reference) : "";

  const { data: debtorTrans = [] } = useQuery({ queryKey: ["debtorTrans"], queryFn: getDebtorTrans });
  const { data: journals = [] } = useQuery({ queryKey: ["journals"], queryFn: getJournals });
  const { data: chartMasters = [] } = useQuery({ queryKey: ["chartMasters"], queryFn: getChartMasters });
  const { data: sysPrefs = [] } = useQuery({ queryKey: ["sysPrefs"], queryFn: getSysPrefs });
  const { data: bankAccounts = [] } = useQuery({ queryKey: ["bankAccounts"], queryFn: getBankAccounts });
  const { data: bankTrans = [] } = useQuery({ queryKey: ["bankTrans"], queryFn: getBankTrans });

  const primaryTrans = useMemo(() => {
    const list = debtorTrans || [];
    if (stateTransNo != null) {
      const found = list.find(
        (d: any) =>
          Number(d.trans_no) === Number(stateTransNo) &&
          (stateTransType == null || Number(d.trans_type) === Number(stateTransType))
      );
      if (found) return found;
    }
    if (displayRef) return list.find((d: any) => String(d.reference) === displayRef);
    if (orderNo != null) return list.find((d: any) => Number(d.order_no) === Number(orderNo));
    return null;
  }, [debtorTrans, stateTransNo, stateTransType, displayRef, orderNo]);

  const groups = useMemo(
    () =>
      buildSalesGlJournalGroups({
        debtorTransList: debtorTrans,
        journals,
        chartMasters,
        sysPrefs,
        bankAccounts,
        bankTransList: bankTrans,
        reference: displayRef || primaryTrans?.reference,
        orderNo: orderNo ?? primaryTrans?.order_no,
      }),
    [debtorTrans, journals, chartMasters, sysPrefs, bankAccounts, bankTrans, displayRef, orderNo, primaryTrans]
  );

  const pageTitle = primaryTrans
    ? `${TRANS_TYPE_LABELS[Number(primaryTrans.trans_type)] ?? "Transaction"} — ${primaryTrans.reference ?? displayRef}`
    : displayRef
      ? `Reference ${displayRef}`
      : "Sales GL Journal Entries";

  return (
    <GLJournalEntriesPage
      breadcrumbs={[
        { title: "Sales", href: "/sales" },
        { title: "Transactions", href: "/sales/transactions" },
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
          ? TRANS_TYPE_LABELS[Number(primaryTrans.trans_type)] ?? String(primaryTrans.trans_type)
          : undefined
      }
      orderNo={orderNo ?? primaryTrans?.order_no}
      orderNoLabel="Sales Order #"
      groups={groups}
      emptyMessage="No GL journal entries were found for this sales transaction. Entries are created when you process invoices, deliveries, or customer payments."
    />
  );
}
