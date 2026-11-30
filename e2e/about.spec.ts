import { test, expect } from '@playwright/test'

test.describe('About Page (/about)', () => {
  test('renders 3D bio scene, marbles, and links with zero console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/about?paused=true')

    await expect(page).toHaveTitle('trong nguyen')
    await expect(page.getByTestId('about-page')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Return home' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'about' })).toBeAttached()
    await expect(page.getByTestId('about-scene-container')).toBeVisible()

    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()
    await expect(async () => {
      const box = await canvas.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThan(200)
      expect(box!.height).toBeGreaterThan(200)
    }).toPass({ timeout: 5000 })

    // Verify accessible bio & social links
    await expect(page.getByRole('link', { name: 'dc-hardcore.com' })).toHaveAttribute(
      'href',
      'https://dc-hardcore.com'
    )
    await expect(page.getByRole('link', { name: 'linkedin' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/trong-nguyen-77b60544/'
    )
    await expect(page.getByRole('link', { name: 'instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/trongable/'
    )
    await expect(page.getByRole('link', { name: 'github' })).toHaveAttribute(
      'href',
      'https://github.com/trongable'
    )

    // Exercise pointer movement across the 3D bio region (unpaused)
    await page.goto('/#/about')
    await expect(canvas).toBeVisible()
    const liveBox = await canvas.boundingBox()
    expect(liveBox).not.toBeNull()
    await page.mouse.move(liveBox!.x + liveBox!.width * 0.5, liveBox!.y + liveBox!.height * 0.35)
    await page.mouse.move(liveBox!.x + liveBox!.width * 0.62, liveBox!.y + liveBox!.height * 0.42)

    // Verify mobile landscape orientation renders cleanly with zero errors
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(canvas).toBeVisible()

    // Zoom in (pinch-out via wheel) launches procedural skatepark mayhem, zoom out restores text
    await page.mouse.move(420, 200)
    await page.mouse.wheel(0, -120)
    await page.waitForTimeout(200)
    await page.mouse.wheel(0, 120)
    await page.waitForTimeout(200)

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

    await page.goto('/#/about?paused=true')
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
})
