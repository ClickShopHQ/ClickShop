/**
 * ClickShop seed — safe to run again, after `medusa db:migrate`:
 *
 *   npx medusa exec ./src/scripts/clickshop-seed.ts
 *
 * The catalogue (Israel region in ILS, sales channel, stock location, flat shipping, demo products) is created
 * once by the migration script `src/migration-scripts/initial-data-seed.ts`, which `db:migrate` runs. This script:
 *
 *   1. makes sure the admin user ADMIN_EMAIL exists, with ADMIN_PASSWORD (or a random password when unset — then
 *      reset it with `npx medusa user -e <email> -p <password>`);
 *   2. sets the store's name to STORE_NAME (when set);
 *   3. makes sure a publishable API key bound to the default sales channel exists,
 *
 * and prints one line the storefront setup can read:
 *
 *   CLICKSHOP_SEED {"publishable_key":"pk_…","admin_user_id":"user_…"}
 *
 * With SEED_OUTPUT_FILE set, the same JSON is also written to that file (docker-compose uses it to hand the
 * publishable key to the storefront).
 */
import { randomBytes } from 'crypto'
import { writeFileSync } from 'fs'
import type { ExecArgs } from '@medusajs/framework/types'
import { MedusaModule } from '@medusajs/framework/modules-sdk'
import { ContainerRegistrationKeys, Modules, RBAC_SUPER_ADMIN_ROLE_ID } from '@medusajs/framework/utils'
import {
  createApiKeysWorkflow,
  createUsersWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  updateStoresWorkflow,
} from '@medusajs/medusa/core-flows'

export default async function clickshopSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const email = (process.env.ADMIN_EMAIL || process.env.MEDUSA_ADMIN_EMAIL || '').trim().toLowerCase()
  if (!email || !email.includes('@')) {
    throw new Error('clickshop-seed: set ADMIN_EMAIL')
  }

  // 1. Admin user
  const { data: existingUsers } = await query.graph({ entity: 'user', fields: ['id', 'email'], filters: { email } })
  let adminUserId: string = existingUsers[0]?.id
  if (!adminUserId) {
    // Same steps as Medusa's own `medusa user` command, including the RBAC super-admin role.
    let roles: { role_id: string }[] = []
    if (MedusaModule.isInstalled(Modules.RBAC)) {
      const rbac: any = container.resolve(Modules.RBAC)
      const superAdmin = await rbac.listRbacRoles({ id: RBAC_SUPER_ADMIN_ROLE_ID })
      if (superAdmin.length) roles = [{ role_id: superAdmin[0].id }]
    }
    const { result: users } = await createUsersWorkflow(container).run({
      input: { users: [{ email, ...(roles.length ? { roles } : {}) } as any] },
    })
    adminUserId = users[0].id

    const password = process.env.ADMIN_PASSWORD || randomBytes(24).toString('base64url')
    const auth: any = container.resolve(Modules.AUTH)
    const { authIdentity, error } = await auth.register('emailpass', { body: { email, password } })
    if (error) throw new Error(`clickshop-seed: auth register failed: ${error}`)
    await auth.updateAuthIdentities({ id: authIdentity.id, app_metadata: { user_id: adminUserId } })
    logger.info(`clickshop-seed: created admin user ${email}`)
  }

  // 2. Store name
  const { data: stores } = await query.graph({ entity: 'store', fields: ['id', 'name', 'default_sales_channel_id'] })
  const store = stores[0]
  const wantName = (process.env.STORE_NAME || '').trim()
  if (store && wantName && store.name !== wantName) {
    await updateStoresWorkflow(container).run({ input: { selector: { id: store.id }, update: { name: wantName } } })
  }

  // 3. Publishable key
  const { data: keys } = await query.graph({
    entity: 'api_key',
    fields: ['id', 'token', 'type', 'revoked_at'],
    filters: { type: 'publishable' },
  })
  let key: { id: string; token: string } | undefined = keys.find((k: any) => !k.revoked_at) as any
  if (!key) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: { api_keys: [{ title: 'Storefront', type: 'publishable', created_by: '' }] },
    })
    key = { id: result[0].id, token: result[0].token }
    if (store?.default_sales_channel_id) {
      await linkSalesChannelsToApiKeyWorkflow(container).run({
        input: { id: key.id, add: [store.default_sales_channel_id] },
      })
    }
  }

  const out = JSON.stringify({ publishable_key: key.token, admin_user_id: adminUserId })
  if (process.env.SEED_OUTPUT_FILE) writeFileSync(process.env.SEED_OUTPUT_FILE, out + '\n')
  process.stdout.write(`CLICKSHOP_SEED ${out}\n`)
}
