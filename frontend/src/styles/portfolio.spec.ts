import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { leaders, projects } from '../../src/data/content'
const faculty = [...leaders, ...JSON.parse(readFileSync('src/data/faculty.json', 'utf8'))] as {
  id: string
  name: string
}[]

test('faculty links are direct, filters survive reload and profile return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/people')
  await expect(page.locator('.identity-grid .identity-card')).toHaveCount(12)
  await page.getByRole('searchbox', { name: 'Search faculty' }).fill('Bikramjit')
  await page.getByLabel('Department', { exact: true }).selectOption('Mechanical Engineering')
  await page.reload()
  await expect(page.getByRole('searchbox', { name: 'Search faculty' })).toHaveValue('Bikramjit')
  const link = page.getByRole('link', { name: 'View profile: Dr. Bikramjit Sharma' })
  await expect(link).toHaveAttribute(
    'href',
    '/people/bikramjit-sharma?q=Bikramjit&department=Mechanical+Engineering',
  )
  await link.click()
  await expect(page).toHaveTitle('Dr. Bikramjit Sharma | ELC, TIET')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dr. Bikramjit Sharma')
  await page.getByRole('link', { name: '← All people', exact: true }).click()
  await expect(page.getByRole('searchbox', { name: 'Search faculty' })).toHaveValue('Bikramjit')
  await expect(page.locator('#person-bikramjit-sharma')).toBeInViewport()
  await page.getByRole('searchbox', { name: 'Search faculty' }).fill('not-a-faculty-name')
  await expect(page.getByRole('heading', { name: 'No matching faculty.' })).toBeVisible()
  await page.getByRole('button', { name: 'Show everyone' }).click()
  await expect(page.locator('.identity-grid .identity-card')).toHaveCount(12)
})

test('showcase switches, project filters combine and case studies retain browsing context', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/projects')
  const focus = page.getByRole('region', { name: 'Project showcase' })
  await page.getByRole('button', { name: /03 Jee-1 mechanical ventilator/ }).click()
  await expect(focus.getByRole('heading', { level: 2 })).toHaveText('Jee-1 mechanical ventilator')
  await expect(focus.getByRole('link', { name: 'Inside the project' })).toHaveAttribute(
    'href',
    '/projects/jee-1-mechanical-ventilator',
  )
  await page
    .getByRole('group', { name: 'Filter projects' })
    .getByRole('button', { name: /Internships/ })
    .click()
  await expect(page.locator('.work-library .work-card')).toHaveCount(3)
  await page.getByRole('searchbox', { name: 'Search projects' }).fill('robot')
  await expect(page.locator('.work-library .work-card')).toHaveCount(1)
  await page.reload()
  await page.getByRole('link', { name: 'Explore project: Autonomous self-balancing robot' }).click()
  await expect(page).toHaveTitle('Autonomous self-balancing robot | ELC, TIET')
  await page.getByRole('link', { name: '← All projects', exact: true }).click()
  await expect(page.getByRole('searchbox', { name: 'Search projects' })).toHaveValue('robot')
  await expect(page.locator('#project-autonomous-self-balancing-robot')).toBeInViewport()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.work-library .work-card')).toHaveCount(6)
})

for (const route of [
  '/people/r-k-duvedi',
  '/people/atul-kumar-upadhyay',
  '/projects/thar-ev',
  '/projects/autonomous-self-balancing-robot',
]) {
  test(`detail page is responsive, accessible and loads its artwork: ${route}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(route)
    for (const width of [1440, 390, 280]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.evaluate(async () => {
        for (const image of document.images) {
          image.loading = 'eager'
          await image.decode()
        }
        await document.fonts.ready
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      if (width !== 280) {
        await page.screenshot({ path: testInfo.outputPath(`detail-${width}.png`), fullPage: true })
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

test('every profile and project has a reloadable named destination', async ({ page }) => {
  for (const member of faculty) {
    await page.goto(`/people/${member.id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(member.name)
  }
  for (const project of projects) {
    await page.goto(`/projects/${project.id}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.name)
  }
  for (const route of ['/people/missing-person', '/projects/missing-project']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
  }
})

test('original image viewer and copied links have working success and fallback states', async ({
  page,
}) => {
  await page.goto('/projects/thar-ev')
  const original = page.getByRole('button', { name: 'View original photo: THAR-EV' })
  await original.click()
  await expect(
    page.getByRole('dialog').getByRole('link', { name: 'Open full-size photo' }),
  ).toHaveAttribute('href', '/images/project-thar-ev.webp')
  await page.keyboard.press('Escape')
  await expect(original).toBeFocused()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          ;(window as Window & { copiedLink?: string }).copiedLink = value
        },
      },
    })
  })
  await page.getByRole('button', { name: 'Copy page link' }).click()
  await expect(page.getByRole('status')).toHaveText('Page link copied to clipboard.')
  expect(await page.evaluate(() => (window as Window & { copiedLink?: string }).copiedLink)).toBe(
    'http://localhost:5173/projects/thar-ev',
  )
  await page.goto('/people/r-k-duvedi')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('Clipboard unavailable')
        },
      },
    })
  })
  await page.getByRole('button', { name: 'Copy page link' }).click()
  await expect(page.getByRole('textbox', { name: 'Page link', exact: true })).toHaveValue(
    'http://localhost:5173/people/r-k-duvedi',
  )
  await expect(page.getByRole('textbox', { name: 'Page link', exact: true })).toBeFocused()
})

test('card tilt and light respond to the pointer and respect reduced motion', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/people')
  const card = page.locator('.identity-featured').first()
  await card.scrollIntoViewIfNeeded()
  const bounds = await card.boundingBox()
  await page.mouse.move(bounds!.x + bounds!.width * 0.8, bounds!.y + bounds!.height * 0.3)
  const surface = card.locator('.spotlight-surface')
  await expect
    .poll(() => surface.evaluate((node) => getComputedStyle(node).transform))
    .not.toBe('matrix(1, 0, 0, 1, 0, 0)')
  await page.screenshot({ path: testInfo.outputPath('profile-card-hover.png') })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(surface).toHaveCSS('transform', 'none')
  await card.getByRole('link').focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/people/r-k-duvedi')
})
