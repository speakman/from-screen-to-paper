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

test('keyboard choices mark the patch, preserve its centre and explain the threshold', async ({ page }) => {
  await page.goto('./step/test-your-screen/?lang=en')
  const slider = page.getByRole('slider')
  const reading = page.locator('[data-demo-controls] output')
  const patch = page.locator('[data-stage] canvas')
  const channel = (x: number, y: number) => patch.evaluate((node: HTMLCanvasElement, point) =>
    node.getContext('2d')!.getImageData(point.x, point.y, 1, 1).data[0], { x, y })
  await expect(reading).not.toBeEmpty()
  expect(await channel(50, 50)).toBe(0)
  expect(await channel(450, 450)).toBe(0)
  await slider.press('End')
  await expect(reading).toContainText('32')
  expect(await channel(350, 350)).toBe(32)
  expect(await channel(307, 307)).toBeGreaterThan(220)
  await slider.press('Home')
  await expect(reading).toContainText('same value')
  expect(await channel(307, 307)).toBe(32)
  for (const n of [4, 8, 12]) {
    await slider.press('ArrowRight')
    await expect(reading).toContainText(n <= 8 ? 'close to' : 'farther from')
    await expect(reading).toContainText(String(n))
  }
  await page.locator('[data-option="light"]').click()
  await expect(slider).toHaveValue('0')
  await expect(reading).not.toBeEmpty()
  expect(await channel(50, 50)).toBe(255)
  await slider.press('End')
  expect(await channel(350, 350)).toBe(223)
  expect(await channel(307, 307)).toBeLessThan(40)
})
