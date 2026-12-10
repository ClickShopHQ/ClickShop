// The storefront pins @types/node 17, which predates node:test. Only what the tests use; merges with newer types.
declare module "node:test" {
  export function test(name: string, fn: () => void | Promise<void>): void
}
