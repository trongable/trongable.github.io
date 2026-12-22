import React, { useEffect, useRef } from 'react'
import Volume2 from '~icons/lucide/volume-2'
import VolumeX from '~icons/lucide/volume-x'
import { useSound } from '@/context/SoundContext'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'

/**
 * Global top-right mute/unmute toggle rendered across every route.
 * Plays feedback only when sound is toggled on.
 */
export const SoundToggle: React.FC = () => {
  const { isMuted, toggleMute, isToggleHidden } = useSound()
  const { play } = useWrappedButtonSounds('hi75-medium')
  const pendingUnmuteSoundRef = useRef(false)

  useEffect(() => {
    if (!isMuted && pendingUnmuteSoundRef.current) {
      pendingUnmuteSoundRef.current = false
      play()
    }
  }, [isMuted, play])

  const handleClick = () => {
    pendingUnmuteSoundRef.current = isMuted
    toggleMute()
  }

  if (isToggleHidden) return null

  return (
    <button
      type="button"
      data-testid="sound-toggle-button"
      onClick={handleClick}
      aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
      aria-pressed={isMuted}
      className="fixed top-6 right-6 z-[55] flex items-center gap-1.5 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer select-none"
    >
      {isMuted ? (
        <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span>{isMuted ? 'muted' : 'sound'}</span>
    </button>
  )
}
