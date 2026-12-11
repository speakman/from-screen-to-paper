import { expect, test } from '@playwright/test'

test('each room switch changes its own consequence and reset restores all three', async ({ page }) => {
  await page.goto('./step/the-room/?lang=sv')
  const controls = page.locator('[data-demo-controls]')
  const results = controls.locator('output')
  const switches = controls.getByRole('switch')
  await expect(switches).toHaveCount(3)
  const initial = await results.allInnerTexts()
  for (let i = 0; i < 3; i++) {
    await switches.nth(i).click()
    const changed = await results.allInnerTexts()
    expect(changed[i]).not.toBe(initial[i])
    expect(changed.filter((_, n) => n !== i)).toEqual(initial.filter((_, n) => n !== i))
    await controls.locator('.reset').click()
    expect(await results.allInnerTexts()).toEqual(initial)
  }
})

test('the profiling stage can be selected with the keyboard', async ({ page }) => {
  await page.goto('./step/calibration/?lang=en')
  const controls = page.locator('[data-demo-controls]')
  const first = controls.getByRole('radio').first()
  await first.focus()
  await first.press('ArrowRight')
  await expect(controls.getByRole('radio').nth(1)).toBeChecked()
  await expect(controls.locator('output')).toContainText('profile')
})

test('choosing the HDR bar updates the keyboard control and the luminance readout', async ({ page }) => {
  await page.goto('./step/phones-and-hdr/?lang=en')
  const canvas = page.locator('demo-host canvas')
  const rect = await canvas.boundingBox()
  expect(rect).toBeTruthy()
  await canvas.click({ position: { x: rect!.width / 2, y: rect!.height * 0.81 } })
  await expect(page.getByRole('radio').last()).toBeChecked()
  await expect(page.locator('[data-demo-controls] output')).toContainText(/1[,\s]?600/)
})
