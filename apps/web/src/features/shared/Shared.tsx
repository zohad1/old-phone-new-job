import { useEffect, useState } from 'react';
import { clock, date, duration, whole } from '../../lib/format.ts';
import { type Report, unpack } from '../../lib/report.ts';
import { Eaters, type Row } from '../../parts/Eaters.tsx';
import { MonthTape } from '../../parts/MonthTape.tsx';
import home from '../home/Home.module.css';

/** What the owner sees on the other phone after scanning the code. */
export function Shared({ packed }: { packed: string }) {
  const [one, setOne] = useState<Report | null | undefined>();
  useEffect(() => {
    void unpack(packed).then(setOne);
  }, [packed]);

  if (one === undefined) return null;
  if (one === null) {
    return (
      <main className="page">
        <h1 className={home.title}>This report is damaged</h1>
        <p>Scan the code on the old phone again.</p>
      </main>
    );
  }
  const money = (units: number) =>
    one.price > 0 ? `${one.currency} ${whole((units * one.price) / Math.max(1, one.atEnd))}` : null;
  const rows: Row[] = one.eaters.map((eater) => ({
    name: eater.name,
    units: eater.units,
    seconds: eater.hours * 3600,
    cost: money(eater.units),
  }));
  if (one.small > 0) {
    rows.push({
      name: 'Everything small',
      units: one.small,
      seconds: null,
      cost: money(one.small),
    });
  }
  return (
    <main className="page">
      <header className={home.top}>
        <a href="#/">Old Phone, New Job</a>
      </header>
      <h1 className={home.hidden}>A report from the old phone</h1>
      <p className={home.demo}>
        From the old phone, {date(one.at)} at {clock(one.at)}. Scan again for newer numbers.
      </p>
      <div className={home.first}>
        <MonthTape
          used={one.used}
          atEnd={one.atEnd}
          limit={one.limit}
          passedAt={one.passedAt}
          end={one.end}
          price={money(one.atEnd)}
        />
      </div>
      <section className={home.part}>
        <h2>What eats the bill</h2>
        <Eaters rows={rows} />
      </section>
      {one.cuts.count > 0 && (
        <section className={home.part}>
          <h2>Power cuts</h2>
          <p>
            {one.cuts.count} since the last bill, {duration(one.cuts.hours * 3600)} in total
          </p>
        </section>
      )}
    </main>
  );
}
