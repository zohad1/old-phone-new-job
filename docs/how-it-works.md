# How it works

## A blink is an amount

The light on a digital meter blinks a fixed number of times for each unit (kWh), such as 3,200. That number is printed next to it as "imp/kWh". So one blink is 3,600,000 ÷ 3,200 = 1,125 watt-seconds, and the time between two blinks gives the power:

> 2 seconds between blinks: 1,125 ÷ 2 = 562 watts

## From power to appliances

When a kettle starts, the time between blinks drops from one moment to the next. The phone compares the middle of three gaps before with the middle of three gaps after. The difference is the kettle. Later it goes down by the same amount, and that pair is one run.

Runs with the same power belong together. If two appliances need the same power, the time decides: a kettle is on for minutes and an air conditioner for an hour. Reading appliances from one meter is an old idea. [George Hart described it in 1992](https://doi.org/10.1109/5.192069).

## The numbers

`npm run measure` lets 12 homes run for 10 days each. They do not exist. Each has six appliances, and hundreds of small things that go on and off.

| Blinks for a unit | Big runs found | Right name | Share of the bill, usual error | at worst |
| --- | --- | --- | --- | --- |
| 800 | 97.5% | 98.6% | 0.1 points | 2.7 points |
| 1,600 | 98.8% | 98.7% | 0.1 points | 1.0 points |
| 3,200 | 98.9% | 97.2% | 0.1 points | 5.7 points |

"Right name" assumes that the first two runs of each appliance got the right name.

## Power cuts

In a power cut the charger stops, and the meter goes dark. If the charger stops but the meter goes on blinking, somebody has only taken the phone. So the diary has no false cuts.

## What it cannot do

- **It has not been tried on many real meters.** The camera part is tested with a film of a meter in a real browser. If your meter is counted wrong, please open an issue.
- **Inverter air conditioners** change their power slowly. They do not make a clear step, so they can end up in "Everything small".
- **Things below about 200 watts** are only counted together.
- **Two things that need the same power for the same time** look like one.
- **Solar panels:** many meters also blink when power flows out. The phone cannot tell the direction.
- **iPhones** do not tell a website about the charger. Everything works there except the diary of power cuts.
- The screen has to stay on with the page open. Browsers do not let a closed page use the camera.
