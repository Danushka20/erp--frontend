import React, { useState } from "react";
import {
  Box,
  Button,
  Stack,
  Paper,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  MenuItem,
  Chip,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";
import { getUserLoginLogs } from "../../../../api/UserLoginLog/UserLoginLogApi";

export default function UserLoginLogs() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [successFilter, setSuccessFilter] = useState<string>("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [searchParams, setSearchParams] = useState({
    email: "",
    role: "",
    fromDate: "",
    toDate: "",
    success: "" as string | boolean,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["user-login-logs", searchParams, page, rowsPerPage],
    queryFn: () =>
      getUserLoginLogs({
        email: searchParams.email || undefined,
        role: searchParams.role || undefined,
        fromDate: searchParams.fromDate || undefined,
        toDate: searchParams.toDate || undefined,
        success:
          searchParams.success === ""
            ? undefined
            : searchParams.success === "true",
        page: page + 1,
        per_page: rowsPerPage,
      }),
  });

  const rows = data?.data ?? [];

  const handleSearch = () => {
    setPage(0);
    setSearchParams({
      email,
      role: roleFilter,
      fromDate,
      toDate,
      success: successFilter,
    });
    refetch();
  };

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          padding: theme.spacing(2),
          boxShadow: 2,
          borderRadius: 1,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Box>
          <PageTitle title="User Login Activity" />
          <Breadcrumb
            breadcrumbs={[
              { title: "Setup", href: "/setup" },
              { title: "Maintenance", href: "/setup/maintenance" },
              { title: "User Login Activity" },
            ]}
          />
        </Box>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Box>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="center">
          <TextField
            label="Email"
            size="small"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            sx={{ minWidth: 180 }}
          />
          <TextField
            select
            label="Role"
            size="small"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">All roles</MenuItem>
            <MenuItem value="Admin">Admin</MenuItem>
            <MenuItem value="User">User</MenuItem>
          </TextField>
          <TextField
            label="From"
            type="date"
            size="small"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="To"
            type="date"
            size="small"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            select
            label="Status"
            size="small"
            value={successFilter}
            onChange={(e) => setSuccessFilter(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Success</MenuItem>
            <MenuItem value="false">Failed</MenuItem>
          </TextField>
          <Button variant="contained" startIcon={<SearchIcon />} onClick={handleSearch}>
            Search
          </Button>
        </Stack>
      </Paper>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
            <TableRow>
              <TableCell>Date / Time</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>IP Address</TableCell>
              <TableCell>Device</TableCell>
              <TableCell>Browser</TableCell>
              <TableCell>Platform</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9}>Loading...</TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9}>
                  <Typography color="text.secondary">
                    No login records yet. Log out and sign in again (as Admin) to record activity.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    {row.logged_in_at
                      ? new Date(row.logged_in_at).toLocaleString()
                      : ""}
                  </TableCell>
                  <TableCell>{row.full_name || "—"}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.user_role || "—"}
                      color={row.user_role === "Admin" ? "primary" : "default"}
                    />
                  </TableCell>
                  <TableCell>{row.email || "—"}</TableCell>
                  <TableCell>{row.ip_address || "—"}</TableCell>
                  <TableCell>{row.device_summary || "—"}</TableCell>
                  <TableCell>{row.browser || "—"}</TableCell>
                  <TableCell>{row.platform || "—"}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.success ? "Success" : "Failed"}
                      color={row.success ? "success" : "error"}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          count={data?.total ?? 0}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      </TableContainer>
    </Stack>
  );
}
