# Old Phone, New Job

**Put an old phone in front of your electricity meter.** It counts the blinking light, and tells you which appliance is eating the bill.

[![CI](https://github.com/zohad1/old-phone-new-job/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/old-phone-new-job/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-1c211a)](LICENSE)

**Try it: [old-phone-new-job.vercel.app](https://old-phone-new-job.vercel.app)**

![Switches of a pretend home are pressed. Next to it, the phone notices a kettle and asks what the other thing is](docs/images/demo.webp)

## Why

The bill is one number at the end of the month. By then it is too late, and it does not say what it was. Special plugs and clamps can measure it, but they cost money, and clamps have to go around the main wire.

Nearly every digital meter already has a small light that blinks faster when you use more. And in many drawers there is a phone that nobody uses.

## What it tells you

- **What eats the bill.** A kettle, a water pump and an air conditioner each make their own jump. You name each one once.
- **When you will pass a limit**, such as 200 units in a month, days before it happens.
- **"Water pump has been on for 45 min. Did somebody forget it?"** The old phone beeps. If you want, it also sends a message to your own phone.
- **When the power was gone.** A diary with dates and times, ready to copy into a complaint.

| A home after 17 days | Setting it up |
| --- | --- |
| ![The month as a measuring tape that passes 200 units, and a list of appliances](docs/images/home.webp) | <img src="docs/images/phone.webp" alt="The phone has found the light in the camera picture and counted its blinks" width="220"> |

## What you need

- A digital meter with a light, and a number such as "3200 imp/kWh" next to it
- An old phone with a camera. Chrome on Android can do everything. On iPhones the diary of power cuts is missing
- A charger near the meter

There is no account and no cost. Pictures never leave the phone.

## Does it count right?

In 12 simulated homes over 10 days each, at 3,200 blinks for a unit:

| | |
| --- | --- |
| Big appliances that were found | 98.9% of 3,190 runs |
| Right name, after two examples of each | 97.2% |
| Error in an appliance's share of the bill | 0.1 points usually, 5.7 at worst |

`npm run measure` repeats this. These homes were made up, and the camera was tested with a film of a meter. It still needs more real meters. If yours is counted wrong, please [open an issue](https://github.com/zohad1/old-phone-new-job/issues). [What it cannot do](docs/how-it-works.md#what-it-cannot-do) is written down too.

## How it works

- [From a blink to an appliance](docs/how-it-works.md)
- [Architecture](docs/architecture.md)
- [Why the dark level is learnt](docs/adr/0001-learn-the-dark-level.md), and [why there is no server](docs/adr/0002-no-server.md)
- [Design notes and references](docs/design.md)

Built with TypeScript and React.

## Run it

You need Node 22.18 or newer.

```bash
git clone https://github.com/zohad1/old-phone-new-job.git
cd old-phone-new-job
npm install
npm run dev        # http://localhost:5173
```

Phones only allow the camera on https pages, so use the pretend meter on your computer, or put the site online first.

| Command | What it does |
| --- | --- |
| `npm test` | Tests the engine |
| `npm run measure` | Lets 12 homes run, and prints what was found |
| `npm run build && npm run test:e2e` | Tests the app in Chrome, with a film of a meter as the camera |

## Deploy

One project on Vercel in the free plan, with `vercel.json` as it is. It has only files: no server, no keys, no database. Phones only open the camera on a page with `https`, which Vercel gives to every project.

## Licence

[MIT](LICENSE)
