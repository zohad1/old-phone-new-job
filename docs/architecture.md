# Architecture

```text
camera ─ brightness of one spot ─ flashes ─ watts ─ steps ─ runs ─ appliances ─ the month
         apps/web/src/lib         └──────────── packages/meter ────────────┘   ├─ warnings
charger ───────────────────────────────────── power cuts ─────────────────────┘   └─ QR code
```

There is no server. The site is made of static files, and the diary stays on the old phone.

## Folders

```text
packages/meter/     The engine. Pure functions and small classes, no browser needed
  src/flash.ts      brightness → flashes. Learns the dark level all the time
  src/spot.ts       finds the light in the picture
  src/power.ts      flashes → watts, and the moments when they jump
  src/runs.ts       pairs every "on" with its "off"
  src/appliances.ts gives runs a name
  src/bill.ts       looks ahead to the end of the month
  src/cuts.ts       the diary of power cuts
  src/watcher.ts    all of the above, from picture to news
  src/month.ts      sums up the diary
  src/alerts.ts     decides what is worth a warning, once
  src/simulate.ts   homes and films that do not exist, for tests and the example
  measure.ts        npm run measure
apps/web/
  src/lib/          camera, storage, sound, messages, QR report
  src/store.ts      counts while the app is open, and saves
  src/parts/        display, tape, bars
  src/features/     start, try, setup, home, settings, shared
  tests/e2e/        Playwright, with a film of a meter as the camera
```

## Decisions

- [The dark level is learnt, not set](adr/0001-learn-the-dark-level.md)
- [Everything stays on the phone, and the report travels as a QR code](adr/0002-no-server.md)

**Flashes are saved in pieces of ten minutes.** A month is about 4,300 small rows. Single flashes would be over half a million.

**Names are never saved with a run.** A run only has a start, an end and its watts. Which appliance it was is worked out each time. So one new name also explains everything that happened before it.

**The number on the meter wins.** Whenever the owner types it in, the month continues from there. So a day on which the phone fell over does not spoil the bill.

## Security and privacy

Pictures are read and forgotten, about 30 times a second. A content policy blocks every address except this site and ntfy.sh. That one is only used if the owner switches on warnings for another phone.
