import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('homepage uses warm paper, institutional branding and the new engineering hero', async ({
  page,
}) => {
  const svgRequests: string[] = []
  page.on('request', (request) => {
    if (/\.svg(?:[?#]|$)/i.test(request.url())) svgRequests.push(request.url())
  })
  await page.goto('/')
  await expect(page.locator('svg')).toHaveCount(0)
  expect(svgRequests).toEqual([])
  expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundImage)).toBe(
    'none',
  )
  expect(await page.locator('html').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(250, 249, 246)',
  )
  await expect(page.locator('.dock-logo .spin-letter')).toHaveCount(3)
  await expect(page.locator('.hero-eyebrow')).toHaveCount(0)
  await expect(page.locator('.site-header img[src*="thapar"]')).toHaveCount(0)
  await expect(
    page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Register', exact: true }),
  ).toHaveCount(0)
  await expect(page.locator('article .centre-photographs img')).toHaveCount(6)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build it before you graduate.')
  await expect(page.locator('footer')).toContainText('Bhadson Road, Patiala, Punjab')
})

test('navigation leads to the introduction and existing portal destinations', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Discover the centre' }).click()
  await expect(page).toHaveURL(/#about$/)
  await expect(page.getByRole('heading', { name: 'About the centre' })).toBeInViewport()
  const expected = [
    ['Sign in', '/signin'],
    ['Activities', '/activities'],
    ['Explore student teams', 'https://elc-portal.pages.dev/teams'],
    ['View activities', '/activities'],
    ['Verify a credential', 'https://elc-portal.pages.dev/verify'],
  ]
  for (const [name, path] of expected)
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', path)
})

test('mobile and tablet layouts fit the screen with directly accessible navigation', async ({
  page,
}) => {
  await page.goto('/')
  for (const width of [280, 320, 390, 600, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate(() => scrollTo(0, 0))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeInViewport()
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
    const heading = await page.getByRole('heading', { level: 1 }).boundingBox()
    expect(heading).not.toBeNull()
    expect(heading!.x).toBeGreaterThanOrEqual(0)
    expect(heading!.x + heading!.width).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Menu', exact: false }).click()
  await page.getByRole('link', { name: 'About', exact: true }).click()
  await expect(page).toHaveURL(/\/about$/)
})

test('all local images load and desktop and mobile pass automated accessibility checks', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.evaluate(async () => {
      for (const image of Array.from(document.images)) {
        image.loading = 'eager'
        await image.decode()
      }
    })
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
  expect(errors).toEqual([])
})

test('hero fills the viewport and the page uses wide desktop screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 1440, 2560]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/')
    const hero = await page.locator('.hero').boundingBox()
    const article = await page.locator('.reading-page').boundingBox()
    expect(Math.abs(hero!.y + hero!.height - 1000)).toBeLessThan(2)
    expect(article!.width).toBe(width)
    expect(article!.y).toBeGreaterThanOrEqual(999)
  }
})

test('photographs open a keyboard-accessible viewer and restore focus when closed', async ({
  page,
}) => {
  await page.goto('/')
  const photograph = page.getByRole('button', { name: 'View photograph: Working together' })
  await photograph.click()
  const viewer = page.getByRole('dialog')
  await expect(viewer).toBeVisible()
  const backgroundScroll = await page.evaluate(() => scrollY)
  await page.mouse.move(5, 400)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(120)
  expect(await page.evaluate(() => scrollY)).toBe(backgroundScroll)
  await expect(viewer.getByRole('heading', { name: 'Working together' })).toBeVisible()
  await viewer.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(viewer.getByRole('heading', { name: 'Learning with mentors' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'An idea, made real' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'Learning the tools' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'Designing a robotic arm' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'At the workbench' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'Working together' })).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(viewer).not.toBeVisible()
  await expect(photograph).toBeFocused()
  await photograph.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(photograph).toBeFocused()
})

test('project previews open original artwork with source details and restore keyboard focus', async ({
  page,
}) => {
  const fullSizeRequests: string[] = []
  page.on('request', (request) => {
    if (/\/project-[\w-]+(?<!-preview)\.webp$/.test(request.url()))
      fullSizeRequests.push(request.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const projects = page.locator('.project-list')
  await projects.scrollIntoViewIfNeeded()
  await expect(projects.locator('.project-artwork img')).toHaveCount(4)
  await expect(projects.getByRole('heading', { name: 'Cyclone detection model' })).toHaveCount(0)
  await expect(
    projects.getByRole('heading', { name: 'Autonomous self-balancing robot' }),
  ).toHaveCount(0)
  await expect(projects.getByText('Faculty-led research', { exact: true })).toBeVisible()
  expect(fullSizeRequests).toEqual([])

  const photograph = page.getByRole('button', { name: 'View photo: Jee-1 mechanical ventilator' })
  await photograph.focus()
  await page.keyboard.press('Enter')
  const viewer = page.getByRole('dialog')
  await expect(viewer.getByRole('heading', { name: 'Jee-1 mechanical ventilator' })).toBeVisible()
  await expect(viewer.getByText(/Source: ELC centre brief, Jee-1/)).toBeVisible()
  const artwork = viewer.getByRole('img')
  await expect(artwork).toHaveAttribute('src', '/images/project-jee-1.webp')
  await expect
    .poll(() => artwork.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(1142)
  await expect(viewer.getByRole('link', { name: 'Open full-size photo' })).toHaveAttribute(
    'href',
    '/images/project-jee-1.webp',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('ArrowLeft')
  await expect(viewer.getByRole('heading', { name: 'Materials-testing machines' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(viewer.getByRole('heading', { name: 'THAR-EV' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).not.toBeVisible()
  await expect(photograph).toBeFocused()
})

test('learning areas reveal practical information with keyboard activation', async ({ page }) => {
  await page.goto('/')
  const robotics = page.locator('.learning-area').first()
  const summary = robotics.locator('summary')
  await summary.focus()
  await summary.press('Enter')
  await expect(robotics).toHaveAttribute('open', '')
  await expect(robotics.getByText(/students design and assemble an arm/)).toBeVisible()
  await expect(robotics.getByText('Tools and exposure')).toBeVisible()
  await summary.press('Space')
  await expect(robotics).not.toHaveAttribute('open', '')
  await expect(robotics.getByText(/students design and assemble an arm/)).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'THAR-EV', exact: true })).toHaveCount(1)
})
