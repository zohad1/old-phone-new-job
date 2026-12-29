# Design

## The idea

The site looks like the thing that it reads. The front of a digital electricity meter is grey plastic with black print, a green-grey display, and one red light. Everybody has seen one, and hardly anybody has looked at it.

- The display shows the power now, with the seven bars of a real one.
- The red light on the page blinks together with the meter. So you see at once whether the phone counts right.
- The month is a measuring tape. Black is used, stripes are where it is going, and the red line is the limit.

## Choices

| | |
| --- | --- |
| Colour | Plastic `#dfe2dd`, print `#1c211a`, display `#a9b99a`. Red only means the light, or a warning |
| Type | Barlow and Barlow Condensed. They come from road signs and number plates, close to the print on machines |
| Numbers | Rounded to ten watts, because the phone does not know the last digit |
| Dark screen | Black, with one dim number that moves every minute. An old screen would burn in otherwise |

There are no pie charts. "What eats the bill" is a list with bars, so that the names are easy to read on a small, cracked screen.

## References

- [Awwwards, energy websites](https://www.awwwards.com/sites/on-energy). Most of them sell the feeling of energy. This one had to be read from two metres away, so it went the other way.
- [Energy usage at 10 Downing Street](https://informationisbeautifulawards.com/showcase/4014-energy-usage-at-10-downing-street), for showing a building by hour and day.
- [Watt-hour meters in the collection of The Henry Ford](https://www.thehenryford.org/collections-and-research/digital-collections/artifact/150508/), for the order of a nameplate.

## Accessible itself

Every number of the display is also there as words. All pages are tested with axe on desktop and phone sizes, and work with a keyboard. Animations stop if the device asks for less movement.
