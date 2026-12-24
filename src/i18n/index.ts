import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enApp from "./locales/en/app.json";
import enErrors from "./locales/en/errors.json";
import enGlossary from "./locales/en/glossary.json";
import esApp from "./locales/es/app.json";
import esErrors from "./locales/es/errors.json";
import esGlossary from "./locales/es/glossary.json";
import ptApp from "./locales/pt-BR/app.json";
import ptErrors from "./locales/pt-BR/errors.json";
import ptGlossary from "./locales/pt-BR/glossary.json";

const english = { app: enApp, errors: enErrors, glossary: enGlossary };

/**
 * To add a language, copy the files of another one, translate them, and add it here. What
 * is missing in it appears in English, and the tests say what that is.
 */
export const resources = {
  en: english,
  "pt-BR": { app: ptApp, errors: ptErrors, glossary: ptGlossary },
  es: { app: esApp, errors: esErrors, glossary: esGlossary },
};

export type Language = keyof typeof resources;

/** In their own words, for who can't read the current one */
export const LANGUAGES: Record<Language, string> = {
  en: "English",
  "pt-BR": "Português",
  es: "Español",
};

i18n.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  defaultNS: "app",
  // The texts are already here, so nothing has to wait for them
  initAsync: false,
  // React already does it
  interpolation: { escapeValue: false },
});

export default i18n;

declare module "i18next" {
  // The keys are checked when compiling
  interface CustomTypeOptions {
    defaultNS: "app";
    resources: typeof english;
  }
}
