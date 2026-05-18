import type { StorageFile } from "./StorageFiles.util";

export function resolveLogoSrc(
  logo: string | File | StorageFile | undefined
): string | undefined {
  if (!logo) return undefined;
  if (typeof logo === "string") return logo;
  if (logo instanceof File) return URL.createObjectURL(logo);
  return logo.imageUrl ?? (logo as { signedUrl?: string }).signedUrl;
}
