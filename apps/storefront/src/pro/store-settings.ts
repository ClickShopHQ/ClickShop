/**
 * Load the store's runtime settings (language, name, logo — see `lib/store-settings.ts`) before the page renders.
 * The root layout awaits it on every render. Nothing in the plain store: the language stays `src/content/locale.json`
 * and the name `STORE_NAME`.
 */
export async function loadStoreSettings(): Promise<void> {}
