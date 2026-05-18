import api from "../api/apiClient";

export async function generateReportPdf(
  reportKey: string,
  params: Record<string, unknown>
): Promise<Blob> {
  const response = await api.post(
    "/api/reports/generate",
    { reportKey, ...params },
    { responseType: "blob" }
  );
  return response.data;
}

export function downloadPdfBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.parentNode?.removeChild(link);
  window.URL.revokeObjectURL(url);
}
