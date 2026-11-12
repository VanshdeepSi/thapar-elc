import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('project stories connect to credited professors and back to the project', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const project = page.locator('#project-thar-ev')
  const story = project.locator('.project-story-disclosure')
  await expect(story).toHaveAttribute('open', '')
  await expect(
    story.getByText(/first fully functional version completed in March 2023/),
  ).toBeVisible()
  const mentor = story.getByRole('button', { name: /Dr. R. K. Duvedi/ })
  await mentor.click()
  const profile = page.getByRole('dialog')
  await expect(
    profile.getByRole('heading', { name: 'Dr. R. K. Duvedi', exact: true }),
  ).toBeVisible()
  await expect(profile.getByText(/Source: ELC centre brief, People/)).toBeVisible()
  await expect(profile.getByRole('link', { name: 'THAR-EV', exact: true })).toHaveAttribute(
    'href',
    '/#project-thar-ev',
  )
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(profile).not.toBeVisible()
  await expect(mentor).toBeFocused()
  await mentor.click()
  await profile.getByRole('link', { name: 'Outdoor autonomous vehicle', exact: true }).click()
  await expect(profile).not.toBeVisible()
  await expect(page).toHaveURL(/#project-outdoor-autonomous-vehicle$/)
  await expect(page.locator('#project-outdoor-autonomous-vehicle h3')).toBeInViewport()
})

test('faculty directory filters departments and its profiles work on small screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const directory = page.locator('.coordinators-roster-block')
  await expect(directory.locator('.coordinators-compact-grid button')).toHaveCount(12)
  await directory
    .getByRole('group', { name: 'Filter coordinators by department' })
    .getByRole('button', { name: 'Mechanical Engineering', exact: true })
    .click()
  await expect(directory.locator('.coordinators-compact-grid button')).toHaveCount(2)
  const professor = directory.getByRole('button', {
    name: /^View coordinator profile: Dr. Bikramjit Sharma/,
  })
  await professor.click()
  const profile = page.getByRole('dialog')
  await expect(
    profile.getByRole('heading', { name: 'Dr. Bikramjit Sharma', exact: true }),
  ).toBeVisible()
  await expect(profile.getByRole('link', { name: 'Jee-1 mechanical ventilator' })).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(professor).toBeFocused()
  await directory
    .getByRole('group', { name: 'Filter coordinators by department' })
    .getByRole('button', { name: 'All Departments', exact: true })
    .click()
  for (const width of [280, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const directoryAccessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(
    directoryAccessibility.violations.map((item) => ({
      id: item.id,
      nodes: item.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
    })),
  ).toEqual([])
})
