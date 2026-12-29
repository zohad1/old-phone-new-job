import { describe, expect, it } from 'vitest';
import { cost, forecast, type Plan, usualDay } from '../src/index.ts';

const DAY = 86_400_000;
const plan: Plan = { start: 0, days: 30, limit: 200, price: 10, priceOver: 30, allUnits: true };

describe('forecast', () => {
  it('warns when the limit will be passed, and says when', () => {
    const view = forecast(plan, 140, [8, 8, 8, 8], 15 * DAY);
    expect(view.atEnd).toBe(260);
    expect(view.passedAt).toBe(22.5 * DAY);
    expect(view.perDayAllowed).toBe(4);
  });

  it('is quiet when there is enough left', () => {
    expect(forecast(plan, 60, [5, 5, 5], 15 * DAY).passedAt).toBeNull();
    expect(forecast({ ...plan, limit: 0 }, 900, [30], 15 * DAY).passedAt).toBeNull();
  });

  it('says "now" when the limit is already behind', () => {
    const view = forecast(plan, 210, [7, 7, 7], 20 * DAY);
    expect(view.passedAt).toBe(20 * DAY);
    expect(view.perDayAllowed).toBe(0);
  });

  it('uses the whole month when there is no full day yet', () => {
    expect(forecast(plan, 50, [], 10 * DAY).perDay).toBe(5);
  });

  it('does not let one odd day decide', () => {
    expect(usualDay([5, 5, 5, 40, 5, 5, 5])).toBe(5);
    expect(usualDay([4, 6])).toBe(5);
  });
});

describe('cost', () => {
  it('makes every unit dearer above the limit, if the tariff does', () => {
    expect(cost(plan, 200)).toBe(2000);
    expect(cost(plan, 201)).toBe(6030);
    expect(cost({ ...plan, allUnits: false }, 210)).toBe(2300);
    expect(cost({ ...plan, limit: 0 }, 500)).toBe(5000);
  });
});
