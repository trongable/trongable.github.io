import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TunerMarblesTab } from '../TunerMarblesTab'
import { DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'

describe('TunerMarblesTab', () => {
  it('invokes callbacks for floor lensing, marble wrap, physics controls, and action buttons', () => {
    const onMarblesParamChange = vi.fn()
    const onResetMarblesParams = vi.fn()
    const onRedropMarbles = vi.fn()

    render(
      <TunerMarblesTab
        marblesParams={DEFAULT_MARBLES_PARAMS}
        onMarblesParamChange={onMarblesParamChange}
        onResetMarblesParams={onResetMarblesParams}
        onRedropMarbles={onRedropMarbles}
      />
    )

    const sliderUpdates: Array<[string, string, keyof typeof DEFAULT_MARBLES_PARAMS, number]> = [
      ['Floor Lens Strength', '0.85', 'floorLensStrength', 0.85],
      ['Floor Lens Radius', '3.5', 'floorLensRadius', 3.5],
      ['Floor Gravity Well Strength', '7.5', 'floorGravityWellStrength', 7.5],
      ['Photo Wrap Zoom', '1.25', 'marbleWrapZoom', 1.25],
      ['Fisheye Curve', '0.5', 'marbleFisheye', 0.5],
      ['Glass Swirl', '0.12', 'marbleSwirlIntensity', 0.12],
      ['Ornament Gloss', '1.2', 'marbleGloss', 1.2],
      ['Glitch Chromatic Aberration', '0.04', 'marbleChromaticAberration', 0.04],
      ['Gravity', '11.2', 'marbleGravity', 11.2],
      ['Bounce Elasticity', '0.66', 'marbleRestitution', 0.66],
      ['Front Stop Z', '2.4', 'marblePileStopZ', 2.4],
    ]

    sliderUpdates.forEach(([label, rawVal, key, expected]) => {
      fireEvent.change(screen.getByRole('slider', { name: label }), {
        target: { value: rawVal },
      })
      expect(onMarblesParamChange).toHaveBeenCalledWith(key, expected)
    })

    fireEvent.click(screen.getByRole('button', { name: 'equirect' }))
    expect(onMarblesParamChange).toHaveBeenCalledWith('marbleWrapMode', 'equirect')

    fireEvent.click(screen.getByRole('button', { name: 'full' }))
    expect(onMarblesParamChange).toHaveBeenCalledWith('marbleTextureQuality', 'full')

    fireEvent.click(screen.getByRole('button', { name: '512px' }))
    expect(onMarblesParamChange).toHaveBeenCalledWith('marbleTextureQuality', '512')

    fireEvent.click(screen.getByRole('button', { name: 'concave' }))
    expect(onMarblesParamChange).toHaveBeenCalledWith('floorLensMode', 'concave')

    fireEvent.click(screen.getByRole('button', { name: 'off' }))
    expect(onMarblesParamChange).toHaveBeenCalledWith('floorLensMode', 'off')

    fireEvent.click(screen.getByRole('button', { name: /re-drop randomized marbles/i }))
    expect(onRedropMarbles).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /reset marbles scene/i }))
    expect(onResetMarblesParams).toHaveBeenCalledTimes(1)
  })
})
