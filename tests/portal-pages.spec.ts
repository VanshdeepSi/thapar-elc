import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('header routes to the local activities and account pages', async ({ page }) => {
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await navigation.getByRole('link', { name: 'Activities', exact: true }).click()
  await expect(page).toHaveURL(/\/activities$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore ELC activities')
  await expect(navigation.getByRole('link', { name: 'Activities', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await navigation.getByRole('link', { name: 'Register', exact: true }).click()
  await expect(page).toHaveURL(/\/register$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Create your account')
  await navigation.getByRole('link', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in')
  await navigation.getByRole('link', { name: 'About ELC', exact: true }).click()
  await expect(page).toHaveURL(/\/#about$/)
  await expect(page.getByRole('heading', { name: 'About the centre' })).toBeInViewport()
})

test('activities support search, combined filters and clearing an empty result', async ({
  page,
}) => {
  await page.goto('/activities')
  await expect(page.getByRole('status')).toHaveText('26 activities to explore')
  await page.getByLabel('Search activities').fill('robotic')
  await expect(page).toHaveURL(/q=robotic/)
  await expect(
    page.getByRole('heading', { name: 'Robotic arm and Arduino programming', exact: true }),
  ).toBeVisible()
  await page.getByLabel('Department', { exact: true }).selectOption('Computer Science')
  await page.getByLabel('Semester', { exact: true }).selectOption('2')
  await expect(page.getByRole('status')).toHaveText('1 activity found')
  await page.reload()
  await expect(page.getByLabel('Search activities')).toHaveValue('robotic')
  await expect(page.getByLabel('Department', { exact: true })).toHaveValue('Computer Science')
  await expect(page.getByRole('status')).toHaveText('1 activity found')
  await page.getByLabel('Search activities').fill('nothing-matches-this')
  await expect(
    page.getByRole('heading', { name: 'No activities match these filters' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show all activities' }).click()
  await expect(page.getByLabel('Search activities')).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText('26 activities to explore')
  await expect(page.locator('.activity-entry')).toHaveCount(8)
  await page.getByRole('button', { name: 'Show more activities' }).click()
  await expect(page.locator('.activity-entry')).toHaveCount(16)
})

test('activity details work on direct entry and retain catalogue filters', async ({ page }) => {
  await page.goto('/activities?q=robotic&semester=2')
  await page
    .locator('.activity-entry')
    .filter({ hasText: 'Robotic arm and Arduino programming' })
    .click()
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
  await expect(page.getByLabel('Semester', { exact: true })).toHaveValue('2')
  await page.goto('/activities/not-a-real-activity')
  await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
})

test('registration validates input, exposes passwords on request and creates no fake account', async ({
  page,
}) => {
  const submissions: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST') submissions.push(request.url())
  })
  await page.goto('/register')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByLabel('Full name', { exact: true })).toBeFocused()
  await expect(page.getByText('Enter your full name.')).toBeVisible()
  await page.getByLabel('Full name', { exact: true }).fill('ELC Student')
  await page.getByLabel('Email address', { exact: true }).fill('invalid-email')
  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByLabel('Confirm password', { exact: true }).fill('different')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByText('Enter a valid email address.')).toBeVisible()
  await expect(page.getByText('Your passwords do not match.')).toBeVisible()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Show password', exact: true }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password', exact: true }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password')
  await page.getByLabel('Email address', { exact: true }).fill('student@example.com')
  await page.getByLabel('Password', { exact: true }).fill('Engineering123')
  await page.getByLabel('Confirm password', { exact: true }).fill('Engineering123')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Registration opens soon')
  await expect(page).toHaveURL(/\/register$/)
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  expect(submissions).toEqual([])
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
  await page.getByRole('link', { name: 'Explore activities in the meantime' }).click()
  await expect(page).toHaveURL(/\/activities$/)
})

test('sign in validates required inputs and explains frontend-only account availability', async ({
  page,
}) => {
  await page.goto('/signin')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByLabel('Email address', { exact: true })).toBeFocused()
  await expect(page.getByText('Enter your email address.')).toBeVisible()
  await expect(page.getByText('Enter your password.')).toBeVisible()
  await page.getByLabel('Email address', { exact: true }).fill('student@example.com')
  await page.getByLabel('Password', { exact: true }).fill('Engineering123')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Account sign-in is coming soon')
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  await page.goto('/signin?tab=signup')
  await expect(page).toHaveURL(/\/register$/)
})

test('new pages fit small screens and pass accessibility checks without SVG', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/activities', '/activities/robotic-arm-arduino', '/register', '/signin']) {
    await page.goto(path)
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await expect(page.locator('svg')).toHaveCount(0)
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
