import { describe, expect, it } from 'vitest';
import { togglePeriodDay } from '../services/cycleDayService.js';

describe('togglePeriodDay', () => {
  it('starts a period and extends it from either adjacent side', () => {
    let periods = togglePeriodDay([], '2025-01-10', '2025-01-20');
    periods = togglePeriodDay(periods, '2025-01-11', '2025-01-20');
    periods = togglePeriodDay(periods, '2025-01-09', '2025-01-20');
    expect(periods.map(({ startDate, endDate }) => [startDate, endDate])).toEqual([['2025-01-09', '2025-01-11']]);
  });

  it('joins both neighboring ranges when the day connects them', () => {
    const periods = togglePeriodDay([
      { id: 'left', startDate: '2025-01-09', endDate: '2025-01-09' },
      { id: 'right', startDate: '2025-01-11', endDate: '2025-01-12' },
    ], '2025-01-10', '2025-01-20');
    expect(periods.map(({ startDate, endDate }) => [startDate, endDate])).toEqual([['2025-01-09', '2025-01-12']]);
  });

  it('shrinks a period at its edges and removes a one-day period', () => {
    const periods = togglePeriodDay([
      { id: 'one', startDate: '2025-01-09', endDate: '2025-01-11' },
      { id: 'two', startDate: '2025-01-14', endDate: '2025-01-14' },
    ], '2025-01-09', '2025-01-20');
    expect(periods.map(({ startDate, endDate }) => [startDate, endDate])).toEqual([
      ['2025-01-10', '2025-01-11'], ['2025-01-14', '2025-01-14'],
    ]);
    expect(togglePeriodDay([{ startDate: '2025-01-14', endDate: '2025-01-14' }], '2025-01-14', '2025-01-20')).toEqual([]);
  });

  it('splits a period when a middle day is unmarked', () => {
    const periods = togglePeriodDay([{ id: 'period', startDate: '2025-01-09', endDate: '2025-01-13' }], '2025-01-11', '2025-01-20');
    expect(periods.map(({ startDate, endDate }) => [startDate, endDate])).toEqual([
      ['2025-01-09', '2025-01-10'], ['2025-01-12', '2025-01-13'],
    ]);
  });
});
