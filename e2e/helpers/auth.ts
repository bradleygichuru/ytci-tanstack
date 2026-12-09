import { expect, type Page } from '@playwright/test'

export async function loginAs(page: Page, email: string) {
  await page.goto('/login', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => Object.keys(document).some(k => k.startsWith('__reactContainer')), null, { timeout: 10000 })
  await page.waitForTimeout(1000)
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', 'password')
  await page.click('button:has-text("Sign In")')
  await page.waitForURL('**/analytics', { timeout: 30000 })
  await page.waitForTimeout(1500)
}

// Default to the seeded super_admin test user (scripts/seed-test-users.ts).
// admin@example.com is the operator-bootstrapped super-admin whose password the
// suite does not know, so it 401s; superadmin@example.com / password is seeded.
const ADMIN_EMAIL = process.env.ADMIN_TEST_EMAIL ?? 'superadmin@example.com'

export async function loginAsAdmin(page: Page) {
  await loginAs(page, ADMIN_EMAIL)
}

export async function waitForData(page: Page) {
  await expect(page.locator('[data-slot="skeleton"]')).not.toBeVisible({ timeout: 15000 })
}
