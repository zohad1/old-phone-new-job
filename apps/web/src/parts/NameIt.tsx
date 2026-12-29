import { type FormEvent, useId, useState } from 'react';
import styles from './NameIt.module.css';

interface Props {
  ideas: readonly string[];
  onName: (name: string) => void;
}

/** Asks what something is. Likely answers are one tap away, and any other word can be typed. */
export function NameIt({ ideas, onName }: Props) {
  const [text, setText] = useState('');
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) onName(text);
  };
  return (
    <form className={styles.form} onSubmit={submit}>
      {ideas.length > 0 && (
        <div className={styles.ideas}>
          {ideas.slice(0, 4).map((idea) => (
            <button key={idea} type="button" onClick={() => onName(idea)}>
              {idea}
            </button>
          ))}
        </div>
      )}
      <label htmlFor={id}>Something else</label>
      <div className={styles.own}>
        <input
          id={id}
          value={text}
          maxLength={30}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button" disabled={!text.trim()}>
          Save name
        </button>
      </div>
    </form>
  );
}
