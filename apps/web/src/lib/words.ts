import type { Alert } from '@old-phone/meter';
import { date, duration, units } from './format.ts';

/** Warnings in plain words. They are read on a small screen, so the news comes first. */
export function words(alert: Alert, limit: number): string {
  switch (alert.kind) {
    case 'left-on':
      return `${alert.appliance.name} has been on for ${duration(alert.minutes * 60)}. Did somebody forget it?`;
    case 'will-pass':
      return `At this speed you pass ${limit} units on ${date(alert.at)}. Stay below ${units(alert.allowed)} units a day to avoid it.`;
    case 'nearly':
      return `Only ${units(alert.left)} units left before ${limit}.`;
    case 'passed':
      return `You have passed ${limit} units.`;
  }
}
