import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Grid,
  Typography,
  TextField,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";
import { getCustomers } from "../../../../api/Customer/AddCustomerApi";
import {
  getCustomerAllocationOpen,
  processCustomerAllocations,
  AllocationTargetRow,
} from "../../../../api/Allocation/AllocationApi";

type RowState = AllocationTargetRow & { this_allocation: number };

export default function ViewCustomerAllocations() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { transNo, transType } = state || {};
  const queryClient = useQueryClient();
  const { enqueueSnackbar } = useSnackbar();
  const [rows, setRows] = useState<RowState[]>([]);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: getCustomers,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["customer-allocation-open", transNo, transType],
    queryFn: () => getCustomerAllocationOpen(Number(transNo), Number(transType)),
    enabled: Boolean(transNo && transType),
  });

  useEffect(() => {
    if (data?.targets) {
      setRows(data.targets.map((t) => ({ ...t, this_allocation: 0 })));
    }
  }, [data]);

  const from = data?.from as Record<string, any> | undefined;
  const customer = customers.find(
    (c: { debtor_no: number }) => String(c.debtor_no) === String(from?.debtor_no)
  );

  const totalAllocation = useMemo(
    () => rows.reduce((s, r) => s + (Number(r.this_allocation) || 0), 0),
    [rows]
  );

  const leftOnPayment = useMemo(() => {
    const fromLeft = Number(from?.left_to_allocate ?? 0);
    return Math.max(0, fromLeft - totalAllocation);
  }, [from, totalAllocation]);

  const processMutation = useMutation({
    mutationFn: processCustomerAllocations,
    onSuccess: (res) => {
      enqueueSnackbar(res?.message ?? "Allocations saved.", { variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["debtorTrans"] });
      navigate("/sales/transactions/customer-allocations");
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      enqueueSnackbar(
        err?.response?.data?.message ?? "Failed to process allocations.",
        { variant: "error" }
      );
    },
  });

  const setAlloc = (index: number, value: number) => {
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, this_allocation: value } : r))
    );
  };

  const handleAll = (index: number) => {
    const row = rows[index];
    const max = Math.min(row.left_to_allocate, leftOnPayment + (row.this_allocation || 0));
    setAlloc(index, max);
  };

  const handleNone = (index: number) => setAlloc(index, 0);

  const handleProcess = () => {
    const lines = rows
      .filter((r) => Number(r.this_allocation) > 0)
      .map((r) => ({
        trans_no_to: r.trans_no,
        trans_type_to: r.trans_type,
        amt: Number(r.this_allocation),
      }));

    if (lines.length === 0) {
      enqueueSnackbar("Enter at least one allocation amount.", { variant: "warning" });
      return;
    }

    processMutation.mutate({
      trans_no_from: Number(transNo),
      trans_type_from: Number(transType),
      date_alloc: new Date().toISOString().slice(0, 10),
      lines,
    });
  };

  if (!transNo || !transType) {
    return <Typography>Missing transaction. Open from Customer Allocations list.</Typography>;
  }

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          padding: theme.spacing(2),
          boxShadow: 2,
          borderRadius: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <PageTitle title="Allocate Customer Payment or Credit Note" />
          <Breadcrumb
            breadcrumbs={[
              { title: "Sales", href: "/sales" },
              { title: "Customer Allocations" },
            ]}
          />
        </Box>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Typography sx={{ textAlign: "center" }}>
              <b>Type:</b>{" "}
              {Number(transType) === 11 ? "Customer Credit Note" : "Customer Payment"}
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Typography sx={{ textAlign: "center" }}>
              <b>Customer:</b> {customer?.name || from?.debtor_no || "-"}
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Typography sx={{ textAlign: "center" }}>
              <b>Reference:</b> {from?.reference || "-"} &nbsp; <b>Date:</b>{" "}
              {from?.tran_date || "-"}
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Typography sx={{ textAlign: "center" }}>
              <b>Left to allocate on payment/credit:</b>{" "}
              {Number(from?.left_to_allocate ?? 0).toFixed(2)}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper} sx={{ p: 1 }}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>#</TableCell>
              <TableCell>Ref</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Due</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell align="right">Other Alloc.</TableCell>
              <TableCell align="right">Left</TableCell>
              <TableCell>This Allocation</TableCell>
              <TableCell>All</TableCell>
              <TableCell>None</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={11}>Loading open invoices…</TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center">
                  No unpaid invoices for this customer.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r, idx) => (
                <TableRow key={`${r.trans_type}-${r.trans_no}`} hover>
                  <TableCell>{r.type_name}</TableCell>
                  <TableCell>{r.trans_no}</TableCell>
                  <TableCell>{r.reference}</TableCell>
                  <TableCell>{r.tran_date}</TableCell>
                  <TableCell>{r.due_date}</TableCell>
                  <TableCell align="right">{r.amount.toFixed(2)}</TableCell>
                  <TableCell align="right">{r.other_allocations.toFixed(2)}</TableCell>
                  <TableCell align="right">{r.left_to_allocate.toFixed(2)}</TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      type="number"
                      value={r.this_allocation || ""}
                      onChange={(e) => setAlloc(idx, Number(e.target.value) || 0)}
                      inputProps={{ min: 0, step: 0.01 }}
                      sx={{ width: 100 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Button size="small" onClick={() => handleAll(idx)}>
                      All
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Button size="small" onClick={() => handleNone(idx)}>
                      None
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
            <TableRow>
              <TableCell colSpan={8} align="right">
                <b>Total allocation:</b>
              </TableCell>
              <TableCell colSpan={3}>
                <b>{totalAllocation.toFixed(2)}</b>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell colSpan={8} align="right">
                <b>Left on payment/credit:</b>
              </TableCell>
              <TableCell colSpan={3}>
                <b>{leftOnPayment.toFixed(2)}</b>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <Stack direction="row" spacing={2} justifyContent="flex-end">
        <Button variant="contained" onClick={() => refetch()}>
          Refresh
        </Button>
        <Button
          variant="contained"
          color="success"
          onClick={handleProcess}
          disabled={processMutation.isPending}
        >
          Process
        </Button>
        <Button
          variant="outlined"
          onClick={() => navigate("/sales/transactions/customer-allocations")}
        >
          Back to list
        </Button>
      </Stack>
    </Stack>
  );
}
