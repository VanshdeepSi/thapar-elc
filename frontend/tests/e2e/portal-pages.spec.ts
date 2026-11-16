import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('header routes to the local activities and account pages', async ({ page }) => {
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await navigation.getByRole('link', { name: 'Activities', exact: true }).click()
  await expect(page).toHaveURL(/\/activities$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    '26 activities across semesters 1 to 5',
  )
  await expect(navigation.getByRole('link', { name: 'Activities', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(navigation.getByRole('link', { name: 'Register', exact: true })).toHaveCount(0)
  await navigation.getByRole('link', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
  await navigation.getByRole('link', { name: 'About', exact: true }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'An idea becomes understanding',
  )
})

test('activities support search, combined filters and clearing an empty result', async ({
  page,
}) => {
  await page.goto('/activities')
  await expect(page.getByRole('status')).toHaveText('26 activities shown')
  await page.getByLabel('Search activities').fill('robotic')
  await expect(page).toHaveURL(/q=robotic/)
  await expect(
    page.getByRole('heading', { name: 'Robotic arm and Arduino programming', exact: true }),
  ).toBeVisible()
  await page
    .getByRole('group', { name: 'Filter by department' })
    .getByRole('button', { name: 'Computer Science', exact: true })
    .click()
  await page.getByLabel('Filter by semester', { exact: true }).selectOption('2')
  await expect(page.getByRole('status')).toHaveText('1 activity shown')
  await page.reload()
  await expect(page.getByLabel('Search activities')).toHaveValue('robotic')
  await expect(
    page
      .getByRole('group', { name: 'Filter by department' })
      .getByRole('button', { name: 'Computer Science', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status')).toHaveText('1 activity shown')
  await page.getByLabel('Search activities').fill('nothing-matches-this')
  await expect(
    page.getByRole('heading', { name: 'No activities match these filters' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show all 26 activities' }).click()
  await expect(page.getByLabel('Search activities')).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText('26 activities shown')
  await expect(page.locator('.activity-spec-row')).toHaveCount(26)
  await expect(page.locator('.semester-split-section')).toHaveCount(5)
})

test('activity details work on direct entry and retain catalogue filters', async ({ page }) => {
  await page.goto('/activities?q=robotic&semester=2')
  await page.getByRole('link', { name: 'Robotic arm and Arduino programming', exact: true }).click()
  await expect(page).toHaveURL(/\/activities\/robotic-arm-arduino\?q=robotic&semester=2$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Robotic arm and Arduino programming',
  )
  await expect(page.getByRole('heading', { name: 'The challenge' })).toBeVisible()
  await expect(
    page.getByText('Arduino boards and Arduino programming environment', { exact: false }),
  ).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What students learn' })).toHaveCount(1)
  await expect(page).toHaveTitle('Robotic arm and Arduino programming | ELC, TIET')
  await page.getByRole('link', { name: 'All activities', exact: true }).click()
  await expect(page.getByLabel('Search activities')).toHaveValue('robotic')
  await expect(page.getByLabel('Filter by semester', { exact: true })).toHaveValue('2')
  await page.goto('/activities/not-a-real-activity')
  await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
})

// Sign-in is Google-only for @thapar.edu accounts, so the old password forms no longer exist.
// The signed-in behaviour is covered in portal.spec.ts.
test('account pages collect no passwords and store nothing in the browser', async ({ page }) => {
  await page.goto('/register')
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
  await expect(page.getByText('there is no separate password or registration')).toBeVisible()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create account' })).toHaveCount(0)
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
  await page.goto('/sign-in')
  await expect(page).toHaveURL(/\/signin$/)
})

test('new pages fit small screens and pass accessibility checks with the shared page shell', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/activities', '/activities/robotic-arm-arduino', '/register', '/signin']) {
    await page.goto(path)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1000 })
      const accessibility = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      expect(
        accessibility.violations.map((item) => ({
          id: item.id,
          nodes: item.nodes.map((node) => node.target),
        })),
      ).toEqual([])
    }
  }
})
