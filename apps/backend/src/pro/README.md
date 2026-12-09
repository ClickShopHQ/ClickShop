# `src/pro/` and `pro.config.ts` — extension points

Stubs that do nothing in the plain store. A hosting provider may replace them at build time to add modules,
payment providers and API middlewares; if you run the store yourself you can fill them with your own.

| File | Adds |
|------|------|
| `../../pro.config.ts` | Medusa modules + payment providers + auth providers and `authMethodsPerActor` (merged in `medusa-config.ts`) |
| `middlewares.ts` | route middlewares (merged in `src/api/middlewares.ts`) |
