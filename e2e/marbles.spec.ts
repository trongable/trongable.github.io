import { test, expect } from '@playwright/test'

test.describe('Marbles Page (/marbles)', () => {
  test('renders 3D marbles scene without bio text/icons and launches skatepark with zero console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/marbles?paused=true')

    await expect(page).toHaveTitle('trong nguyen')
    await expect(page.getByTestId('marbles-page')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Return home' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'marbles' })).toBeAttached()
    await expect(page.getByTestId('marbles-scene-container')).toBeVisible()
    await expect(page.getByRole('article', { name: 'Bio' })).not.toBeAttached()

    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()
    await expect(async () => {
      const box = await canvas.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThan(200)
      expect(box!.height).toBeGreaterThan(200)
    }).toPass({ timeout: 5000 })

    // Exercise pointer movement & skatepark wheel zoom (unpaused: pinch-in/scroll-down enters, pinch-out/scroll-up returns)
    await page.goto('/#/marbles')
    await expect(canvas).toBeVisible()
    const liveBox = await canvas.boundingBox()
    expect(liveBox).not.toBeNull()
    await page.mouse.move(liveBox!.x + liveBox!.width * 0.5, liveBox!.y + liveBox!.height * 0.55)
    await page.mouse.wheel(0, 120)
    await page.waitForTimeout(200)
    await page.mouse.wheel(0, -120)
    await page.waitForTimeout(200)

    expect(errors).toEqual([])
  })

  test('renders home geo with rotating marble vertex, glitches cleanly, and reaches /marbles', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.stack || err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/?expanded=true&tuner=true')
    await expect(page.locator('canvas')).toBeVisible()
    expect(errors).toEqual([])

    // Open Tuner drawer and trigger a glitch burst from the VFX & Glitch tab
    await page.getByRole('button', { name: 'Toggle parameter drawer' }).click()
    await page.getByRole('button', { name: 'VFX & Glitch' }).click()
    await page.getByRole('button', { name: /Trigger Glitch/i }).click()
    await page.waitForTimeout(250)
    expect(errors).toEqual([])

    // Navigate to /marbles via accessible nav
    await page.getByRole('button', { name: 'marbles' }).evaluate((el: HTMLElement) => el.click())
    await expect(page.getByTestId('marbles-page')).toBeVisible()
    await expect(page.locator('canvas')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('retains Retina WebGL canvas resolution when device is on battery', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'getBattery', {
        configurable: true,
        value: async () => ({
          charging: false,
          chargingTime: Infinity,
          dischargingTime: 7200,
          level: 0.65,
          addEventListener: () => {},
          removeEventListener: () => {},
        }),
      })
    })

    await page.goto('/#/marbles?paused=true')
    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()

    await expect(async () => {
      const dprInfo = await page.evaluate(() => {
        const el = document.querySelector('canvas')
        const rect = el?.getBoundingClientRect()
        return {
          windowDpr: window.devicePixelRatio,
          width: el?.width ?? 0,
          cssWidth: rect?.width ?? 0,
        }
      })

      expect(dprInfo.cssWidth).toBeGreaterThan(200)
      if (dprInfo.windowDpr >= 2) {
        expect(dprInfo.width).toBeGreaterThanOrEqual(Math.floor(dprInfo.cssWidth * 1.9))
      } else {
        expect(dprInfo.width).toBe(Math.round(dprInfo.cssWidth * dprInfo.windowDpr))
      }
    }).toPass({ timeout: 5000 })
  })

  test('switches between concave and convex floor lensing with skatepark active and zero console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/marbles?tuner=true')
    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()
    const box = await canvas.boundingBox()
    expect(box).not.toBeNull()

    await page.getByRole('button', { name: 'Toggle parameter drawer' }).click()
    await page.getByRole('button', { name: 'concave', exact: true }).click()
    await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height * 0.6)
    await page.waitForTimeout(200)

    await page.getByLabel('Skatepark Mayhem').check()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'convex', exact: true }).click()
    await page.getByRole('button', { name: 'full', exact: true }).click()
    await page.waitForTimeout(200)
    await page.getByRole('button', { name: '512px', exact: true }).click()
    await page.mouse.move(box!.x + box!.width * 0.45, box!.y + box!.height * 0.55)
    await page.waitForTimeout(200)

    expect(errors).toEqual([])
  })
})
