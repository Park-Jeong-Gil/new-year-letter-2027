import { useLayoutEffect, useRef } from 'react'
import { greetings, longName, messageOf, salutation, type Letter } from './letters'
import { fitLetterNames } from './nameFit'
import ram from './ram.svg'

type Props = { letter: Letter; stored?: boolean; ready?: boolean }

export function ReadCard({ letter, stored = false, ready = true }: Props) {
  const card = useRef<HTMLElement>(null)
  const tone = greetings[letter.id][0]
  const casual = tone === 'casual'
  const longFrom = longName(letter.from)
  const longTo = longName(letter.to)
  useLayoutEffect(() => {
    if (ready && card.current && (longFrom || longTo)) return fitLetterNames(card.current)
  }, [ready, letter.from, letter.to, tone, longFrom, longTo])
  return (
    <article ref={card} data-tone={tone} className={stored ? 'stored-paper letter' : 'sheet letter'}>
      <div className="impression" aria-hidden="true" />
      {casual ? <span className="sr">2027년</span> : <div className="year">2027</div>}
      <h1>새해 복 많이 받으세요</h1>
      {letter.to && (
        <p className="recipient" data-long-name={longTo || undefined}>
          <bdi>{salutation(letter)}</bdi>
        </p>
      )}
      <p className="message" dir="auto" tabIndex={0}>
        {messageOf(letter)}
      </p>
      <p className="signature" data-long-name={longFrom || undefined}>
        <bdi>{letter.from}</bdi>
        <span>{casual ? '' : ' 드림'} <img className="seal" src={ram} alt="붉은 양 낙관" /></span>
      </p>
    </article>
  )
}
