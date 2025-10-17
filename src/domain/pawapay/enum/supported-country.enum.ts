export enum SupportedCountry {
  GHA = "GHA",
  GAB = "GAB",
  LSO = "LSO",
  CMR = "CMR",
  NGA = "NGA",
  BEN = "BEN",
  MLI = "MLI",
  SLE = "SLE",
  UGA = "UGA",
  ZMB = "ZMB",
  CIV = "CIV",
  KEN = "KEN",
  ETH = "ETH",
  COD = "COD",
  MOZ = "MOZ",
  COG = "COG",
  TZA = "TZA",
  BFA = "BFA",
  SEN = "SEN",
  TGO = "TGO",
  RWA = "RWA",
  MWI = "MWI",
}

// Optional: Map country names to codes
export const SupportedCountryNameToCode: Record<string, SupportedCountry> = {
  Ghana: SupportedCountry.GHA,
  Gabon: SupportedCountry.GAB,
  Lesotho: SupportedCountry.LSO,
  Cameroon: SupportedCountry.CMR,
  Nigeria: SupportedCountry.NGA,
  Benin: SupportedCountry.BEN,
  Mali: SupportedCountry.MLI,
  "Sierra Leone": SupportedCountry.SLE,
  Uganda: SupportedCountry.UGA,
  Zambia: SupportedCountry.ZMB,
  "Ivory Coast": SupportedCountry.CIV,
  Kenya: SupportedCountry.KEN,
  Ethiopia: SupportedCountry.ETH,
  "Congo (DRC)": SupportedCountry.COD,
  Mozambique: SupportedCountry.MOZ,
  "Congo (Republic)": SupportedCountry.COG,
  Tanzania: SupportedCountry.TZA,
  "Burkina Faso": SupportedCountry.BFA,
  Senegal: SupportedCountry.SEN,
  Togo: SupportedCountry.TGO,
  Rwanda: SupportedCountry.RWA,
  Malawi: SupportedCountry.MWI,
};

export function getSupportedCountryCode(countryName: string): SupportedCountry {
  return SupportedCountryNameToCode[countryName] || SupportedCountry.GHA;
}
