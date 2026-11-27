import { test, expect } from '@playwright/test'
import { ADMIN, FACULTY, LONG_DESCRIPTION, apiAs, data, signIn, unique } from './portal-helpers'

// Switching the active cycle affects every other portal test, so this file runs in its own
// Playwright project after all the others have finished (see playwright.config.ts).
test('exactly one cycle is active, and closing it stops new openings', async ({ page }) => {
  const admin = await apiAs(ADMIN)
  const faculty = await apiAs(FACULTY)
  const name = `Switch cycle ${unique()}`
  const { id } = await data<{ id: string }>(
    await admin.post('/api/admin/cycles', {
      data: { name, startDate: '2099-06-01', endDate: '2099-07-31' },
    }),
  )
  const active = async () =>
    (
      await data<{ cycles: { id: string; isActive: boolean }[] }>(
        await admin.get('/api/admin/cycles'),
      )
    ).cycles
      .filter((cycle) => cycle.isActive)
      .map((cycle) => cycle.id)

  try {
    expect(await active()).toEqual(['cyc_dev'])
    const title = 'Carry-over proposal ' + unique()
    const proposal = await data<{ id: string }>(
      await faculty.post('/api/faculty/projects', {
        data: { title, department: 'Electronics', description: LONG_DESCRIPTION, seatsTotal: 2 },
      }),
    )
    expect((await faculty.post(`/api/faculty/projects/${proposal.id}/submit`)).ok()).toBe(true)
    expect((await faculty.post(`/api/admin/cycles/${id}/activate`)).status()).toBe(403)
    expect((await admin.post(`/api/admin/cycles/${id}/activate`)).ok()).toBe(true)
    expect(await active()).toEqual([id])

    await signIn(page, ADMIN)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/portal/openings/review')
    const pending = (
      await data<{ awaitingReview: number }>(await admin.get('/api/admin/dashboard'))
    ).awaitingReview
    const badge = page
      .getByRole('navigation', { name: 'Openings pages' })
      .getByRole('link', { name: /Review queue/ })
    const tab = page
      .getByRole('navigation', { name: 'Review status' })
      .getByRole('link', { name: /Awaiting review/ })
    await expect(badge).toContainText(pending + ' awaiting review across all cycles')
    await expect(tab).toContainText(String(pending))
    await expect(page.getByRole('button', { name: /^Preview / }).first()).toBeInViewport()
    await page.getByRole('button', { name: 'Preview ' + title }).click()
    await page.getByRole('button', { name: 'Record decision' }).click()
    const review = page.getByRole('dialog', { name: 'Review opening' })
    await review.getByRole('radio', { name: 'Return for changes' }).check()
    await review.getByLabel('Note to the mentor').fill('Please add a session outline.')
    await review.getByRole('button', { name: 'Record decision' }).click()
    await expect(tab).toContainText(String(pending - 1))
    if (pending === 1) await expect(badge).toHaveAccessibleName('Review queue')
    else await expect(badge).toContainText(pending - 1 + ' awaiting review across all cycles')
    await page.goto('/portal/cycles')
    const close = page.getByRole('button', { name: `Close cycle ${name}` })
    await close.click()
    const decision = page.getByRole('dialog', { name: 'Close cycle' })
    await expect(decision).toContainText(name)
    await decision.getByRole('button', { name: 'Cancel' }).click()
    expect(await active()).toEqual([id])
    await close.click()
    await decision.getByRole('button', { name: 'Confirm closure' }).click()
    await expect(decision).toBeHidden()
    expect(await active()).toEqual([])
    const blocked = await faculty.post('/api/faculty/projects', {
      data: { title: 'Opening without a cycle', seatsTotal: 2 },
    })
    expect(blocked.status()).toBe(409)
    expect((await admin.post('/api/admin/cycles/cyc_missing/activate')).status()).toBe(404)
  } finally {
    // Leave the seeded cycle active for any later run against the same database.
    expect((await admin.post('/api/admin/cycles/cyc_dev/activate')).ok()).toBe(true)
  }
  expect(await active()).toEqual(['cyc_dev'])
})
