import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Music2, Volume1, VolumeX } from 'lucide-react'

const preference = 'newyear:2027:music'

function mutedByChoice() {
  try {
    return localStorage.getItem(preference) === 'off'
  } catch {
    return false
  }
}

const Music = createContext<{
  playing: boolean
  muted: boolean
  toggle: () => void
  start: () => void
} | null>(null)

// Call on the writing/opening gesture while mobile user activation is live.
export function useStartMusic() {
  return useContext(Music)!.start
}

// Keep a single player through writing, delivery and the modal dialogs.
// The file itself is mastered quietly, including on phones with hardware volume.
export function BackgroundMusic({ children }: { children: ReactNode }) {
  const player = useRef<HTMLAudioElement>(null)
  const [muted, setMuted] = useState(mutedByChoice)
  const [playing, setPlaying] = useState(false)

  function play() {
    const audio = player.current
    if (!audio || !audio.paused || document.hidden) return
    // A browser can still require a direct tap on the music control.
    void audio.play().catch(() => setPlaying(false))
  }

  useEffect(() => {
    const audio = player.current!
    if (muted) return
    let resume = false
    function visibility() {
      if (document.hidden) {
        resume = !audio.paused
        audio.pause()
      } else if (resume) {
        resume = false
        play()
      }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      audio.pause()
    }
  }, [muted])

  function start() {
    if (!muted && !playing) play()
  }

  function toggle() {
    const audio = player.current!
    const turnOff = !audio.paused
    if (turnOff) audio.pause()
    else play()
    setMuted(turnOff)
    try {
      localStorage.setItem(preference, turnOff ? 'off' : 'on')
    } catch {
      // The control still works for this visit when storage is disabled.
    }
  }

  return (
    <Music.Provider value={{ playing, muted, toggle, start }}>
      <audio
        ref={player}
        src="/audio/new-year.mp3"
        preload="none"
        loop
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      {children}
    </Music.Provider>
  )
}

export function MusicButton() {
  const music = useContext(Music)
  if (!music) return null
  const label = music.playing ? '배경음 끄기' : '배경음 켜기'
  const Icon = music.playing ? Volume1 : music.muted ? VolumeX : Music2
  return (
    <button
      type="button"
      className="small music-toggle"
      aria-label={label}
      title={label}
      onClick={music.toggle}
    >
      <Icon aria-hidden="true" />
    </button>
  )
}
