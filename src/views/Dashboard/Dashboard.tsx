import React, { useMemo } from 'react';
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  Stack,
  Chip,
  alpha,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Alert,
} from '@mui/material';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import StatCard from '../../components/StatCard';
import CustomPieChart from '../../components/CustomPieChart';
import PageLoader from '../../components/PageLoader';
import useCurrentUser from '../../hooks/useCurrentUser';
import { useCurrentOrganization } from '../../utils/index.html';
import { getDashboardSummary } from '../../api/Dashboard/DashboardApi';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocalMallIcon from '@mui/icons-material/LocalMall';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PaymentsIcon from '@mui/icons-material/Payments';
import FactoryIcon from '@mui/icons-material/Factory';
import FolderIcon from '@mui/icons-material/Folder';
import ScienceIcon from '@mui/icons-material/Science';
import EmergencyIcon from '@mui/icons-material/Emergency';
import ChangeHistoryIcon from '@mui/icons-material/ChangeHistory';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleIcon from '@mui/icons-material/Schedule';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

const PRIMARY = '#024271';
const CHART_COLORS = ['#024271', '#10b981', '#f59e0b', '#6366f1', '#ef4444', '#8b5cf6'];

const moduleLinks = [
  { title: 'Sales', description: 'Orders, invoices & payments', href: '/sales/transactions', icon: <ShoppingCartIcon />, color: '#1976d2' },
  { title: 'Purchase', description: 'POs, GRN & supplier payments', href: '/purchase/transactions', icon: <LocalMallIcon />, color: '#2e7d32' },
  { title: 'Items & Inventory', description: 'Stock, transfers & adjustments', href: '/itemsandinventory/transactions', icon: <FolderIcon />, color: '#ed6c02' },
  { title: 'Manufacturing', description: 'Work orders & production', href: '/manufacturing/transactions', icon: <ScienceIcon />, color: '#7b1fa2' },
  { title: 'Fixed Assets', description: 'Asset register & depreciation', href: '/fixedassets/transactions', icon: <EmergencyIcon />, color: '#c62828' },
  { title: 'Dimension', description: 'Cost centres & projects', href: '/dimension/transactions', icon: <ChangeHistoryIcon />, color: '#00838f' },
  { title: 'Banking & GL', description: 'Payments, journals & accounts', href: '/bankingandgeneralledger/transactions', icon: <PeopleAltIcon />, color: PRIMARY },
  { title: 'Setup', description: 'Company, users & chart of accounts', href: '/setup/companysetup', icon: <SettingsOutlinedIcon />, color: '#546e7a' },
];

