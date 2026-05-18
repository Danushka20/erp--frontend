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
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";
import api from "../../../../api/apiClient";
import DimensionSelect from "../../../../components/DimensionSelect";

interface BalanceSheetRow {
  id: number;
  code: string;
  description: string;
  class: string;
  type: string;
  amount: string;
}

function BalanceSheetDrilldown() {
  const navigate = useNavigate();
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));

  const [asAtDate, setAsAtDate] = useState("");
  const [dimension, setDimension] = useState("");

  const { data: apiRows = [], isLoading, refetch } = useQuery({
    queryKey: ["balanceSheet", asAtDate, dimension],
    queryFn: async () => {
      try {
        const response = await api.post("/api/balance-sheet/search", {
          asAtDate,
          dimension,
        });
        return response.data || [];
      } catch (error) {
        console.error("Balance sheet search failed:", error);
        return [];
      }
    },
    enabled: false,
  });

  const { assets, liabilities, equity } = useMemo(() => {
    const grouped = {
      assets: [] as BalanceSheetRow[],
      liabilities: [] as BalanceSheetRow[],
      equity: [] as BalanceSheetRow[],
    };

    (apiRows as any[]).forEach((item: any, index: number) => {
      const row: BalanceSheetRow = {
        id: item.code || index,
        code: item.code || "",
        description: item.description || "",
        class: item.class || "",
        type: item.type || "",
        amount: item.amount ? parseFloat(item.amount).toFixed(2) : "0.00",
      };

      const acctType = Number(item.account_type);
      if ([1, 2, 3].includes(acctType) || item.class?.toLowerCase().includes("asset")) {
        grouped.assets.push(row);
      } else if ([4, 5].includes(acctType) || item.class?.toLowerCase().includes("liabilit")) {
        grouped.liabilities.push(row);
      } else if ([6, 7].includes(acctType) || item.class?.toLowerCase().includes("equit")) {
        grouped.equity.push(row);
      }
    });

    return grouped;
  }, [apiRows]);

  const totalAssets = assets.reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0);
  const totalLiabilities = liabilities.reduce((sum, l) => sum + (parseFloat(l.amount) || 0), 0);
  const totalEquity = equity.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  return (
    <Stack spacing={2}>
      <Box sx={{ padding: theme.spacing(2), boxShadow: 2, borderRadius: 1, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <Box>
          <PageTitle title="Balance Sheet" />
          <Breadcrumb breadcrumbs={[{ title: "Home", href: "/home" }, { title: "Balance Sheet" }]} />
        </Box>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>Back</Button>
      </Box>

      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              size="small"
              label="As at:"
              type="date"
              value={asAtDate}
              onChange={(e) => setAsAtDate(e.target.value)}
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

          <Grid item xs={12} sm={4}>
            <Button
              variant="contained"
              onClick={() => refetch()}
              disabled={isLoading}
              sx={{ height: '40px', width: '100%' }}
            >
              {isLoading ? "Loading..." : "Show"}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper} sx={{ p: 1 }}>
        <Table>
          <TableBody>
            <TableRow sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
              <TableCell colSpan={2} sx={{ fontWeight: "bold", fontSize: "1.2em", color: "black", textAlign: "center" }}>
                Assets
              </TableCell>
            </TableRow>

            {assets.map((asset) => (
              <TableRow key={asset.id} hover>
                <TableCell>{asset.description}</TableCell>
                <TableCell align="right">{asset.amount}</TableCell>
              </TableRow>
            ))}

            <TableRow sx={{ backgroundColor: "#e8eaf6" }}>
              <TableCell sx={{ fontWeight: "bold", paddingLeft: 2, fontSize: "1.1em", color: "#3f51b5" }}>
                Total Assets
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#3f51b5" }}>
                {totalAssets.toFixed(2)}
              </TableCell>
            </TableRow>

            <TableRow sx={{ backgroundColor: "var(--pallet-lighter-blue)", marginTop: 2 }}>
              <TableCell colSpan={2} sx={{ fontWeight: "bold", fontSize: "1.2em", color: "black", textAlign: "center" }}>
                Liabilities
              </TableCell>
            </TableRow>

            {liabilities.map((liability) => (
              <TableRow key={liability.id} hover>
                <TableCell>{liability.description}</TableCell>
                <TableCell align="right">{liability.amount}</TableCell>
              </TableRow>
            ))}

            <TableRow sx={{ backgroundColor: "#e8eaf6" }}>
              <TableCell sx={{ fontWeight: "bold", paddingLeft: 2, fontSize: "1.1em", color: "#3f51b5" }}>
                Total Liabilities
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#3f51b5" }}>
                {totalLiabilities.toFixed(2)}
              </TableCell>
            </TableRow>

            {equity.length > 0 && (
              <>
                <TableRow sx={{ backgroundColor: "var(--pallet-lighter-blue)", marginTop: 2 }}>
                  <TableCell colSpan={2} sx={{ fontWeight: "bold", fontSize: "1.2em", color: "black", textAlign: "center" }}>
                    Equity
                  </TableCell>
                </TableRow>

                {equity.map((e) => (
                  <TableRow key={e.id} hover>
                    <TableCell>{e.description}</TableCell>
                    <TableCell align="right">{e.amount}</TableCell>
                  </TableRow>
                ))}

                <TableRow sx={{ backgroundColor: "#e8eaf6" }}>
                  <TableCell sx={{ fontWeight: "bold", paddingLeft: 2, fontSize: "1.1em", color: "#3f51b5" }}>
                    Total Equity
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em", color: "#3f51b5" }}>
                    {totalEquity.toFixed(2)}
                  </TableCell>
                </TableRow>
              </>
            )}

            <TableRow sx={{ backgroundColor: "#f0f0f0", borderTop: "3px solid #000" }}>
              <TableCell sx={{ fontWeight: "bold", fontSize: "1.1em" }}>
                Total Liabilities + Equity
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: "bold", fontSize: "1.1em" }}>
                {(totalLiabilities + totalEquity).toFixed(2)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

export default BalanceSheetDrilldown;
