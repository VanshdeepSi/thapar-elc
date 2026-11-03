import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const letters = ['E', 'L', 'C']

type SpinObservation = {
  order: string[]
  overlap: boolean
  stationary: boolean
  finished: boolean
  samples: Record<string, number>
}

test('blue blocks spin E, then L, then C around their own axes', async ({ page }) => {
  await page.goto('/')
  const mark = page.getByRole('button', { name: /ELC logo. Spin the blue blocks/ })
  // Observe every rendered frame so short spins cannot fall between test polls.
  await page.evaluate(() => {
    const observation: SpinObservation = {
      order: [],
      overlap: false,
      stationary: true,
      finished: false,
      samples: { E: 0, L: 0, C: 0 },
    }
    ;(window as Window & { spinObservation: SpinObservation }).spinObservation = observation
    const panels = Array.from(document.querySelectorAll('.spin-letter'))
    const stationary = Array.from(document.querySelectorAll('.logo-object, .logo-caption'))
    const initial = stationary.map((el) => getComputedStyle(el).transform)
    function observe() {
      const active = panels
        .filter((el) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform)
          return Math.abs(matrix.m23) + Math.abs(matrix.m33 - 1) > 0.02
        })
        .map((el) => el.getAttribute('data-letter')!)
      if (active.length > 1) observation.overlap = true
      for (const letter of active) {
        observation.samples[letter] += 1
        if (observation.order.at(-1) !== letter) observation.order.push(letter)
      }
      if (stationary.some((el, index) => getComputedStyle(el).transform !== initial[index]))
        observation.stationary = false
      if (observation.order.length >= 3 && active.length === 0) {
        observation.finished = true
        return
      }
      requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
  })
  await mark.hover()
  // Repeated activation while playing must not overlap or restart the sequence.
  await mark.click()
  const observations = () =>
    page.evaluate(() => (window as Window & { spinObservation: SpinObservation }).spinObservation)
  await expect.poll(async () => (await observations()).finished).toBe(true)
  const result = await observations()
  expect(result.order).toEqual(letters)
  expect(result.overlap).toBe(false)
  expect(result.stationary).toBe(true)
  for (const letter of letters) expect(result.samples[letter]).toBeGreaterThan(2)
  await page.waitForTimeout(150)
  await page.mouse.move(4, 100)
  await mark.focus()
  await page.keyboard.press('Enter')
  const rotation = (letter: string) =>
    page
      .locator(`[data-letter="${letter}"]`)
      .evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23))
  await expect.poll(() => rotation('E'), { intervals: [20, 30, 50] }).toBeGreaterThan(0.1)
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
    '/images/elc-logo-caption-hires.png',
    '/images/elc-block-e-hires.png',
    '/images/elc-block-l-hires.png',
    '/images/elc-block-c-hires.png',
  ])
  await expect(page.locator('article .centre-photographs img')).toHaveCount(6)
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
    ['Register', '/register'],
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
