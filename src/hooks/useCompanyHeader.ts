import { useQuery } from "@tanstack/react-query";
import { getCompanies } from "../api/CompanySetup/CompanySetupApi";

export interface CompanyHeaderInfo {
  name: string;
  address: string;
  domicile: string;
  phone_number: string;
  fax_number: string;
  email_address: string;
  official_company_number: string;
  GSTNo: string;
  company_logo_url: string | null;
}

export function useCompanyHeader() {
  const { data, isLoading } = useQuery({
    queryKey: ["company-setup-header"],
    queryFn: async () => {
      try {
        return await getCompanies();
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const company = Array.isArray(data) && data.length > 0 ? (data[0] as CompanyHeaderInfo) : null;

  return {
    company,
    isLoading,
    showLogo: Boolean(company?.company_logo_url),
  };
}
