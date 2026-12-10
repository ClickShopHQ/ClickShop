// Lets Node's test runner load the storefront's TypeScript as the app writes it (extensionless relative imports):
//   node --import ./src/lib/util/__tests__/resolve.mjs --test 'src/**/__tests__/*.test.ts'
import { registerHooks } from "node:module"

registerHooks({
  resolve(spec, ctx, next) {
    if ((spec.startsWith("./") || spec.startsWith("../")) && !/\.[cm]?[jt]sx?$/.test(spec)) {
      try {
        return next(`${spec}.ts`, ctx)
      } catch {
        /* not a .ts file: let Node decide */
      }
    }
    return next(spec, ctx)
  },
})
