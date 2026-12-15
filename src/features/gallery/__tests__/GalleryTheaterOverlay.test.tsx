import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { GalleryTheaterOverlay as VideoTheaterOverlay } from '@/features/gallery/theater/GalleryTheaterOverlay'
import { GALLERY_DATA, VIDEOS_DATA } from '@/features/gallery/data/galleryData'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { SoundProvider, SOUND_MUTED_STORAGE_KEY } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { RouterProvider } from '@/routes/Router'
import { isImageDecoded, clearImagePreloadCache } from '@/features/gallery/imagePreload'

describe('VideoTheaterOverlay Component', () => {
  const mockVideo = VIDEOS_DATA[0] // qopBymi9FYY

  beforeEach(() => {
    clearImagePreloadCache()
    window.localStorage.removeItem(SOUND_MUTED_STORAGE_KEY)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('renders null when activeVideo is null', () => {
    const { container } = render(
      <VideoTheaterOverlay
        activeVideo={null}
        onClose={vi.fn()}
        onSelectVideo={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders iframe and video title when activeVideo is provided', () => {
    render(
      <VideoTheaterOverlay
        activeVideo={mockVideo}
        onClose={vi.fn()}
        onSelectVideo={vi.fn()}
      />
    )

    expect(screen.getByTestId('video-theater-overlay')).toBeInTheDocument()
    expect(screen.getByText(mockVideo.title.toLowerCase())).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Return to chamber' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close media player' })).not.toBeInTheDocument()

    // Verifies author name and cerebro references are not present in theater player
    expect(screen.queryByText(/cerebro/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/ARCHIVE ENTRY:/i)).not.toBeInTheDocument()

    const iframe = screen.getByTitle(mockVideo.title)
    expect(iframe).toBeInTheDocument()
    expect(iframe).toHaveAttribute(
      'src',
      `https://www.youtube-nocookie.com/embed/${mockVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&mute=0`
    )
  })

  it('renders photo image and title when activeItem is a photo', () => {
    const photoItem = GALLERY_DATA.find((i) => i.type === 'photo')!

    render(
      <VideoTheaterOverlay
        activeItem={photoItem}
        onClose={vi.fn()}
        onSelectItem={vi.fn()}
      />
    )

    expect(screen.getByTestId('video-theater-overlay')).toBeInTheDocument()
    expect(screen.getByText(photoItem.title.toLowerCase())).toBeInTheDocument()

    const img = screen.getByAltText(photoItem.title)
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', photoItem.imageUrl)
    expect(img).toHaveAttribute('decoding', 'async')
    expect(img).toHaveAttribute('loading', 'eager')

    // Title is centered below the media
    const titleWrapper = screen.getByTestId('theater-title-wrapper')
    expect(titleWrapper).toHaveClass('text-center', 'sm:col-start-2', 'sm:justify-self-center')

    // Photo frame locks aspect-matched bounds with crisp opaque thumbnail placeholder until HQ load finishes
    const photoFrame = screen.getByTestId('theater-photo-frame')
    expect(photoFrame.style.width).toBe(`min(90vw, ${(80 * photoItem.aspectRatio).toFixed(2)}vh)`)
    expect(photoFrame.style.height).toBe(`min(80vh, ${(90 / photoItem.aspectRatio).toFixed(2)}vw)`)
    const placeholder = screen.getByTestId('theater-thumbnail-placeholder')
    expect(placeholder).toHaveClass('opacity-100')
    expect(placeholder.className).not.toContain('blur-')
    expect(img).toHaveClass('opacity-0')

    fireEvent.load(img)
    expect(img).toHaveClass('opacity-100')
  })

  it('pre-decodes adjacent items in the background when an item is active', async () => {
    const photoIdx = GALLERY_DATA.findIndex((i) => i.type === 'photo')
    const activeItem = GALLERY_DATA[photoIdx]
    const prevItem = photoIdx > 0 ? GALLERY_DATA[photoIdx - 1] : GALLERY_DATA[GALLERY_DATA.length - 1]
    const nextItem = photoIdx < GALLERY_DATA.length - 1 ? GALLERY_DATA[photoIdx + 1] : GALLERY_DATA[0]

    render(
      <VideoTheaterOverlay
        activeItem={activeItem}
        items={GALLERY_DATA}
        onClose={vi.fn()}
        onSelectItem={vi.fn()}
      />
    )

    await vi.waitFor(() => {
      if (prevItem.type === 'photo') {
        const prevUrl = prevItem.hqImageUrl || prevItem.imageUrl
        expect(isImageDecoded(prevUrl)).toBe(true)
      }
      if (nextItem.type === 'photo') {
        const nextUrl = nextItem.hqImageUrl || nextItem.imageUrl
        expect(isImageDecoded(nextUrl)).toBe(true)
      }
    })
  })

  it('calls onClose when clicking return button', () => {
    vi.useFakeTimers()
    const handleClose = vi.fn()

    render(
      <VideoTheaterOverlay
        activeVideo={mockVideo}
        onClose={handleClose}
        onSelectVideo={vi.fn()}
      />
    )

    const returnBtn = screen.getByRole('button', { name: 'Return to chamber' })
    fireEvent.click(returnBtn)

    // Advances 180ms smooth dissolve timer before onClose is dispatched
    vi.advanceTimersByTime(200)

    expect(handleClose).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('calls onClose when pressing Escape key', () => {
    vi.useFakeTimers()
    const handleClose = vi.fn()

    render(
      <VideoTheaterOverlay
        activeVideo={mockVideo}
        onClose={handleClose}
        onSelectVideo={vi.fn()}
      />
    )

    fireEvent.keyDown(window, { key: 'Escape' })

    // Advances 180ms smooth dissolve timer before onClose is dispatched
    vi.advanceTimersByTime(200)

    expect(handleClose).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('cycles to previous and next items when clicking prev / next controls', () => {
    const handleSelectVideo = vi.fn()
    const activeItem = mockVideo // qopBymi9FYY at index 2
    const activeIdx = GALLERY_DATA.findIndex((i) => i.id === activeItem.id)
    const prevItem = GALLERY_DATA[activeIdx - 1]
    const nextItem = GALLERY_DATA[activeIdx + 1]

    render(
      <VideoTheaterOverlay
        activeVideo={activeItem}
        onClose={vi.fn()}
        onSelectVideo={handleSelectVideo}
      />
    )

    const prevBtn = screen.getByRole('button', { name: 'Previous video' })
    fireEvent.click(prevBtn)
    expect(handleSelectVideo).toHaveBeenCalledWith(prevItem)

    const nextBtn = screen.getByRole('button', { name: 'Next video' })
    fireEvent.click(nextBtn)
    expect(handleSelectVideo).toHaveBeenCalledWith(nextItem)
  })

  it('cycles to previous and next items using arrow keys', () => {
    const handleSelectVideo = vi.fn()
    const activeItem = mockVideo
    const activeIdx = GALLERY_DATA.findIndex((i) => i.id === activeItem.id)
    const prevItem = GALLERY_DATA[activeIdx - 1]
    const nextItem = GALLERY_DATA[activeIdx + 1]

    render(
      <VideoTheaterOverlay
        activeVideo={activeItem}
        onClose={vi.fn()}
        onSelectVideo={handleSelectVideo}
      />
    )

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(handleSelectVideo).toHaveBeenCalledWith(prevItem)

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(handleSelectVideo).toHaveBeenCalledWith(nextItem)
  })

  it('lifts prev/next above Tuner pill when Tuner is visible', () => {
    window.localStorage.setItem('trongngyn_tuner_visible', 'true')
    render(
      <RouterProvider>
        <TunerProvider>
          <VideoTheaterOverlay
            activeVideo={mockVideo}
            onClose={vi.fn()}
            onSelectVideo={vi.fn()}
          />
        </TunerProvider>
      </RouterProvider>
    )

    const overlay = screen.getByTestId('video-theater-overlay')
    expect(overlay).toHaveClass('bg-[#0a090e]/95')

    const navControls = screen.getByTestId('theater-nav-controls')
    expect(navControls).toHaveClass('sm:-translate-y-12')

    window.localStorage.removeItem('trongngyn_tuner_visible')
  })

  it('supports swiping left and right with live peek and smooth slide transitions without closing overlay', () => {
    vi.useFakeTimers()
    const handleSelectItem = vi.fn()
    const handleClose = vi.fn()
    const photoIdx = GALLERY_DATA.findIndex((i) => i.type === 'photo')
    const activeItem = GALLERY_DATA[photoIdx]
    const prevItem = photoIdx > 0 ? GALLERY_DATA[photoIdx - 1] : GALLERY_DATA[GALLERY_DATA.length - 1]
    const nextItem = photoIdx < GALLERY_DATA.length - 1 ? GALLERY_DATA[photoIdx + 1] : GALLERY_DATA[0]

    try {
      render(
        <VideoTheaterOverlay
          activeItem={activeItem}
          items={GALLERY_DATA}
          onClose={handleClose}
          onSelectItem={handleSelectItem}
        />
      )

      const overlay = screen.getByTestId('video-theater-overlay')

      // Swipe left -> advances to next item with peek + smooth slide transition
      fireEvent.pointerDown(overlay, { pointerId: 1, clientX: 300, clientY: 300, pointerType: 'touch' })
      fireEvent.pointerMove(overlay, { pointerId: 1, clientX: 220, clientY: 302, pointerType: 'touch' })

      expect(screen.getByTestId('theater-peek-stage')).toBeInTheDocument()
      expect(screen.getByTestId('theater-media-stage').style.transform).toContain('translate3d(-80px')

      fireEvent.pointerUp(overlay, { pointerId: 1, clientX: 220, clientY: 302, pointerType: 'touch' })
      fireEvent.click(overlay)

      expect(handleSelectItem).toHaveBeenCalledWith(nextItem)
      const stageAfterLeftSwipe = screen.getByTestId('theater-media-stage')
      expect(stageAfterLeftSwipe).toHaveClass('theater-slide-in')
      expect(stageAfterLeftSwipe.style.getPropertyValue('--theater-from-x')).toBe(
        `${window.innerWidth - 80}px`
      )
      expect(screen.getByTestId('theater-exiting-stage')).toHaveClass('theater-slide-out')
      expect(handleClose).not.toHaveBeenCalled()

      // Finish slide animation timer
      act(() => {
        vi.advanceTimersByTime(320)
      })
      expect(screen.queryByTestId('theater-exiting-stage')).not.toBeInTheDocument()

      // Swipe right -> navigates to previous item from left edge
      fireEvent.pointerDown(overlay, { pointerId: 2, clientX: 100, clientY: 300, pointerType: 'touch' })
      fireEvent.pointerMove(overlay, { pointerId: 2, clientX: 190, clientY: 298, pointerType: 'touch' })
      fireEvent.pointerUp(overlay, { pointerId: 2, clientX: 190, clientY: 298, pointerType: 'touch' })

      expect(handleSelectItem).toHaveBeenCalledWith(prevItem)
      const stageAfterRightSwipe = screen.getByTestId('theater-media-stage')
      expect(stageAfterRightSwipe).toHaveClass('theater-slide-in')
      expect(stageAfterRightSwipe.style.getPropertyValue('--theater-from-x')).toBe(
        `${-window.innerWidth + 90}px`
      )
      act(() => {
        vi.advanceTimersByTime(320)
      })

      // Sub-threshold drag snaps back without changing item
      const callsBeforeSmallDrag = handleSelectItem.mock.calls.length
      fireEvent.pointerDown(overlay, { pointerId: 3, clientX: 200, clientY: 300, pointerType: 'touch' })
      fireEvent.pointerMove(overlay, { pointerId: 3, clientX: 185, clientY: 300, pointerType: 'touch' })
      fireEvent.pointerUp(overlay, { pointerId: 3, clientX: 185, clientY: 300, pointerType: 'touch' })

      expect(handleSelectItem).toHaveBeenCalledTimes(callsBeforeSmallDrag)
      expect(screen.getByTestId('theater-media-stage').style.transform).toContain('translate3d(0')
    } finally {
      vi.useRealTimers()
    }
  })

  it('supports two-finger touchpad horizontal wheel swipes with momentum-tail lock', () => {
    vi.useFakeTimers()
    const handleSelectItem = vi.fn()
    const photoIdx = GALLERY_DATA.findIndex((i) => i.type === 'photo')
    const activeItem = GALLERY_DATA[photoIdx]
    const prevItem = photoIdx > 0 ? GALLERY_DATA[photoIdx - 1] : GALLERY_DATA[GALLERY_DATA.length - 1]
    const nextItem = photoIdx < GALLERY_DATA.length - 1 ? GALLERY_DATA[photoIdx + 1] : GALLERY_DATA[0]

    try {
      render(
        <VideoTheaterOverlay
          activeItem={activeItem}
          items={GALLERY_DATA}
          onClose={vi.fn()}
          onSelectItem={handleSelectItem}
        />
      )

      const overlay = screen.getByTestId('video-theater-overlay')

      // Vertical scroll is ignored
      fireEvent.wheel(overlay, { deltaX: 5, deltaY: 80 })
      expect(handleSelectItem).not.toHaveBeenCalled()

      // Horizontal two-finger swipe right -> next item sliding from right edge
      fireEvent.wheel(overlay, { deltaX: 60, deltaY: 0 })
      expect(handleSelectItem).toHaveBeenCalledTimes(1)
      expect(handleSelectItem).toHaveBeenCalledWith(nextItem)
      expect(screen.getByTestId('theater-media-stage')).toHaveClass('theater-slide-in')
      expect(screen.getByTestId('theater-media-stage').style.getPropertyValue('--theater-from-x')).toBe(
        `${window.innerWidth}px`
      )

      // Trailing touchpad inertia within 180ms is suppressed
      act(() => {
        vi.advanceTimersByTime(60)
      })
      fireEvent.wheel(overlay, { deltaX: 55, deltaY: 0 })
      expect(handleSelectItem).toHaveBeenCalledTimes(1)

      // After idle pause + slide finishes, opposite two-finger swipe -> prev item from left edge
      act(() => {
        vi.advanceTimersByTime(340)
      })
      fireEvent.wheel(overlay, { deltaX: -65, deltaY: 0 })
      expect(handleSelectItem).toHaveBeenCalledTimes(2)
      expect(handleSelectItem).toHaveBeenLastCalledWith(prevItem)
      expect(screen.getByTestId('theater-media-stage').style.getPropertyValue('--theater-from-x')).toBe(
        `${-window.innerWidth}px`
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('pre-mutes YouTube video when sound is muted and sends postMessage on live toggle without reloading iframe', () => {
    window.localStorage.setItem(SOUND_MUTED_STORAGE_KEY, 'true')

    render(
      <SoundProvider>
        <SoundToggle />
        <VideoTheaterOverlay
          activeVideo={mockVideo}
          onClose={vi.fn()}
          onSelectVideo={vi.fn()}
        />
      </SoundProvider>
    )

    const iframe = screen.getByTitle(mockVideo.title) as HTMLIFrameElement
    const expectedSrc = `https://www.youtube-nocookie.com/embed/${mockVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&mute=1`
    expect(iframe).toHaveAttribute('src', expectedSrc)

    const postMessageSpy = vi.fn()
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: { postMessage: postMessageSpy },
    })

    // Unmute via SoundToggle -> sends unMute command without changing src
    fireEvent.click(screen.getByTestId('sound-toggle-button'))
    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: 'command', func: 'unMute', args: [] }),
      'https://www.youtube-nocookie.com'
    )
    expect(iframe).toHaveAttribute('src', expectedSrc)

    // Mute again -> sends mute command
    fireEvent.click(screen.getByTestId('sound-toggle-button'))
    expect(postMessageSpy).toHaveBeenLastCalledWith(
      JSON.stringify({ event: 'command', func: 'mute', args: [] }),
      'https://www.youtube-nocookie.com'
    )
  })

  it('swipes across upper video shield to adjacent items and toggles play/pause on clean tap', () => {
    vi.useFakeTimers()
    const handleSelectVideo = vi.fn()
    const activeIdx = GALLERY_DATA.findIndex((i) => i.id === mockVideo.id)
    const nextItem = GALLERY_DATA[activeIdx + 1]

    try {
      render(
        <VideoTheaterOverlay
          activeVideo={mockVideo}
          items={GALLERY_DATA}
          onClose={vi.fn()}
          onSelectVideo={handleSelectVideo}
        />
      )

      const iframe = screen.getByTitle(mockVideo.title) as HTMLIFrameElement
      const postMessageSpy = vi.fn()
      Object.defineProperty(iframe, 'contentWindow', {
        configurable: true,
        value: { postMessage: postMessageSpy },
      })

      const shield = screen.getByTestId('theater-video-swipe-shield')
      expect(shield).toHaveClass('bottom-[56px]')

      // Clean tap pauses playing video, next tap resumes it
      fireEvent.click(shield)
      expect(postMessageSpy).toHaveBeenCalledWith(
        JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
        'https://www.youtube-nocookie.com'
      )

      fireEvent.click(shield)
      expect(postMessageSpy).toHaveBeenLastCalledWith(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        'https://www.youtube-nocookie.com'
      )

      // Horizontal swipe starting on the video shield advances to next item without toggling playback
      const msgCountBeforeSwipe = postMessageSpy.mock.calls.length
      fireEvent.pointerDown(shield, { pointerId: 4, clientX: 320, clientY: 200, pointerType: 'touch' })
      fireEvent.pointerMove(shield, { pointerId: 4, clientX: 220, clientY: 204, pointerType: 'touch' })
      fireEvent.pointerUp(shield, { pointerId: 4, clientX: 220, clientY: 204, pointerType: 'touch' })
      fireEvent.click(shield)

      expect(handleSelectVideo).toHaveBeenCalledWith(nextItem)
      expect(postMessageSpy).toHaveBeenCalledTimes(msgCountBeforeSwipe)
    } finally {
      vi.useRealTimers()
    }
  })
})
