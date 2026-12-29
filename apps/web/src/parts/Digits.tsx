import styles from './Digits.module.css';

/** Which of the seven bars are dark for each letter that a meter can show. */
const BARS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abfgcd',
  '-': 'g',
  ' ': '',
};

const SHAPES: Record<string, string> = {
  a: 'M5 2h22l-4 5H9z',
  b: 'M28 3v21l-3 2-3-3V8z',
  c: 'M28 53V31l-3-2-3 3v15z',
  d: 'M5 54h22l-4-5H9z',
  e: 'M4 53V31l3-2 3 3v15z',
  f: 'M4 3v21l3 2 3-3V8z',
  g: 'M8 28l3-3h10l3 3-3 3H11z',
};

/** Numbers as the display of a meter shows them. Give the same words to a screen reader yourself. */
export function Digits({ value, places }: { value: string; places: number }) {
  const letters = value.padStart(places, ' ').split('');
  return (
    <svg
      className={styles.digits}
      viewBox={`0 0 ${letters.length * 34 + 6} 56`}
      aria-hidden="true"
      focusable="false"
    >
      <g transform="skewX(-5) translate(5 0)">
        {letters.map((letter, place) => (
          // The place never changes, only the number in it.
          <g key={place} transform={`translate(${place * 34} 0)`}>
            {Object.entries(SHAPES).map(([bar, shape]) => (
              <path key={bar} d={shape} data-on={BARS[letter]?.includes(bar) || undefined} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
