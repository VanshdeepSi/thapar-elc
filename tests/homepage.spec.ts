import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const letters = ['E', 'L', 'C']

test('blue blocks spin E, then L, then C around their own axes', async ({ page }) => {
  await page.goto('/')
  const mark = page.getByRole('button', { name: /ELC logo. Spin the blue blocks/ })
  const rotation = (letter: string) =>
    page
      .locator(`[data-letter="${letter}"]`)
      .evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23))
  const stationary = page.locator('.logo-object, .logo-caption')
  const initial = await stationary.evaluateAll((elements) =>
    elements.map((el) => getComputedStyle(el).transform),
  )
  await mark.hover()
  // Repeated activation while playing must not overlap or restart the sequence.
  await mark.click()
  for (const letter of letters) {
    await expect.poll(() => rotation(letter)).toBeGreaterThan(0.1)
    for (const other of letters.filter((other) => other !== letter))
      expect(await rotation(other)).toBeLessThan(0.001)
    expect(
      await stationary.evaluateAll((elements) =>
        elements.map((el) => getComputedStyle(el).transform),
      ),
    ).toEqual(initial)
  }
  await expect
    .poll(async () => Math.max(...(await Promise.all(letters.map(rotation)))))
    .toBeLessThan(0.001)
  await page.waitForTimeout(150)
  await page.mouse.move(4, 100)
  await mark.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => rotation('E')).toBeGreaterThan(0.1)
  expect(await rotation('L')).toBeLessThan(0.001)
  expect(await rotation('C')).toBeLessThan(0.001)
})

test('homepage uses white branding, only the official artwork in the hero and no SVG', async ({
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
    'rgb(255, 255, 255)',
  )
  const sources = await page
    .locator('.hero img')
    .evaluateAll((images) => images.map((img) => img.getAttribute('src')))
  expect(sources).toEqual([
    '/images/elc-logo-caption.png',
    '/images/elc-block-e.png',
    '/images/elc-block-l.png',
    '/images/elc-block-c.png',
  ])
  await expect(page.locator('article .centre-photographs img')).toHaveCount(3)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Experiential Learning Centre, TIET, Patiala',
  )
  await expect(page.locator('footer')).toContainText('Bhadson Road, Patiala, Punjab')
})

test('navigation leads to the introduction and existing portal destinations', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Learn about ELC' }).click()
  await expect(page).toHaveURL(/#about$/)
  await expect(page.getByRole('heading', { name: 'About the centre' })).toBeInViewport()
  const expected = [
    ['Sign in', '/signin'],
    ['Register', '/signin?tab=signup'],
    ['Activities', '/activities'],
    ['Explore student teams', '/teams'],
    ['View activities and proofs', '/activities'],
    ['Verify a credential', '/verify'],
  ]
  for (const [name, path] of expected)
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute(
      'href',
      `https://elc-portal.pages.dev${path}`,
    )
})

test('mobile and tablet layouts fit the screen with directly accessible navigation', async ({
  page,
}) => {
  await page.goto('/')
  for (const width of [280, 320, 390, 600, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate(() => scrollTo(0, 0))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByRole('navigation')).toBeInViewport()
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible()
    const logo = await page.locator('.logo-stage').boundingBox()
    expect(logo).not.toBeNull()
    expect(Math.abs(logo!.x + logo!.width / 2 - width / 2)).toBeLessThan(1)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('link', { name: 'About ELC', exact: true }).click()
  await expect(page).toHaveURL(/#about$/)
})

test('reduced motion disables spins and cancels an active sequence', async ({ page }) => {
  const transforms = () =>
    page
      .locator('.spin-letter')
      .evaluateAll((blocks) =>
        blocks.map((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23)),
      )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const mark = page.getByRole('button', { name: /ELC logo. Spin/ })
  await mark.hover()
  await mark.click()
  await page.waitForTimeout(150)
  expect(await transforms()).toEqual([0, 0, 0])
  expect(await page.locator('html').evaluate((el) => getComputedStyle(el).scrollBehavior)).toBe(
    'auto',
  )
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForTimeout(100)
  await mark.click()
  await expect.poll(async () => (await transforms())[0]).toBeGreaterThan(0.1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(transforms).toEqual([0, 0, 0])
  await page.waitForTimeout(1100)
  expect(await transforms()).toEqual([0, 0, 0])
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
