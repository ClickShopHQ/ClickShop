# Store texts (i18n)

The shop's own texts (cart, checkout, account, order pages) in the store's language.

- **Which language:** `src/content/locale.json` `{ "lang": "he" }` → Hebrew; missing/other → English (unchanged).
  Server: `getStoreLang()` (`lang.ts`). Client: `useStoreLang()` (`context.tsx`, provided by the root layout).
  The root layout also sets `<html lang dir>` from it (Hebrew = `rtl`).
- **Dictionaries:** `texts/<area>.ts`, each `const en = {…}` + `const he: typeof en = {…}` +
  `export const <area>Texts = (lang: StoreLang) => (lang === "he" ? he : en)`.
  Never write a Hebrew string in a component: add a key to both languages.
- **Dates:** `formatShopDate()` (`format.ts`).
- The product page keeps its own dictionary (`modules/products/texts.ts`).
