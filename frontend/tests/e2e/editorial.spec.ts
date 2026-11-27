import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('dock places Activities next to Home and retains compact direct access', async ({ page }) => {
  await page.goto('/people')
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  expect((await nav.getByRole('link').allTextContents()).slice(0, 2)).toEqual([
    'Home',
    'Activities',
  ])
  await nav.getByRole('link', { name: 'Activities', exact: true }).click()
  await expect(page).toHaveURL('/activities')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('26 activities')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(nav.getByRole('link', { name: 'Activities', exact: true })).toBeVisible()
})

test('studio explorer supports arrow keys and links to the selected activity', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/infrastructure')
  const tabs = page.getByRole('tablist', { name: 'Explore makerspaces' })
  await tabs.getByRole('tab').first().focus()
  await page.keyboard.press('End')
  await expect(tabs.getByRole('tab').last()).toHaveAttribute('aria-selected', 'true')
  await expect(tabs.getByRole('tab').last()).toBeFocused()
  await expect(page.getByRole('tabpanel')).toContainText('Make sensing become movement.')
  await page.getByRole('tabpanel').getByRole('link').click()
  await expect(page).toHaveURL('/activities/robotic-arm-arduino')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Robotic arm and Arduino programming',
  )
})

test('archive year filters persist and open the right case study', async ({ page }) => {
  await page.goto('/news')
  await page
    .getByRole('group', { name: 'Filter milestones by year' })
    .getByRole('button', { name: '2023 3' })
    .click()
  await expect(page).toHaveURL('/news?year=2023')
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('3 documented milestones in 2023')
  await expect(page.locator('.news-item')).toHaveCount(3)
  await page.getByRole('link', { name: 'THAR-EV reaches a working milestone.' }).click()
  await expect(page).toHaveURL('/projects/thar-ev')
})

test('enquiry topics prefill the subject and the page links to the institute portal', async ({
  page,
}) => {
  await page.goto('/contact')
  await expect(page.getByRole('button', { name: 'General enquiry', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.contact-topic-guidance')).toContainText(
    'Tell us a little about yourself',
  )
  await expect(page.getByLabel('Subject', { exact: false })).toHaveValue('')
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
  const portal = page.locator('.contact-portal-cta')
  await expect(portal).toHaveAttribute('href', 'https://coefs.thapar.edu/contact')
  await expect(portal).toHaveAttribute('target', '_blank')
  await expect(portal).toHaveAttribute('rel', 'noopener noreferrer')
  const mapLink = page.getByRole('link', {
    name: 'Open ELC Building in Google Maps (opens in a new tab)',
  })
  await expect(mapLink).toHaveAttribute('href', 'https://maps.google.com/?cid=1249579167908243363')
  await expect(page.getByRole('link', { name: /Get directions/ })).toHaveAttribute(
    'href',
    /maps\/dir\/.+destination=ELC\+Building/,
  )
  await expect(page.locator('iframe[title*="ELC Building"]')).toHaveAttribute(
    'src',
    /maps\/embed\?pb=.*ELC%20Building/,
  )
})

test('discipline shortcuts combine with search and survive reload', async ({ page }) => {
  await page.goto('/people')
  await page
    .getByRole('group', { name: 'Browse faculty disciplines' })
    .getByRole('button', { name: /^Mechanical Engineering/ })
    .click()
  await page.getByRole('searchbox', { name: 'Search faculty' }).fill('Bikramjit')
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('1 faculty member')
  await expect(page.getByRole('combobox', { name: 'Department' })).toHaveValue(
    'Mechanical Engineering',
  )
  await page.getByRole('link', { name: 'View profile: Dr. Bikramjit Sharma' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dr. Bikramjit Sharma')
})

test('route metadata resets after Activities and invalid routes are not indexable', async ({
  page,
}) => {
  await page.goto('/activities')
  await expect(page).toHaveTitle('Activities | ELC, TIET')
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'People', exact: true })
    .click()
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /Meet ELC leadership/,
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'People | ELC, TIET',
  )
  await page.goto('/projects/not-a-project')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t available')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow')
})

test('drawer traps focus, restores the opener and retains filters without reopening on return', async ({
  page,
}) => {
  await page.goto('/activities?q=robot&semester=2&department=Computer+Science')
  const opener = page.getByRole('button', { name: 'Preview Robotic arm and Arduino programming' })
  await opener.click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()
  await drawer.getByRole('link', { name: 'Open full activity blueprint →' }).focus()
  await page.keyboard.press('Tab')
  await expect(drawer.getByRole('button', { name: 'Previous activity' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await opener.click()
  await drawer.getByRole('link', { name: 'Open full activity blueprint →' }).click()
  await expect(page).toHaveURL(/\/activities\/robotic-arm-arduino\?/)
  expect(new URL(page.url()).searchParams.has('view')).toBe(false)
  await page.getByRole('link', { name: 'All activities', exact: true }).click()
  await expect(drawer).toHaveCount(0)
  await expect(page.getByLabel('Filter by semester')).toHaveValue('2')
  await expect(page.getByLabel('Search activities')).toHaveValue('robot')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

for (const route of [
  '/activities',
  '/activities/robotic-arm-arduino',
  '/signin',
  '/register',
  '/missing-page',
]) {
  test(`responsive and accessible supplemental route: ${route}`, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const width of [1440, 390, 280]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      if (width !== 280) {
        await page.screenshot({ path: testInfo.outputPath(`page-${width}.png`), fullPage: true })
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
        expect(
          result.violations.map((item) => ({
            id: item.id,
            targets: item.nodes.map((node) => node.target),
          })),
        ).toEqual([])
      }
    }
  })
}

test('a failed lazy page offers recovery while the dock remains usable', async ({ page }) => {
  await page.route('**/src/pages/news/NewsPage.tsx*', (route) => route.abort())
  await page.goto('/news')
  await expect(page.getByRole('heading', { name: 'Let’s get you back on track.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reload this page' })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'People', exact: true })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Good questions. Experienced guides.',
  )
})
