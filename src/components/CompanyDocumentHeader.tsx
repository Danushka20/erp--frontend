import { Box, Stack, Typography } from "@mui/material";
import { useCompanyHeader } from "../hooks/useCompanyHeader";

/** Company branding for on-screen print / document views. */
export default function CompanyDocumentHeader() {
  const { company, showLogo } = useCompanyHeader();

  if (!company) return null;

  return (
    <Box
      className="company-document-header"
      sx={{
        display: "flex",
        gap: 2,
        mb: 2,
        pb: 2,
        borderBottom: "1px solid",
        borderColor: "divider",
        "@media print": { mb: 1 },
      }}
    >
      {showLogo && company.company_logo_url && (
        <Box component="img" src={company.company_logo_url} alt="Company logo" sx={{ maxHeight: 72, maxWidth: 180 }} />
      )}
      <Stack spacing={0.25} sx={{ fontSize: "0.85rem" }}>
        <Typography variant="subtitle1" fontWeight="bold">
          {company.name}
        </Typography>
        {company.address && <Typography whiteSpace="pre-line">{company.address}</Typography>}
        {company.domicile && <Typography>{company.domicile}</Typography>}
        {company.phone_number && <Typography>Tel: {company.phone_number}</Typography>}
        {company.fax_number && <Typography>Fax: {company.fax_number}</Typography>}
        {company.email_address && <Typography>{company.email_address}</Typography>}
        {company.official_company_number && <Typography>Co. No: {company.official_company_number}</Typography>}
        {company.GSTNo && <Typography>GST: {company.GSTNo}</Typography>}
      </Stack>
    </Box>
  );
}
