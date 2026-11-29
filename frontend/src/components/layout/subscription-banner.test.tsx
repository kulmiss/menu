import { tenantFixture } from '@/test-utils/fixtures'
import { renderWithQuery } from '@/test-utils/render'
import { describe, expect, it } from 'vitest'
import { type Tenant } from '@/features/auth/api'
import { SubscriptionBanner } from './subscription-banner'

const tenant = (subscription: Partial<Tenant['subscription']>): Tenant =>
  tenantFixture({
    subscription: {
      state: 'active',
      allows_writes: true,
      shows_banner: false,
      stage_ends_at: null,
      ...subscription,
    },
  })

describe('SubscriptionBanner', () => {
  it('stays away while the subscription is fine', async () => {
    const screen = await renderWithQuery(
      <SubscriptionBanner tenant={tenant({ state: 'active' })} />
    )
    expect(screen.getByRole('status').query()).toBeNull()
  })

  it('warns on every page when the restaurant is suspended, even though the server sends no banner flag', async () => {
    const screen = await renderWithQuery(
      <SubscriptionBanner
        tenant={tenant({
          state: 'suspended',
          allows_writes: false,
          shows_banner: false,
        })}
      />
    )
    await expect
      .element(screen.getByRole('status'))
      .toHaveTextContent(/suspended/i)
  })

  it('still shows the server-flagged states (e.g. read-only)', async () => {
    const screen = await renderWithQuery(
      <SubscriptionBanner
        tenant={tenant({
          state: 'read_only',
          allows_writes: false,
          shows_banner: true,
          stage_ends_at: '2026-12-31T00:00:00Z',
        })}
      />
    )
    await expect
      .element(screen.getByRole('status'))
      .toHaveTextContent(/read-only/i)
  })
})
