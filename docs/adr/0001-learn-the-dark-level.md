# 1. Learn the dark level all the time

**Status:** accepted, December 2026

## The question

The phone sees one small spot, 30 times a second. When is it a flash? The room is not a laboratory: somebody switches on a lamp, the sun moves, and an old camera has noise.

## How it was measured

`npm run measure` makes films that do not exist, with noise and small errors in time, and counts the flashes.

| | Quiet room | A lamp goes on and off every minute |
| --- | --- | --- |
| Fixed level between dark and bright | right | misses 49.7% |
| **Dark level learnt from the last three seconds** | right | misses 1.2% |

How long the light is on also matters:

| Light is on for | Error at 300 W | at 2,000 W | at 6,000 W |
| --- | --- | --- | --- |
| 20 ms | -6.9% | -11.9% | -10.7% |
| 40 ms | 0.0% | 0.0% | 0.0% |
| 80 ms | 0.0% | 0.0% | 0.0% |

A camera takes a picture every 33 ms. So a shorter flash can fall between two pictures.

## Decision

The dark level is the middle of the last three seconds without flashes. A flash has to rise clearly above the noise, and be over within 0.4 seconds.

## Consequences

- Nothing has to be set by hand, and it works at night and in daylight.
- Meters whose light is on for less than about 33 ms are counted too low. The setup shows the count, so the owner can compare it with the light. Typing in the number from the display corrects the month.
