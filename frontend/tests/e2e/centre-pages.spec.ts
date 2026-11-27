import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const pages = [
  ['About', '/about', 'An idea becomes understanding when you build it.'],
  ['People', '/people', 'Good questions. Experienced guides.'],
  ['Infrastructure', '/infrastructure', 'Room to think. Tools to make.'],
  ['Projects', '/projects', 'Engineering you can point to.'],
  ['Publications', '/publications', 'The work, documented.'],
  ['News', '/news', 'Moments of progress.'],
  ['Contact', '/contact', 'Start a conversation.'],
]

for (const [name, path, title] of pages) {
  test(`${name} has a working route, accessible layout and responsive content`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name, exact: true })
      .click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    await expect(page).toHaveTitle(`${name} | ELC, TIET`)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    for (const width of [1440, 390, 280]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.evaluate(async () => {
        await document.fonts.ready
        for (const image of document.images) {
          image.loading = 'eager'
          await image.decode()
        }
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      if (width !== 280) {
        await page.screenshot({
          path: testInfo.outputPath(`${name.toLowerCase()}-${width}.png`),
          fullPage: true,
        })
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
        expect(
          result.violations.map((violation) => ({
            id: violation.id,
            targets: violation.nodes.map((node) => node.target),
          })),
        ).toEqual([])
      }
    }
  })
}

test('mobile menu supports keyboard dismissal, outside press and route changes', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu', exact: false })
  await menu.click()
  const close = page.getByRole('button', { name: 'Close', exact: false })
  await expect(close).toHaveAttribute('aria-expanded', 'true')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(navigation.getByRole('link', { name: 'Infrastructure', exact: true })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('mobile-menu.png') })
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(result.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.mouse.click(8, 500)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await navigation.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(page).toHaveURL('/projects')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('main')).toBeFocused()
  await expect(navigation.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
})

test('people search and profiles connect to the correct project page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/people')
  await page.getByRole('searchbox', { name: 'Search faculty' }).fill('Bikramjit')
  await expect(page.locator('.identity-grid .identity-card')).toHaveCount(1)
  await page.getByRole('link', { name: 'View profile: Dr. Bikramjit Sharma' }).click()
  await expect(page).toHaveURL('/people/bikramjit-sharma?q=Bikramjit')
  await page
    .getByRole('link', { name: 'Explore project: Jee-1 mechanical ventilator', exact: true })
    .click()
  await expect(page).toHaveURL('/projects/jee-1-mechanical-ventilator')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jee-1 mechanical ventilator')
  await expect(page.getByRole('heading', { name: 'Project evidence' })).toBeVisible()
})

test('publication posters open originals and the contact page hides faculty details', async ({
  page,
}) => {
  await page.goto('/publications')
  const poster = page.getByRole('button', { name: 'Read poster: Autonomous self-balancing robot' })
  await poster.click()
  await expect(
    page.getByRole('dialog').getByRole('link', { name: 'Open full-size poster' }),
  ).toHaveAttribute('href', '/images/project-self-balancing-robot.webp')
  await page.keyboard.press('Escape')
  await expect(poster).toBeFocused()
  await page.goto('/contact')
  await expect(page.getByText('rkduvedi@thapar.edu')).toHaveCount(0)
  await expect(page.getByText('sharad.saxena@thapar.edu')).toHaveCount(0)
  await expect(page.getByText(/Faculty profile/)).toHaveCount(0)
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
})

test('the enquiry form validates, retries, recovers from failure and keeps a session draft', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.getByLabel('Full name', { exact: true })).toBeFocused()
  await expect(page.getByText('Enter your full name.')).toBeVisible()
  await expect(page.getByText('Enter a valid email address.')).toHaveCount(0)

  await page.getByLabel('Full name', { exact: true }).fill('Aarav Jain')
  await page.getByLabel('Email address', { exact: true }).fill('not-an-email')
  await page.getByLabel('Full name', { exact: true }).blur()
  await page.getByLabel('Email address', { exact: true }).blur()
  await expect(page.getByText('Enter a valid email address.')).toBeVisible()
  await page.getByLabel('Email address', { exact: true }).fill('aarav@thapar.edu')
  await expect(page.getByText('Enter a valid email address.')).toHaveCount(0)
  await page
    .getByLabel('Message', { exact: true })
    .fill('We would like to collaborate on a robotics project.')
  await expect(page.locator('.contact-alert')).toHaveCount(0)

  let attempts = 0
  await page.route('**/api/contact', (route) => {
    attempts += 1
    if (attempts === 1) route.fulfill({ status: 500, body: JSON.stringify({ success: false }) })
    else
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { messageId: 'msg_test' } }),
      })
  })

  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.locator('.contact-alert')).toBeVisible()
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('Aarav Jain')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('heading', { name: 'Enquiry submitted.' })).toBeVisible()
  await expect(page.locator('.contact-alert')).toHaveCount(0)

  await page.getByRole('button', { name: 'Send another enquiry' }).click()
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('')
  await page.getByLabel('Full name', { exact: true }).fill('Draft Keeper')
  await page.getByLabel('Message', { exact: true }).fill('Draft message text')
  await page.reload()
  await expect(page.getByLabel('Full name', { exact: true })).toHaveValue('Draft Keeper')
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Draft message text')
})

test('the contact page never scrolls sideways and keeps the footer below the content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1280, 600],
    [768, 1024],
    [390, 844],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(() =>
        page.evaluate(() => ({
          width: document.documentElement.scrollWidth <= window.innerWidth,
          stacked:
            document.querySelector('.site-footer').getBoundingClientRect().top >=
            document.querySelector('.contact-page').getBoundingClientRect().bottom - 1,
        })),
      )
      .toEqual({ width: true, stacked: true })
  }
})
