import React, { useState, useMemo } from "react";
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
  TextField,
  Grid,
  useMediaQuery,
  Theme,
  TableFooter,
  TablePagination,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";
import api from "../../../../api/apiClient";
import DimensionSelect from "../../../../components/DimensionSelect";

interface Row {
  id: number;
  account: string;
  accountName: string;
  accountType: number;
  broughtForwardDebit: string;
  broughtForwardCredit: string;
  thisPeriodDebit: string;
  thisPeriodCredit: string;
  balanceCredit: string;
  balanceDebit: string;
}

export default function TrialBalance() {
  const navigate = useNavigate();
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // Fetch GL accounts, chart classes, and chart types
  const { data: chartMasters = [] } = useQuery({
    queryKey: ["chartMasters"],
    queryFn: () => import("../../../../api/GLAccounts/ChartMasterApi").then(m => m.getChartMasters()),
  });

  const { data: chartClasses = [] } = useQuery({
    queryKey: ["chartClasses"],
    queryFn: () => import("../../../../api/GLAccounts/ChartClassApi").then(m => m.getChartClasses()),
  });

  const { data: chartTypes = [] } = useQuery({
    queryKey: ["chartTypes"],
    queryFn: () => import("../../../../api/GLAccounts/ChartTypeApi").then(m => m.getChartTypes()),
  });

  // Create dynamic account type map from chart types
  const accountTypeMap = useMemo(() => {
    const mapping: Record<string, string> = {};
    (chartTypes as any[]).forEach((chartType: any) => {
      mapping[String(chartType.id)] = chartType.name || chartType.type_name || `Type ${chartType.id}`;
    });

    if (Object.keys(mapping).length === 0) {
      return {
        "1": "Current Assets",
        "2": "Inventory Assets",
        "3": "Capital Assets",
        "4": "Current Liabilities",
        "5": "Long Term Liabilities",
        "6": "Share Capital",
        "7": "Retained Earnings",
        "8": "Sales Revenue",
        "9": "Other Revenue",
        "10": "Cost of Good Sold",
        "11": "Payroll Expenses",
        "12": "General and Adminitrative Expenses",
      };
    }

    return mapping;
  }, [chartTypes]);

  // Create dynamic mapping from account types to classes
  const accountTypeToClassMap = useMemo(() => {
    const mapping: Record<string, { classId: number; className: string }> = {};

    (chartTypes as any[]).forEach((chartType: any) => {
      const classId = chartType.class_id;
      const classObj = (chartClasses as any[]).find(c => c.cid === classId);
      if (classObj) {
        mapping[String(chartType.id)] = {
          classId: classObj.cid,
          className: classObj.class_name
        };
      }
    });

    return mapping;
  }, [chartTypes, chartClasses]);

  // Search form state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dimension, setDimension] = useState("");
  const [noZeroValues, setNoZeroValues] = useState(false);
  const [onlyBalance, setOnlyBalance] = useState(false);
  const [groupTotalsOnly, setGroupTotalsOnly] = useState(false);

  // Fetch trial balance data
  const { data: apiRows = [], isLoading, refetch } = useQuery({
    queryKey: ["trialBalance", fromDate, toDate, dimension, noZeroValues, onlyBalance, groupTotalsOnly],
    queryFn: async () => {
      try {
        const response = await api.post("/api/trial-balance/search", {
          fromDate,
          toDate,
          dimension,
          noZeroValues,
          onlyBalance,
          groupTotalsOnly,
        });
        return response.data || [];
      } catch (error) {
        console.error("Trial balance search failed:", error);
        return [];
      }
    },
    enabled: false,
  });

  // Transform API data to Row format
  const rows: Row[] = useMemo(() => {
    return (apiRows as any[]).map((item: any, index: number) => ({
      id: item.id || index + 1,
      account: item.account || "",
      accountName: item.accountName || "",
      accountType: item.accountType || 0,
      broughtForwardDebit: item.broughtForwardDebit?.toString() || "0.00",
      broughtForwardCredit: item.broughtForwardCredit?.toString() || "0.00",
      thisPeriodDebit: item.thisPeriodDebit?.toString() || "0.00",
      thisPeriodCredit: item.thisPeriodCredit?.toString() || "0.00",
      balanceCredit: item.balanceCredit?.toString() || "0.00",
      balanceDebit: item.balanceDebit?.toString() || "0.00",
    }));
  }, [apiRows]);

  const paginatedRows = React.useMemo(() => {
    if (rowsPerPage === -1) return rows;
    return rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [rows, page, rowsPerPage]);

  // Group rows by class and account type for display
  const groupedRows = useMemo(() => {
    const classGroups: Record<string, Record<string, Row[]>> = {};

    (chartClasses as any[]).forEach((chartClass: any) => {
      const className = chartClass.class_name;
      if (!classGroups[className]) {
        classGroups[className] = {};
      }
    });

    rows.forEach((row) => {
      const accountTypeId = String(row.accountType);
      const classInfo = accountTypeToClassMap[accountTypeId];

      if (classInfo) {
        const className = classInfo.className;
        if (!classGroups[className]) {
          classGroups[className] = {};
        }

        const typeText = accountTypeMap[accountTypeId] || "Unknown";
        if (!classGroups[className][typeText]) {
          classGroups[className][typeText] = [];
        }
        classGroups[className][typeText].push(row);
      }
    });

    return classGroups;
  }, [rows, accountTypeMap, accountTypeToClassMap]);

  const handleChangePage = (_event: unknown, newPage: number) => setPage(newPage);
  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ padding: theme.spacing(2), boxShadow: 2, borderRadius: 1, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <Box>
          <PageTitle title="Trial Balance" />
          <Breadcrumb breadcrumbs={[{ title: "Home", href: "/home" }, { title: "Trial Balance" }]} />
        </Box>

        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>Back</Button>
      </Box>

      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              size="small"
              label="From"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              size="small"
              label="To"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <DimensionSelect
              label="Dimension"
              value={dimension}
              onChange={setDimension}
              emptyLabel="All dimensions"
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={noZeroValues}
                  onChange={(e) => setNoZeroValues(e.target.checked)}
                />
              }
              label="No zero values"
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={onlyBalance}
                  onChange={(e) => setOnlyBalance(e.target.checked)}
                />
              }
              label="Only balance"
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={groupTotalsOnly}
                  onChange={(e) => setGroupTotalsOnly(e.target.checked)}
                />
              }
              label="Group totals only"
            />
          </Grid>

          <Grid item xs={12} sm={3}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                onClick={() => refetch()}
                disabled={isLoading}
                sx={{ height: '40px', width: '200px' }}
              >
                {isLoading ? "Loading..." : "Show"}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper} sx={{ p: 1 }}>
        <Table>
          <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
            <TableRow>
              <TableCell rowSpan={2} align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>Account</TableCell>
              <TableCell rowSpan={2} align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>Account Name</TableCell>
              <TableCell colSpan={2} align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>Brought Forward</TableCell>
              <TableCell colSpan={2} align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>This Period</TableCell>
              <TableCell colSpan={2} align="center" sx={{ fontWeight: "bold" }}>Balance</TableCell>
            </TableRow>
            <TableRow>
              <TableCell align="center" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>Debit</TableCell>
              <TableCell align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>Credit</TableCell>
              <TableCell align="center" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>Debit</TableCell>
              <TableCell align="center" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>Credit</TableCell>
              <TableCell align="center" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>Debit</TableCell>
              <TableCell align="center" sx={{ fontWeight: "bold" }}>Credit</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {Object.entries(groupedRows).map(([className, typeGroups]) => {
              const allClassRows = Object.values(typeGroups).flat();
              const classTotals = {
                broughtForwardDebit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardDebit) || 0), 0),
                broughtForwardCredit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardCredit) || 0), 0),
                thisPeriodDebit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodDebit) || 0), 0),
                thisPeriodCredit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodCredit) || 0), 0),
                balanceCredit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.balanceCredit) || 0), 0),
                balanceDebit: allClassRows.reduce((sum, r) => sum + (parseFloat(r.balanceDebit) || 0), 0),
              };

              return (
                <React.Fragment key={className}>
                  <TableRow sx={{ backgroundColor: "#1565c0", borderTop: "3px solid #0d47a1" }}>
                    <TableCell colSpan={8} sx={{ fontWeight: "bold", fontSize: "1.2em", color: "white", textAlign: "center" }}>
                      {(() => {
                        const chartClass = (chartClasses as any[]).find(c => c.class_name === className);
                        const classId = chartClass?.cid || chartClass?.id || '?';
                        return `Class ${classId} - ${className}`;
                      })()}
                    </TableCell>
                  </TableRow>

                  {Object.entries(typeGroups).map(([typeName, groupRows]) => {
                    const groupTotals = {
                      broughtForwardDebit: groupRows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardDebit) || 0), 0),
                      broughtForwardCredit: groupRows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardCredit) || 0), 0),
                      thisPeriodDebit: groupRows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodDebit) || 0), 0),
                      thisPeriodCredit: groupRows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodCredit) || 0), 0),
                      balanceCredit: groupRows.reduce((sum, r) => sum + (parseFloat(r.balanceCredit) || 0), 0),
                      balanceDebit: groupRows.reduce((sum, r) => sum + (parseFloat(r.balanceDebit) || 0), 0),
                    };

                    return (
                      <React.Fragment key={typeName}>
                        <TableRow sx={{ backgroundColor: "#e3f2fd", borderTop: "2px solid #1976d2" }}>
                          <TableCell colSpan={8} sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#1976d2" }}>
                            {typeName}
                          </TableCell>
                        </TableRow>

                        {groupRows.map((r) => (
                          <TableRow key={r.id} hover>
                            <TableCell sx={{ borderRight: "2px solid #e0e0e0" }}>{r.account}</TableCell>
                            <TableCell sx={{ borderRight: "2px solid #e0e0e0" }}>{r.accountName}</TableCell>
                            <TableCell align="right" sx={{ borderRight: "1px solid #e0e0e0" }}>{r.broughtForwardDebit}</TableCell>
                            <TableCell align="right" sx={{ borderRight: "2px solid #e0e0e0" }}>{r.broughtForwardCredit}</TableCell>
                            <TableCell align="right" sx={{ borderRight: "1px solid #e0e0e0" }}>{r.thisPeriodDebit}</TableCell>
                            <TableCell align="right" sx={{ borderRight: "2px solid #e0e0e0" }}>{r.thisPeriodCredit}</TableCell>
                            <TableCell align="right" sx={{ borderRight: "1px solid #e0e0e0" }}>{r.balanceCredit}</TableCell>
                            <TableCell align="right">{r.balanceDebit}</TableCell>
                          </TableRow>
                        ))}

                        <TableRow sx={{ backgroundColor: "#f5f5f5", borderTop: "1px solid #e0e0e0" }}>
                          <TableCell colSpan={2} sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", paddingLeft: 4 }}>
                            Subtotal - {typeName}:
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>
                            {groupTotals.broughtForwardDebit.toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>
                            {groupTotals.broughtForwardCredit.toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>
                            {groupTotals.thisPeriodDebit.toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0" }}>
                            {groupTotals.thisPeriodCredit.toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0" }}>
                            {groupTotals.balanceCredit.toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: "bold" }}>
                            {groupTotals.balanceDebit.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })}

                  <TableRow sx={{ backgroundColor: "#e8eaf6", borderTop: "2px solid #3f51b5" }}>
                    <TableCell colSpan={2} sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", paddingLeft: 2, fontSize: "1.1em", color: "#3f51b5" }}>
                      {(() => {
                        const chartClass = (chartClasses as any[]).find(c => c.class_name === className);
                        const classId = chartClass?.cid || chartClass?.id || '?';
                        return `Class ${classId} Total - ${className}`;
                      })()}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.broughtForwardDebit.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.broughtForwardCredit.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.thisPeriodDebit.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.thisPeriodCredit.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.balanceCredit.toFixed(2)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#3f51b5" }}>
                      {classTotals.balanceDebit.toFixed(2)}
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              );
            })}

            <TableRow sx={{ backgroundColor: "#e8f5e8", borderTop: "3px solid #4caf50" }}>
              <TableCell colSpan={2} sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                GRAND TOTAL {toDate ? ` - ${toDate}` : ''}:
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardDebit) || 0), 0).toFixed(2)}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.broughtForwardCredit) || 0), 0).toFixed(2)}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodDebit) || 0), 0).toFixed(2)}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "2px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.thisPeriodCredit) || 0), 0).toFixed(2)}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", borderRight: "1px solid #e0e0e0", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.balanceCredit) || 0), 0).toFixed(2)}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#2e7d32" }}>
                {rows.reduce((sum, r) => sum + (parseFloat(r.balanceDebit) || 0), 0).toFixed(2)}
              </TableCell>
            </TableRow>
          </TableBody>

          <TableFooter>
            <TableRow>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25, { label: "All", value: -1 }]}
                colSpan={8}
                count={rows.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                showFirstButton
                showLastButton
              />
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
    </Stack>
  );
}
