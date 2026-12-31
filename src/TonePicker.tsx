import { useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { tones, type Tone } from './letters'

const options = Object.keys(tones) as Tone[]

export function TonePicker({ value, onChange }: { value: Tone; onChange: (tone: Tone) => void }) {
  const [active, setActive] = useState<Tone | null>(null)

  function choose(tone: Tone) {
    onChange(tone)
    setActive(null)
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const index = options.indexOf(active ?? value)
    switch (event.key) {
      case 'ArrowDown':
        setActive(active ? options[Math.min(index + 1, options.length - 1)] : value)
        break
      case 'ArrowUp':
        setActive(active ? options[Math.max(index - 1, 0)] : value)
        break
      case 'Home':
        setActive(options[0])
        break
      case 'End':
        setActive(options[options.length - 1])
        break
      case 'Enter':
      case ' ':
        if (active) choose(active)
        else setActive(value)
        break
      case 'Escape':
        if (!active) return
        setActive(null)
        break
      default:
        return
    }
    event.preventDefault()
  }

  return (
    <div className="choice">
      <button
        type="button"
        role="combobox"
        aria-label="편지지와 인사말 분위기"
        aria-expanded={active !== null}
        aria-controls="tone-options"
        aria-activedescendant={active ? 'tone-' + active : undefined}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setActive(active ? null : value)
        }}
        onKeyDown={navigate}
        onBlur={() => setActive(null)}
      >
        {tones[value]}
        <ChevronDown />
      </button>
      <ul
        id="tone-options"
        role="listbox"
        aria-label="편지지와 인사말 분위기"
        hidden={!active}
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((tone) => (
          <li
            key={tone}
            id={'tone-' + tone}
            role="option"
            aria-selected={tone === value}
            className={active === tone ? 'active' : undefined}
            onMouseMove={() => setActive(tone)}
            onClick={() => choose(tone)}
          >
            {tones[tone]}
            {tone === value && <Check />}
          </li>
        ))}
      </ul>
    </div>
  )
}
