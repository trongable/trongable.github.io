import { test, expect } from '@playwright/test'

test.describe('About Page (/about)', () => {
  test('renders gravitational 3D bio text, radial lensing, and links with zero console errors', async ({ page }) => {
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
    await page.mouse.move(liveBox!.x + liveBox!.width * 0.5, liveBox!.y + liveBox!.height * 0.45)
    await page.mouse.move(liveBox!.x + liveBox!.width * 0.62, liveBox!.y + liveBox!.height * 0.52)

    // Verify mobile landscape orientation renders cleanly with zero errors
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(canvas).toBeVisible()

    expect(errors).toEqual([])
  })
})
