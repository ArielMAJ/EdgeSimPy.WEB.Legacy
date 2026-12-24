import type { Language } from ".";

export interface Locale {
  languageCode: string | null;
  regionCode: string | null;
}

/** Where most people understand a language, for devices in one that the app doesn't have */
const REGIONS: Partial<Record<Language, Set<string>>> = {
  "pt-BR": new Set("BR PT AO MZ CV GW ST TL".split(" ")),
  es: new Set(
    "ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ".split(" ")
  ),
};

/** The same, as many browsers don't say the region */
const TIME_ZONES: Partial<Record<Language, RegExp>> = {
  "pt-BR":
    /^(Brazil\/|America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Maceio|Belem|Araguaina|Santarem|Manaus|Boa_Vista|Porto_Velho|Cuiaba|Campo_Grande|Rio_Branco|Eirunepe|Noronha)$|Europe\/Lisbon$|Atlantic\/(Azores|Madeira|Cape_Verde)$|Africa\/(Luanda|Maputo|Bissau|Sao_Tome)$)/,
  es: /^(Europe\/Madrid$|Atlantic\/Canary$|Africa\/(Ceuta|Malabo)$|America\/(Argentina\/|Buenos_Aires$|Mexico_City$|Monterrey$|Tijuana$|Cancun$|Merida$|Chihuahua$|Hermosillo$|Mazatlan$|Bogota$|Santiago$|Punta_Arenas$|Lima$|Caracas$|Guayaquil$|Guatemala$|Havana$|La_Paz$|Santo_Domingo$|Tegucigalpa$|Asuncion$|El_Salvador$|Managua$|Costa_Rica$|Panama$|Montevideo$|Puerto_Rico$))/,
};

/**
 * The first language of the person that the app has, whatever the country. If it has none
 * of them, the one of the region or of the time zone, and then English.
 */
export function detectLanguage(
  languages: Language[],
  locales: Locale[],
  timeZone: string | null
): Language {
  for (const { languageCode } of locales) {
    const found = languages.find((it) => it.split("-")[0] === languageCode);
    if (found) return found;
  }
  return (
    languages.find((language) =>
      locales.some(
        ({ regionCode }) => regionCode && REGIONS[language]?.has(regionCode)
      )
    ) ??
    languages.find((language) => TIME_ZONES[language]?.test(timeZone ?? "")) ??
    "en"
  );
}
