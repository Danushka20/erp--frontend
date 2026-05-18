import React from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PrintIcon from "@mui/icons-material/Print";
import { useNavigate } from "react-router-dom";
import PageTitle from "../PageTitle";
import Breadcrumb from "../BreadCrumb";
import { flattenGlLines, GlTransactionGroup } from "../../utils/glJournalLinesCore";

export interface GLJournalEntriesPageProps {
  breadcrumbs: { title: string; href?: string }[];
  pageTitle: string;
  reference?: string;
  transactionDate?: string;
  transNo?: number | string | null;
  transTypeLabel?: string;
  orderNo?: number | string | null;
  orderNoLabel?: string;
  groups: GlTransactionGroup[];
  emptyMessage: string;
}

export default function GLJournalEntriesPage({
  breadcrumbs,
  pageTitle,
  reference,
  transactionDate,
  transNo,
  transTypeLabel,
  orderNo,
  orderNoLabel = "Order #",
  groups,
  emptyMessage,
}: GLJournalEntriesPageProps) {
  const navigate = useNavigate();
  const allLines = flattenGlLines(groups);
  const totalDebit = allLines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = allLines.reduce((s, l) => s + l.credit, 0);

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          padding: 2,
          boxShadow: 2,
          borderRadius: 1,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Box>
          <PageTitle title={pageTitle} />
          <Breadcrumb breadcrumbs={breadcrumbs} />
        </Box>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Box>

      <Paper sx={{ p: 2 }}>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
              <TableRow>
                <TableCell colSpan={2}>General Ledger Transaction Details</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, width: "30%" }}>Reference</TableCell>
                <TableCell>{reference || "—"}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Transaction Date</TableCell>
                <TableCell>{transactionDate || "—"}</TableCell>
              </TableRow>
              {transNo != null && transNo !== "" && (
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Transaction #</TableCell>
                  <TableCell>{String(transNo)}</TableCell>
                </TableRow>
              )}
              {transTypeLabel && (
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                  <TableCell>{transTypeLabel}</TableCell>
                </TableRow>
              )}
              {orderNo != null && orderNo !== "" && (
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>{orderNoLabel}</TableCell>
                  <TableCell>{String(orderNo)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {groups.length === 0 ? (
        <Alert severity="info">{emptyMessage}</Alert>
      ) : (
        groups.map((group) => (
          <Paper key={`${group.transType}-${group.transNo}`} sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
              {group.title}
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
                  <TableRow>
                    <TableCell>Journal Date</TableCell>
                    <TableCell>Transaction</TableCell>
                    <TableCell>Account Code</TableCell>
                    <TableCell>Account Name</TableCell>
                    <TableCell align="right">Debit</TableCell>
                    <TableCell align="right">Credit</TableCell>
                    <TableCell>Memo</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {group.lines.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{entry.journalDate || "—"}</TableCell>
                      <TableCell>{entry.transaction}</TableCell>
                      <TableCell>{entry.accountCode}</TableCell>
                      <TableCell>{entry.accountName}</TableCell>
                      <TableCell align="right">
                        {entry.debit > 0 ? entry.debit.toFixed(2) : "—"}
                      </TableCell>
                      <TableCell align="right">
                        {entry.credit > 0 ? entry.credit.toFixed(2) : "—"}
                      </TableCell>
                      <TableCell>{entry.memo || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        ))
      )}

      {allLines.length > 0 && (
        <Paper sx={{ p: 2 }}>
          <TableContainer>
            <Table size="small">
              <TableBody>
                <TableRow sx={{ backgroundColor: "#e8eaf6" }}>
                  <TableCell colSpan={4} sx={{ fontWeight: "bold" }}>
                    Grand Total (all entries)
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: "bold" }}>
                    {totalDebit.toFixed(2)}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: "bold" }}>
                    {totalCredit.toFixed(2)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1 }}>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Print
        </Button>
      </Box>
    </Stack>
  );
}
