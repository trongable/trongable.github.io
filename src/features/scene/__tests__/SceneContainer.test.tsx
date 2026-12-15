import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SceneContainer } from '@/features/scene/SceneContainer'
import {
  currentThreeState,
  clearFrameRegistry,
} from '@/testUtils/r3fTestUtils'

describe('SceneContainer Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
    currentThreeState.pointer.x = 0
    currentThreeState.pointer.y = 0
    currentThreeState.camera.position.set(0, 2.55, 5.45)
  })

  describe('Canvas Rendering & Hierarchy', () => {
    it('renders scene container, Canvas, and child content', () => {
      // Given & When: rendering SceneContainer with a child
      render(
        <SceneContainer>
          <div data-testid="child-content">test child</div>
        </SceneContainer>
      )

      // Then: all wrapper components are in the document
      expect(screen.getByTestId('scene-container')).toBeInTheDocument()
      expect(screen.getByTestId('r3f-canvas')).toBeInTheDocument()
      expect(screen.getByTestId('child-content')).toBeInTheDocument()
    })

    it('applies glitch translation CSS class when isGlitching is true', () => {
      // Given & When: rendered with isGlitching = true
      render(
        <SceneContainer isGlitching={true}>
          <div>content</div>
        </SceneContainer>
      )

      // Then: micro-translation styling is applied
      const container = screen.getByTestId('scene-container')
      expect(container.className).toContain('translate-x-[1.5px]')
    })

    it('triggers onBackgroundClick when clicking the scene container background', () => {
      // Given: click spy
      const handleBackgroundClick = vi.fn()
      render(
        <SceneContainer onBackgroundClick={handleBackgroundClick}>
          <div>content</div>
        </SceneContainer>
      )

      // When: clicking container directly
      const container = screen.getByTestId('scene-container')
      container.click()

      // Then: background click callback is invoked
      expect(handleBackgroundClick).toHaveBeenCalledTimes(1)
    })

    it('sets Canvas data-frameloop to "demand" when isPaused is true', () => {
      // Given & When: rendering SceneContainer with isPaused = true
      render(
        <SceneContainer isPaused={true}>
          <div>content</div>
        </SceneContainer>
      )

      // Then: Canvas frameloop mode is "demand" for interactive on-demand slider scrubbing
      const canvas = screen.getByTestId('r3f-canvas')
      expect(canvas.getAttribute('data-frameloop')).toBe('demand')
    })

    it('sets Canvas data-frameloop to "never" when isSleeping is true', () => {
      // Given & When: rendering SceneContainer with isSleeping = true
      render(
        <SceneContainer isSleeping={true}>
          <div>content</div>
        </SceneContainer>
      )

      // Then: Canvas frameloop mode is "never"
      const canvas = screen.getByTestId('r3f-canvas')
      expect(canvas.getAttribute('data-frameloop')).toBe('never')
    })

    it('sets Canvas data-frameloop to "always" when uncapped and not paused', () => {
      // Given & When: rendering SceneContainer with targetFps = null
      render(
        <SceneContainer targetFps={null} isPaused={false} isSleeping={false}>
          <div>content</div>
        </SceneContainer>
      )

      // Then: Canvas frameloop mode is "always"
      const canvas = screen.getByTestId('r3f-canvas')
      expect(canvas.getAttribute('data-frameloop')).toBe('always')
    })

    it('sets Canvas data-frameloop to "demand" when targetFps is set and not paused', () => {
      // Given & When: rendering SceneContainer with targetFps = 60
      render(
        <SceneContainer targetFps={60} isPaused={false} isSleeping={false}>
          <div>content</div>
        </SceneContainer>
      )

      // Then: Canvas frameloop mode is "demand"
      const canvas = screen.getByTestId('r3f-canvas')
      expect(canvas.getAttribute('data-frameloop')).toBe('demand')
    })
  })
})
