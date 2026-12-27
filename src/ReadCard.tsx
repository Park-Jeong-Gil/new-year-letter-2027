import { greetings, messageOf, salutation, type Letter } from './letters'
import ram from './ram.svg'

export function ReadCard({ letter, stored = false }: { letter: Letter; stored?: boolean }) {
  const casual = greetings[letter.id][0] === 'casual'
  return (
    <article className={stored ? 'stored-paper letter' : 'sheet letter'}>
      <div className="year">2027</div>
      <h1>새해 복 많이 받으세요</h1>
      {letter.to && (
        <p className="recipient">
          <bdi>{salutation(letter)}</bdi>
        </p>
      )}
      <p className="message" dir="auto" tabIndex={0}>
        {messageOf(letter)}
      </p>
      <p className="signature">
        <bdi>{letter.from}</bdi>
        {casual ? '' : ' 드림'} <img className="seal" src={ram} alt="붉은 양 낙관" />
      </p>
    </article>
  )
}
