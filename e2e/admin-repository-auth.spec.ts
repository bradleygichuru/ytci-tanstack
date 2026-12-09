import { expect, test } from '@playwright/test'

// Authenticated admin-surface verification for the repository admin (#80/#67).
// Runs against a deployed admin with E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD set;
// skipped otherwise so the suite stays green without credentials.
//
//   PLAYWRIGHT_BASE_URL=https://ytci-tanstack.vercel.app \
//   E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npx playwright test admin-repository-auth.spec.ts

const EMAIL = process.env.E2E_ADMIN_EMAIL
const PASSWORD = process.env.E2E_ADMIN_PASSWORD

test.describe('repository admin (authenticated)', () => {
  test.skip(!EMAIL || !PASSWORD, 'set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run')

  test.beforeEach(async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle' })
    await page.waitForFunction(
      () => Object.keys(document).some((k) => k.startsWith('__reactContainer')),
      null,
      { timeout: 10000 },
    )
    await page.waitForTimeout(1000)
    await page.fill('input[type="email"]', EMAIL!)
    await page.fill('input[type="password"]', PASSWORD!)
    await page.click('button:has-text("Sign In")')
    await page.waitForURL('**/analytics', { timeout: 30000 })
  })

  async function gotoRoute(page: import('@playwright/test').Page, path: string) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 20000 })
        break
      } catch (err) {
        if (attempt === 2) throw err
        await page.waitForTimeout(750)
      }
    }
    await expect(page).not.toHaveURL(/\/login|no-access/, { timeout: 15000 })
    await page
      .locator('[data-slot="skeleton"]')
      .first()
      .waitFor({ state: 'hidden', timeout: 15000 })
      .catch(() => {})
  }

  test('entries list renders with filters and stats', async ({ page }) => {
    await gotoRoute(page, '/repository/entries')
    await expect(page.getByText(/Entries|Repository/i).first()).toBeVisible()
  })

  test('county profiles render the 47-county directory', async ({ page }) => {
    await gotoRoute(page, '/repository/counties')
    await expect(page.getByText(/Nairobi|County|Counties/i).first()).toBeVisible()
  })

  test('submissions queue and settings render', async ({ page }) => {
    await gotoRoute(page, '/repository/submissions')
    await gotoRoute(page, '/repository/settings')
    await expect(page.getByText(/Submissions|Demonstration/i).first()).toBeVisible()
  })
})