const statusColor: Record<string, 'success' | 'warning' | 'default'> = {
  Posted: 'success',
  Pending: 'warning',
  Draft: 'default',
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatAmount(value: number | null): string {
  if (value === null || value === undefined) return '—';
  return formatCurrency(value);
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { organizationName } = useCurrentOrganization();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: getDashboardSummary,
    refetchOnWindowFocus: false,
  });

  const displayName = useMemo(() => {
    if (user?.first_name) return user.first_name;
    if (user?.email) return user.email.split('@')[0];
    return 'there';
  }, [user]);

  const today = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  const salesChange = data?.kpis.sales_mtd.change ?? 0;
  const salesChipLabel =
    salesChange >= 0
      ? `Sales up ${Math.abs(salesChange)}% vs last month`
      : `Sales down ${Math.abs(salesChange)}% vs last month`;

  if (isLoading) {
    return <PageLoader />;
  }

  if (isError || !data) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">
          Failed to load dashboard data. {(error as Error)?.message || 'Please ensure the backend is running.'}
        </Alert>
      </Box>
    );
  }

  const {
    kpis,
    sales_vs_purchases: salesVsPurchasesData,
    module_distribution: moduleDistribution,
    cash_flow: cashFlowData,
    recent_activity: recentActivity,
    alerts,
  } = data;

  return (
    <Box
      sx={{
        p: { xs: 2, sm: 3, md: 4 },
        minHeight: '100%',
        background: `linear-gradient(180deg, ${alpha(PRIMARY, 0.04)} 0%, #f8fafc 280px, #f8fafc 100%)`,
      }}
    >
      <Card
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: 3,
          overflow: 'hidden',
          border: '1px solid',
          borderColor: alpha(PRIMARY, 0.12),
          background: `linear-gradient(135deg, ${PRIMARY} 0%, #0369a1 55%, #0ea5e9 100%)`,
          color: '#fff',
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="overline" sx={{ opacity: 0.85, letterSpacing: 1.2 }}>
                {organizationName}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', mt: 0.5 }}>
                {getGreeting()}, {displayName}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                {today} · Live data as at {data.as_at}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip
                icon={salesChange >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
                label={salesChipLabel}
                size="small"
                sx={{ bgcolor: alpha('#fff', 0.15), color: '#fff', fontWeight: 600 }}
              />
              <Chip
                icon={<CheckCircleOutlineIcon />}
                label="Live from database"
                size="small"
                sx={{ bgcolor: alpha('#fff', 0.15), color: '#fff', fontWeight: 600 }}
              />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Sales (MTD)"
            value={formatCurrency(kpis.sales_mtd.value)}
            change={kpis.sales_mtd.change}
            icon={<ShoppingCartIcon />}
            iconColor="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Purchases (MTD)"
            value={formatCurrency(kpis.purchases_mtd.value)}
            change={kpis.purchases_mtd.change}
            icon={<LocalMallIcon />}
            iconColor="#2e7d32"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Receivables"
            value={formatCurrency(kpis.receivables.value)}
            change={kpis.receivables.change}
            icon={<ReceiptLongIcon />}
            iconColor="#6366f1"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Payables"
            value={formatCurrency(kpis.payables.value)}
            change={kpis.payables.change}
            icon={<PaymentsIcon />}
            iconColor="#f59e0b"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Inventory Value"
            value={formatCurrency(kpis.inventory_value.value)}
            change={kpis.inventory_value.change}
            icon={<Inventory2Icon />}
            iconColor="#ed6c02"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2}>
          <StatCard
            title="Bank Balance"
            value={formatCurrency(kpis.bank_balance.value)}
            change={kpis.bank_balance.change}
            icon={<AccountBalanceIcon />}
            iconColor={PRIMARY}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={8}>
          <Card
            elevation={0}
            sx={{
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              height: '100%',
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} color="#1e293b">
                Sales vs Purchases
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Monthly comparison (year to date)
              </Typography>
              {salesVsPurchasesData.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 8, textAlign: 'center' }}>
                  No sales or purchase data for this period yet.
                </Typography>
              ) : (
                <Box sx={{ width: '100%', height: 320 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesVsPurchasesData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={8} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                      <Tooltip
                        cursor={{ fill: alpha(PRIMARY, 0.06) }}
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.08)',
                        }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                      <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: 16 }} />
                      <Bar dataKey="sales" name="Sales" fill={PRIMARY} radius={[6, 6, 0, 0]} barSize={22} />
                      <Bar dataKey="purchases" name="Purchases" fill="#94a3b8" radius={[6, 6, 0, 0]} barSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card
            elevation={0}
            sx={{
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              height: '100%',
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} color="#1e293b">
                Transactions by Module
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                This month
              </Typography>
              {moduleDistribution.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 8, textAlign: 'center' }}>
                  No transactions recorded this month.
                </Typography>
              ) : (
                <CustomPieChart
                  data={moduleDistribution}
                  width="100%"
                  height={300}
                  innerRadius={65}
                  outerRadius={95}
                  colors={CHART_COLORS}
                />
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={5}>
          <Card
            elevation={0}
            sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', height: '100%' }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} color="#1e293b" sx={{ mb: 0.5 }}>
                Cash Flow Trend
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Weekly bank inflow vs outflow
              </Typography>
              {cashFlowData.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
                  No bank transactions in the last 4 weeks.
                </Typography>
              ) : (
                <Box sx={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={cashFlowData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ef4444" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }}
                        formatter={(value: number) => formatCurrency(value)}
                      />
                      <Area type="monotone" dataKey="inflow" stroke="#10b981" fill="url(#inflowGrad)" strokeWidth={2} name="Inflow" />
                      <Area type="monotone" dataKey="outflow" stroke="#ef4444" fill="url(#outflowGrad)" strokeWidth={2} name="Outflow" />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card
            elevation={0}
            sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', height: '100%' }}
          >
            <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
              <Box sx={{ px: 3, pt: 3, pb: 1 }}>
                <Typography variant="h6" fontWeight={700} color="#1e293b">
                  Recent Activity
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Latest transactions across modules
                </Typography>
              </Box>
              {recentActivity.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ px: 3, pb: 3 }}>
                  No recent transactions found.
                </Typography>
              ) : (
                <List disablePadding>
                  {recentActivity.map((item, index) => (
                    <React.Fragment key={item.id}>
                      <ListItem sx={{ px: 3, py: 1.25 }}>
                        <ListItemIcon sx={{ minWidth: 40 }}>
                          <FactoryIcon sx={{ color: alpha(PRIMARY, 0.7), fontSize: 22 }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: '55%' }}>
                                {item.ref}
                              </Typography>
                              <Typography variant="body2" fontWeight={600} color="text.primary">
                                {formatAmount(item.amount)}
                              </Typography>
                            </Stack>
                          }
                          secondary={
                            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.25 }}>
                              <Typography variant="caption" color="text.secondary">
                                {item.type}
                              </Typography>
                              <Stack direction="row" spacing={0.5} alignItems="center">
                                <Chip
                                  label={item.status}
                                  size="small"
                                  color={statusColor[item.status] ?? 'default'}
                                  sx={{ height: 20, fontSize: '0.65rem' }}
                                />
                                <Typography variant="caption" color="text.disabled">
                                  {item.time}
                                </Typography>
                              </Stack>
                            </Stack>
                          }
                        />
                      </ListItem>
                      {index < recentActivity.length - 1 && <Divider component="li" />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card
            elevation={0}
            sx={{
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              height: '100%',
              bgcolor: alpha('#fef3c7', 0.35),
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                <WarningAmberIcon sx={{ color: '#d97706' }} />
                <Typography variant="h6" fontWeight={700} color="#1e293b">
                  Alerts & Reminders
                </Typography>
              </Stack>
              {alerts.length === 0 ? (
                <Alert severity="success" sx={{ bgcolor: '#fff' }}>
                  No alerts — everything looks good.
                </Alert>
              ) : (
                <Stack spacing={1.5}>
                  {alerts.map((alert, i) => (
                    <Box
                      key={i}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#fff',
                        border: '1px solid',
                        borderColor:
                          alert.severity === 'warning' ? alpha('#f59e0b', 0.35) : alpha(PRIMARY, 0.2),
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="flex-start">
                        {alert.severity === 'warning' ? (
                          <WarningAmberIcon sx={{ fontSize: 18, color: '#d97706', mt: 0.2 }} />
                        ) : (
                          <ScheduleIcon sx={{ fontSize: 18, color: PRIMARY, mt: 0.2 }} />
                        )}
                        <Typography variant="body2" fontWeight={500} color="#334155">
                          {alert.label}
                        </Typography>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6" fontWeight={700} color="#1e293b">
              Quick Access
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Jump to any ERP module
            </Typography>
          </Box>
        </Stack>
        <Grid container spacing={2}>
          {moduleLinks.map((mod) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={mod.title}>
              <Card
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e2e8f0',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: alpha(mod.color, 0.5),
                    boxShadow: `0 8px 24px ${alpha(mod.color, 0.12)}`,
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                <ListItemButton onClick={() => navigate(mod.href)} sx={{ p: 2.5, borderRadius: 3 }}>
                  <ListItemIcon sx={{ minWidth: 48 }}>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: alpha(mod.color, 0.1),
                        color: mod.color,
                      }}
                    >
                      {React.cloneElement(mod.icon, { fontSize: 'medium' })}
                    </Box>
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle2" fontWeight={700} color="#1e293b">
                        {mod.title}
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                        {mod.description}
                      </Typography>
                    }
                  />
                  <IconButton size="small" sx={{ color: 'text.disabled' }} aria-label={`Open ${mod.title}`}>
                    <ArrowForwardIcon fontSize="small" />
                  </IconButton>
                </ListItemButton>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default Dashboard;
