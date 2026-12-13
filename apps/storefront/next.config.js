// ClickPress: the storefront is built ONCE into the store-template artifact and configured per store at
// runtime (src/lib/runtime-env.ts), so there is no build-time env check — MEDUSA_PUBLISHABLE_KEY arrives when
// the store's systemd unit starts.

/**
 * Medusa Cloud-related environment variables
 */
const S3_HOSTNAME = process.env.MEDUSA_CLOUD_S3_HOSTNAME
const S3_PATHNAME = process.env.MEDUSA_CLOUD_S3_PATHNAME

// Extension point (see src/pro/README.md): extra response headers. Empty in the plain store.
const pro = require("./pro.next.js")

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  reactStrictMode: true,
  // ClickShop: a store's build runs in a container with a process limit and the store's own CPU share. Next.js
  // otherwise starts one build worker per HOST cpu (31 on a 32-core machine) and the build dies with "can't spawn
  // worker thread". Keep this when editing the file.
  experimental: {
    cpus: 2,
    workerThreads: false,
    // How long a page fetched ahead of a click (viewport / hover prefetch) is reused in the browser: 60 s, the same
    // as the server's catalogue cache (src/lib/data/cookies.ts), instead of Next's 5 min — so a product or price the
    // owner just changed is not hidden by the browser's copy for longer than by the server's.
    staleTimes: { static: 60 },
    // Lets <Link unstable_dynamicOnHover> (LocalizedClientLink) fetch a per-request page in full on hover/touch.
    dynamicOnHover: true,
  },
  // Self-contained server (server.js + traced node_modules) — what runs in production.
  output: "standalone",
  // Trace from the template's own root, not the surrounding monorepo (which has its own lockfile).
  outputFileTracingRoot: require("path").join(__dirname, "../.."),
  // Store content (pages, blog posts, policies — see AGENTS.md "Store content") is read from disk at render time
  // by src/lib/content.ts; copy the folder into the standalone server so it is there on the VM.
  outputFileTracingIncludes: {
    "/**": ["./src/content/**/*"],
  },
  async headers() {
    return [
      ...pro.headers,
      {
        source: "/:countryCode/products/:handle",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/:countryCode/products/:handle([^/.]+).md",
          destination: "/:countryCode/products/:handle/markdown",
        },
        {
          source: "/:countryCode/products/:handle([^/.]+)",
          has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
          destination: "/:countryCode/products/:handle/markdown",
        },
      ],
    }
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // No image optimizer runs in the store (memory): the backend writes WebP copies of each upload at 400/800/1600 px
    // and this loader points next/image's srcset at them (src/lib/util/image-loader.ts). The sizes below are exactly
    // those copies, so every srcset entry is a real file. Other images are served as they are.
    loader: "custom",
    loaderFile: "./src/lib/util/image-loader.ts",
    deviceSizes: [400, 800, 1600],
    imageSizes: [],
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      // Product images uploaded in the store admin are served by Medusa at <store domain>/static/… .
      {
        protocol: "https",
        hostname: "**",
        pathname: "/static/**",
      },
      {
        protocol: "https",
        hostname: "*.s3.*.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.s3.amazonaws.com",
      },
      ...(S3_HOSTNAME && S3_PATHNAME
        ? [
            {
              protocol: "https",
              hostname: S3_HOSTNAME,
              pathname: S3_PATHNAME,
            },
          ]
        : []),
    ],
  },
}

module.exports = nextConfig
