import type { Bill } from '@old-phone/meter';
import { useId, useState } from 'react';
import { dateField, fromDateField } from '../../lib/format.ts';
import styles from './BillForm.module.css';

interface Props {
  bill: Bill;
  currency: string;
  onChange: (bill: Bill, currency: string) => void;
}

interface FieldProps {
  label: string;
  hint?: string;
  value: number;
  step?: number;
  onNumber: (value: number) => void;
}

function NumberField({ label, hint, value, step = 1, onNumber }: FieldProps) {
  const id = useId();
  // While somebody types, the field can be empty or end with a dot.
  const [text, setText] = useState(String(value));
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        value={text}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => {
          setText(event.target.value);
          const number = Number(event.target.value);
          if (event.target.value !== '' && number >= 0) onNumber(number);
        }}
      />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

/** What the phone cannot see: the last bill, the limit, and the prices. */
export function BillForm({ bill, currency, onChange }: Props) {
  const id = useId();
  const change = (part: Partial<Bill>) => onChange({ ...bill, ...part }, currency);
  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <label htmlFor={`${id}-start`}>Meter was last read on</label>
        <input
          id={`${id}-start`}
          type="date"
          value={dateField(bill.start)}
          max={dateField(Date.now())}
          onChange={(event) => {
            const start = fromDateField(event.target.value);
            if (Number.isFinite(start)) change({ start });
          }}
        />
        <small>It is on your last bill</small>
      </div>
      <NumberField
        label="Units on the meter then"
        hint="“Present reading” on the bill"
        value={bill.atBill}
        onNumber={(atBill) => change({ atBill })}
      />
      <NumberField
        label="Units on the meter now"
        hint="Read it from the display"
        step={0.1}
        value={bill.reading.value}
        onNumber={(value) => change({ reading: { at: Date.now(), value } })}
      />
      <NumberField
        label="Warn me before"
        hint="Units in a month. 0 if you have no limit"
        value={bill.limit}
        onNumber={(limit) => change({ limit })}
      />
      <NumberField
        label="Price of a unit"
        hint="0 if you do not know"
        step={0.01}
        value={bill.price}
        onNumber={(price) => change({ price })}
      />
      <NumberField
        label="Price above the limit"
        hint="Copy both prices from your own bill"
        step={0.01}
        value={bill.priceOver}
        onNumber={(priceOver) => change({ priceOver })}
      />
      <div className={styles.field}>
        <label htmlFor={`${id}-currency`}>Currency</label>
        <input
          id={`${id}-currency`}
          value={currency}
          maxLength={4}
          onChange={(event) => onChange(bill, event.target.value)}
        />
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={bill.allUnits}
          onChange={(event) => change({ allUnits: event.target.checked })}
        />
        Above the limit, all units of the month cost more
      </label>
    </div>
  );
}
