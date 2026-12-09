import { expect, test, type Page } from '@playwright/test'

const email = process.env.REPOSITORY_ADMIN_EMAIL ?? 'superadmin@example.com'
const password = process.env.REPOSITORY_ADMIN_PASSWORD ?? 'password'

async function login(page: Page) {
  await page.goto('/login', { waitUntil: 'networkidle' })
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.getByRole('button', { name: 'Sign In' }).click()
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 30000 })
  await page.waitForTimeout(1500)
}

test.describe('repository admin', () => {
  test('lists live entries and opens the editor', async ({ page }) => {
    await login(page)
    await page.goto('/repository')

    await expect(page.getByRole('heading', { name: 'Repository', exact: true })).toBeVisible()
    await expect(page.getByText('Maasai Mara National Reserve')).toBeVisible({ timeout: 20000 })

    await page.getByText('Maasai Mara National Reserve').first().click()
    await expect(
      page.getByRole('heading', { name: 'Maasai Mara National Reserve' }),
    ).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('button', { name: /Save draft/i })).toBeVisible()
    await page.getByRole('button', { name: 'Close panel' }).click()
  })

  test('opens the submissions queue and settings', async ({ page }) => {
    await login(page)
    await page.goto('/repository')

    await page.getByRole('link', { name: 'Submissions', exact: true }).click()
    await expect(page.getByText('No submissions are waiting for review.')).toBeVisible({
      timeout: 15000,
    })

    await page.getByRole('link', { name: 'Settings', exact: true }).click()
    await expect(page.getByText('Public submissions open')).toBeVisible({ timeout: 15000 })
  })

  test('creates a statistics entry and renders its dataset-style metadata', async ({ page }) => {
    test.setTimeout(90000)
    await login(page)
    await page.goto('/repository/entries/new')

    // The create panel overlays the still-mounted entries list; scope to it so we
    // drive the form's own controls, not the list filters behind it.
    const panel = page.locator('div.fixed.inset-0.z-50').first()
    const collection = panel.getByRole('combobox', { name: /^Collection/ })
    const category = panel.getByRole('combobox', { name: /^Category/ })
    await expect(collection.locator('option', { hasText: 'Statistics' })).toHaveCount(1)

    // The form is server-rendered; a selection before React hydrates is dropped.
    // Re-select until the Category selector reflects the statistics taxonomy.
    await expect
      .poll(async () => {
        await collection.selectOption('statistics')
        return (await category.locator('option', { hasText: 'Tourism statistics' }).count()) === 1
      }, { timeout: 10000, intervals: [400] })
      .toBe(true)
    await category.selectOption('Tourism statistics')

    // The dataset-style metadata section renders for the statistics kind.
    const dataFormat = panel.getByRole('textbox', { name: /^Data format/ })
    await expect(dataFormat).toBeVisible()
    await expect(panel.getByRole('textbox', { name: /^Period start/ })).toBeVisible()
    await expect(panel.getByRole('textbox', { name: /^Geographic coverage/ })).toBeVisible()
    await expect(panel.getByRole('textbox', { name: /^Source \/ rights holder/ })).toBeVisible()
    // Let the conditionally-rendered metadata inputs hydrate before filling.
    await page.waitForTimeout(500)

    const title = `E2E Statistics ${Date.now()}`
    await panel.getByRole('textbox', { name: /^Title/ }).fill(title)
    await panel.getByRole('textbox', { name: /^Summary/ }).fill('Kenya tourism arrival statistics created by the e2e suite.')
    await dataFormat.fill('CSV')
    await panel.getByRole('textbox', { name: /^Geographic coverage/ }).fill('Kenya')

    await page.getByRole('button', { name: /Save draft/i }).click()

    // Persists: navigates to the new entry's edit route. The regex excludes the
    // /new create route (a bare /repository/entries/<seg> pattern matches it too).
    await page.waitForURL(/\/repository\/entries\/(?!new$)[^/]+$/, { timeout: 20000 })
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 15000 })

    // Dataset-style metadata round-trips (read back into the editor).
    await expect(panel.getByRole('textbox', { name: /^Data format/ })).toHaveValue('CSV', { timeout: 10000 })

    // Cleanup: delete through the UI confirm dialog.
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('button', { name: 'Delete entry', exact: true }).click()
    await expect(page.getByText('Entry deleted')).toBeVisible({ timeout: 10000 })
  })
})
