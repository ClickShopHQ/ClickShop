import { getBaseURL } from "@lib/util/env"
import { browserConfig, noIndex, storeName } from "@lib/runtime-env"
import { StoreLangProvider } from "@lib/i18n/context"
import { getStoreLang, storeDir } from "@lib/i18n/lang"
import ProHeadLinks from "@pro/head"
import ProBody from "@pro/body"
import { loadStoreSettings } from "@pro/store-settings"
import NavigationProgress from "@modules/common/components/navigation-progress"
import { proMetadata } from "@pro/metadata"
import IntegrationSlot from "@modules/custom-integrations/integration-slot"
import { Metadata } from "next"
import "styles/globals.css"

// Runtime config (ClickPress): metadata depends on per-store env, so it is computed per render, not at build.
export async function generateMetadata(): Promise<Metadata> {
  await loadStoreSettings()
  return {
    ...(await proMetadata()),
    metadataBase: new URL(getBaseURL()),
    applicationName: storeName(),
    // A store on its temporary domain must not be indexed (STORE_NOINDEX=1), like WP's "discourage search engines".
    ...(noIndex() ? { robots: { index: false, follow: false } } : {}),
  }
}

/** Hands the browser the only per-store values it needs; the Medusa API itself is same-origin. */
function StoreRuntimeScript() {
  const json = JSON.stringify(browserConfig()).replace(/</g, "\\u003c")
  return (
    <script
      id="store-runtime"
      dangerouslySetInnerHTML={{ __html: `window.__STORE__=${json};` }}
    />
  )
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  // Runtime settings first (a hosting add-on may change the language/name without a rebuild); the pages below
  // render after this layout, so they read the same values.
  await loadStoreSettings()
  // The store's language: sets <html lang/dir> and the texts of client components.
  const lang = getStoreLang()
  return (
    <html lang={lang} dir={storeDir(lang)} data-mode="light">
      <head>
        <StoreRuntimeScript />
        <ProHeadLinks />
        {/* custom integrations: tags for <head> (src/integrations, AGENTS.md) */}
        <IntegrationSlot name="head" />
      </head>
      <body>
        <StoreLangProvider lang={lang}>
          {/* instant feedback on every click: a top bar until the next page is on screen */}
          <NavigationProgress />
          <ProBody>
            <main className="relative">{props.children}</main>
            {/* custom integrations: site-wide widgets (bars, popups, buttons) */}
            <IntegrationSlot name="body" />
          </ProBody>
        </StoreLangProvider>
      </body>
    </html>
  )
}
