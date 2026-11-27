import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('project stories connect to credited professors and back to the project', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const project = page.locator('#project-thar-ev')
  const story = project.locator('.project-story-disclosure')
  // The specification is collapsed by default; opening it reveals the credited professors.
  await expect(story).not.toHaveAttribute('open')
  await story.locator('summary').click()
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
