import React from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";

export default function RevenueCostAccruals() {
  const navigate = useNavigate();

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
          <PageTitle title="Revenue / Cost Accruals" />
          <Breadcrumb
            breadcrumbs={[
              { title: "Home", href: "/home" },
              { title: "Banking & GL", href: "/bankingandgeneralledger" },
              { title: "Revenue / Cost Accruals" },
            ]}
          />
        </Box>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Back
        </Button>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Typography sx={{ mb: 2 }}>
          Record period-end revenue or cost accruals using a journal entry. Debits and credits should
          balance before you post.
        </Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            variant="contained"
            onClick={() => navigate("/bankingandgeneralledger/transactions/journal-entry")}
          >
            New accrual journal entry
          </Button>
          <Button
            variant="outlined"
            onClick={() =>
              navigate("/bankingandgeneralledger/inquiriesandreports/journal-inquiry")
            }
          >
            Journal inquiry
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate("/bankingandgeneralledger/inquiriesandreports/gl-inquiry")}
          >
            GL inquiry
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
}
