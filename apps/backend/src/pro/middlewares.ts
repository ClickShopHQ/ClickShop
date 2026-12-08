import type { MiddlewareRoute } from '@medusajs/framework/http'

/**
 * Extension point: extra route middlewares, merged into src/api/middlewares.ts. Empty in the plain store; a
 * hosting provider may replace this file at build time.
 */
export const proMiddlewares: MiddlewareRoute[] = []
