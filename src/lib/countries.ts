export interface CountryInfo {
  code: string;
  name: string;
  flag: string;
}

export const COUNTRIES: Record<string, CountryInfo> = {
  PE: { code: "PE", name: "Peru", flag: "🇵🇪" },
  MX: { code: "MX", name: "Mexico", flag: "🇲🇽" },
  CL: { code: "CL", name: "Chile", flag: "🇨🇱" },
  AR: { code: "AR", name: "Argentina", flag: "🇦🇷" },
  BR: { code: "BR", name: "Brasil", flag: "🇧🇷" },
  CO: { code: "CO", name: "Colombia", flag: "🇨🇴" },
  UY: { code: "UY", name: "Uruguay", flag: "🇺🇾" },
  PY: { code: "PY", name: "Paraguay", flag: "🇵🇾" },
  BO: { code: "BO", name: "Bolivia", flag: "🇧🇴" },
  EC: { code: "EC", name: "Ecuador", flag: "🇪🇨" },
  VE: { code: "VE", name: "Venezuela", flag: "🇻🇪" },
  CR: { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
  PA: { code: "PA", name: "Panama", flag: "🇵🇦" },
  DO: { code: "DO", name: "Rep. Dominicana", flag: "🇩🇴" },
  GT: { code: "GT", name: "Guatemala", flag: "🇬🇹" },
  SV: { code: "SV", name: "El Salvador", flag: "🇸🇻" },
  HN: { code: "HN", name: "Honduras", flag: "🇭🇳" },
  NI: { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
};

export const REGIONAL_LABEL = "Regional";
export const REGIONAL_FLAG = "🌎"; // 🌎

export function getCountryInfo(code: string | null | undefined): CountryInfo | null {
  if (!code) return null;
  return COUNTRIES[code.toUpperCase()] ?? null;
}

export function formatCountryLabel(code: string | null | undefined): string {
  const info = getCountryInfo(code);
  if (info) return `${info.flag} ${info.name}`;
  return `${REGIONAL_FLAG} ${REGIONAL_LABEL}`;
}
