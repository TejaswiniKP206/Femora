import { describe, it, expect } from 'vitest';
import {
  computePhaseModel,
  phaseForDate,
  buildCalendarMonth,
  serializePhaseModel,
  isRecordedMenstruationDate,
  FERTILITY_DISCLAIMER,
  FERTILITY_INSUFFICIENT_MESSAGE,
} from '../services/phaseService.js';
import { withCycleLengths } from '../services/cycleService.js';

// Pure unit tests for the four-phase engine — no database required.
// Dates are fixed so assertions are deterministic.

const mkRows = (defs) =>
  withCycleLengths(
    defs.map(([startDate, endDate], i) => ({
      _id: `c${i}`,
      startDate,
      endDate: endDate ?? null,
    }))
  );

// Four regular 28-day cycles, each 5 days long.
const REGULAR_28 = mkRows([
  ['2025-02-06', '2025-02-10'],
  ['2025-03-06', '2025-03-10'],
  ['2025-04-03', '2025-04-07'],
  ['2025-05-01', '2025-05-05'],
]);

const REGULAR_24 = mkRows([
  ['2025-02-24', '2025-02-28'],
  ['2025-03-20', '2025-03-24'],
  ['2025-04-13', '2025-04-17'],
  ['2025-05-07', '2025-05-11'],
]);

const REGULAR_34 = mkRows([
  ['2025-02-01', '2025-02-05'],
  ['2025-03-07', '2025-03-11'],
  ['2025-04-10', '2025-04-14'],
  ['2025-05-14', '2025-05-18'],
]);

describe('computePhaseModel', () => {
  it('identifies the four phases in a regular 28-day cycle with no gaps or overlaps', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    expect(model.sufficientData).toBe(true);
    expect(model.measuredCycles).toBe(3);
    expect(model.averageCycleLengthDays).toBe(28);
    expect(model.uncertainty).toBe('low');
    expect(model.currentCycle.startDate).toBe('2025-05-01');
    expect(model.currentCycle.cycleDay).toBe(8);

    const [men, fol, ov, lut] = model.phases;
    expect(men).toMatchObject({ key: 'menstruation', startDate: '2025-05-01', endDate: '2025-05-05', durationDays: 5, status: 'recorded' });
    expect(phaseForDate(model, '2025-05-01').isPeriodStart).toBe(true);
    expect(phaseForDate(model, '2025-05-05').isPeriodEnd).toBe(true);
    expect(phaseForDate(model, '2025-05-03').isPeriodStart).toBe(false);
    expect(fol).toMatchObject({ key: 'follicular', startDate: '2025-05-06', endDate: '2025-05-09', durationDays: 4, cycleDayStart: 6, cycleDayEnd: 9, status: 'estimated' });
    expect(ov).toMatchObject({ key: 'ovulation', startDate: '2025-05-10', endDate: '2025-05-15', durationDays: 6, cycleDayStart: 10, cycleDayEnd: 15, status: 'estimated' });
    expect(lut).toMatchObject({ key: 'luteal', startDate: '2025-05-16', endDate: '2025-05-28', durationDays: 13, cycleDayStart: 16, cycleDayEnd: 28, status: 'estimated' });

    // Boundaries line up exactly: no gaps, no overlaps.
    expect(ov.startDate).toBe('2025-05-10');
    expect(new Date(fol.endDate) < new Date(ov.startDate)).toBe(true);
    expect(new Date(ov.endDate) < new Date(lut.startDate)).toBe(true);
    // Luteal ends the day before the next expected period.
    expect(model.nextPeriod.startDate).toBe('2025-05-29');
    expect(lut.endDate).toBe('2025-05-28');
  });

  it('assigns the correct current phase for today', () => {
    expect(computePhaseModel(REGULAR_28, '2025-05-08').currentPhase.phase).toBe('follicular');
    expect(computePhaseModel(REGULAR_28, '2025-05-03').currentPhase.phase).toBe('menstruation');
    expect(computePhaseModel(REGULAR_28, '2025-05-12').currentPhase.phase).toBe('ovulation');
    expect(computePhaseModel(REGULAR_28, '2025-05-20').currentPhase.phase).toBe('luteal');
  });

  it('handles short (24-day) cycles without forcing a 28-day model', () => {
    const model = computePhaseModel(REGULAR_24, '2025-05-13');
    expect(model.averageCycleLengthDays).toBe(24);
    expect(model.nextPeriod.startDate).toBe('2025-05-31');
    // Today falls inside the estimated fertile window.
    expect(model.currentPhase.phase).toBe('ovulation');
    expect(model.currentPhase.isFertileWindow).toBe(true);
    expect(model.fertility.ovulationDate).toBe('2025-05-17');
    expect(model.fertility.daysUntilOvulation).toBe(4);
  });

  it('handles long (34-day) cycles', () => {
    const model = computePhaseModel(REGULAR_34, '2025-05-18');
    expect(model.averageCycleLengthDays).toBe(34);
    expect(model.currentCycle.cycleDay).toBe(5);
    expect(model.currentPhase.phase).toBe('menstruation'); // still recorded, ends 2025-05-18
    expect(computePhaseModel(REGULAR_34, '2025-05-19').currentPhase.phase).toBe('follicular');
    expect(model.nextPeriod.startDate).toBe('2025-06-17');
  });

  it('handles cycles near a leap day', () => {
    const rows = mkRows([
      ['2024-01-15', '2024-01-19'],
      ['2024-02-12', '2024-02-16'],
      ['2024-03-11', '2024-03-15'],
    ]);
    const model = computePhaseModel(rows, '2024-03-14');
    expect(model.measuredCycles).toBe(2);
    expect(model.cycleLengths).toEqual([28, 28]);
    expect(model.currentPhase.phase).toBe('menstruation');
  });

  it('flags high uncertainty for irregular (PCOS-like) cycles while still reporting estimates', () => {
    const rows = mkRows([
      ['2024-12-15', '2024-12-19'],
      ['2025-01-05', '2025-01-09'],
      ['2025-02-19', '2025-02-23'],
      ['2025-04-20', '2025-04-24'],
    ]);
    const model = computePhaseModel(rows, '2025-04-26');
    expect(model.cycleLengths).toEqual([21, 45, 60]);
    expect(model.sufficientData).toBe(true);
    expect(model.uncertainty).toBe('high');
    expect(model.fertility.available).toBe(true);
    expect(model.fertility.uncertainty).toBe('high');
    expect(model.nextPeriod.confidence).toBe('low');
    expect(model.nextPeriod.earliestDate).toBe('2025-05-11');
    expect(model.nextPeriod.latestDate).toBe('2025-06-19');
    expect(model.currentPhase.phase).toBe('follicular');
  });

  it('uses a measured cycle to estimate with a clear variability window', () => {
    const rows = mkRows([
      ['2025-04-03', '2025-04-07'],
      ['2025-05-01', '2025-05-05'],
    ]);
    const model = computePhaseModel(rows, '2025-05-08');
    expect(model.measuredCycles).toBe(1);
    expect(model.sufficientData).toBe(true);
    expect(model.nextPeriod.startDate).toBe('2025-05-29');
    expect(model.fertility.available).toBe(true);
    expect(model.currentPhase.phase).toBe('follicular');
  });

  it('uses a low-confidence 28-day/5-day fallback for one recorded period', () => {
    const model = computePhaseModel(mkRows([['2025-05-01', '2025-05-05']]), '2025-05-08');
    expect(model.averageCycleLengthDays).toBe(28);
    expect(model.averagePeriodDays).toBe(5);
    expect(model.nextPeriod.startDate).toBe('2025-05-29');
    expect(model.nextPeriod.confidence).toBe('low');
    expect(model.predictedPeriods.length).toBeGreaterThanOrEqual(12);
    expect(model.fertility.available).toBe(true);
  });

  it('does not make predictions when there are no recorded periods', () => {
    const model = computePhaseModel([], '2025-05-08');
    expect(model.nextPeriod).toBeNull();
    expect(model.predictedPeriods).toEqual([]);
    expect(model.fertility.available).toBe(false);
    expect(phaseForDate(model, '2026-05-08').phase).toBeNull();
  });

  it('handles a single incomplete ongoing period', () => {
    const rows = mkRows([['2025-05-06']]);
    const model = computePhaseModel(rows, '2025-05-09');
    expect(model.sufficientData).toBe(true);
    expect(model.nextPeriod.confidence).toBe('low');
    expect(model.currentCycle.isOngoing).toBe(true);
    expect(model.currentPhase.phase).toBe('menstruation');
    expect(model.currentPhase.isRecordedMenstruation).toBe(true);
    expect(model.phases[0].status).toBe('ongoing');
  });

  it('estimates later phases of an ongoing period while marking follicular unavailable', () => {
    const rows = mkRows([
      ['2025-02-06', '2025-02-10'],
      ['2025-03-06', '2025-03-10'],
      ['2025-04-03', '2025-04-07'],
      ['2025-05-01'], // ongoing
    ]);
    const model = computePhaseModel(rows, '2025-05-03');
    expect(model.currentCycle.isOngoing).toBe(true);
    expect(model.phases[0].status).toBe('ongoing');
    expect(model.phases[1].status).toBe('unavailable');
    expect(model.phases[2].status).toBe('estimated');
    expect(model.phases[3].status).toBe('estimated');
  });

  it('treats the recent rolling window (last 6) for personalization', () => {
    const rows = mkRows([
      ['2024-07-01', '2024-07-05'],
      ['2024-07-29', '2024-08-02'], // 28
      ['2024-08-26', '2024-08-30'], // 28
      ['2024-09-23', '2024-09-27'], // 28
      ['2024-10-21', '2024-10-25'], // 28
      ['2024-11-18', '2024-11-22'], // 28
      ['2024-12-16', '2024-12-20'], // 28
      ['2025-01-13', '2025-01-17'], // 28
    ]);
    const model = computePhaseModel(rows, '2025-01-20');
    expect(model.measuredCycles).toBe(7);
    expect(model.recentCycleLengths.length).toBe(6);
    expect(model.averageCycleLengthDays).toBe(28);
  });

  it('flags an overdue estimated next period when today is past it', () => {
    const model = computePhaseModel(REGULAR_28, '2025-06-20');
    expect(model.nextPeriod.startDate).toBe('2025-05-29');
    expect(model.currentCycle.isOverdue).toBe(true);
  });

  it('tolerates unsorted input rows', () => {
    const shuffled = [REGULAR_28[2], REGULAR_28[0], REGULAR_28[3], REGULAR_28[1]];
    const model = computePhaseModel(shuffled, '2025-05-08');
    expect(model.currentCycle.startDate).toBe('2025-05-01');
  });
});

describe('phaseForDate', () => {
  it('returns unknown for dates before the first recorded period', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const p = phaseForDate(model, '2025-01-15');
    expect(p.phase).toBeNull();
    expect(p.status).toBe('unknown');
    expect(p.cycleStartDate).toBeNull();
  });

  it('returns unknown for invalid input', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    expect(phaseForDate(model, 'nonsense').phase).toBeNull();
    expect(phaseForDate(model, null).phase).toBeNull();
    expect(phaseForDate(computePhaseModel([], '2025-05-08'), '2025-05-08').phase).toBeNull();
  });

  it('anchors historical phases to the actual next recorded start', () => {
    const rows = mkRows([
      ['2025-03-01', '2025-03-05'],
      ['2025-03-27', '2025-03-31'],
    ]);
    const model = computePhaseModel(rows, '2025-05-08');
    expect(phaseForDate(model, '2025-03-03').phase).toBe('menstruation');
    expect(phaseForDate(model, '2025-03-03').isRecordedMenstruation).toBe(true);
    // Actual next start 2025-03-27 → ovulation estimate 2025-03-13.
    expect(phaseForDate(model, '2025-03-11').phase).toBe('ovulation');
    expect(phaseForDate(model, '2025-03-11').isFertileWindow).toBe(true);
    expect(phaseForDate(model, '2025-03-13').isOvulationDay).toBe(true);
    expect(phaseForDate(model, '2025-03-20').phase).toBe('luteal');
    expect(phaseForDate(model, '2025-03-20').cycleDay).toBe(20);
  });

  it('marks recorded menstruation as recorded even inside an estimated model', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const p = phaseForDate(model, '2025-05-02');
    expect(p.phase).toBe('menstruation');
    expect(p.status).toBe('recorded');
    expect(p.isEstimate).toBe(false);
  });
});

describe('buildCalendarMonth', () => {
  it('produces a 29-day February in a leap year', () => {
    const rows = mkRows([
      ['2024-01-20', '2024-01-24'],
      ['2024-02-17', '2024-02-21'],
    ]);
    const model = computePhaseModel(rows, '2024-02-19');
    const days = buildCalendarMonth(model, 2024, 1);
    expect(days).toHaveLength(29);
    expect(days[0].date).toBe('2024-02-01');
    expect(days[28].date).toBe('2024-02-29');
    expect(days.find((d) => d.date === '2024-02-19').isRecordedMenstruation).toBe(true);
  });

  it('produces correct lengths for 30- and 31-day months', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    expect(buildCalendarMonth(model, 2025, 3)).toHaveLength(30); // April
    expect(buildCalendarMonth(model, 2025, 0)).toHaveLength(31); // January
  });

  it('renders future cycles as dotted-style predicted (not recorded) menstruation', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const days = buildCalendarMonth(model, 2025, 5); // June 2025
    const may29Cycle = days.find((d) => d.date === '2025-06-01');
    expect(may29Cycle.phase).toBe('menstruation'); // projected cycle starting 2025-05-29
    expect(may29Cycle.isEstimate).toBe(true);
    expect(may29Cycle.isPredicted).toBe(true);
    expect(may29Cycle.status).toBe('predicted');
    expect(may29Cycle.isRecordedMenstruation).toBe(false);
    expect(days.find((d) => d.date === '2025-06-12').isOvulationDay).toBe(true);
  });

  it('renders future period days and phases in months well beyond recorded history', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const december = buildCalendarMonth(model, 2025, 11);
    expect(december.some((day) => day.status === 'predicted' && day.phase === 'menstruation')).toBe(true);
    expect(december.some((day) => day.status === 'predicted' && day.phase === 'follicular')).toBe(true);
    expect(model.predictedPeriods.length).toBeGreaterThanOrEqual(12);
    expect(model.predictedPeriods[0].confidence).toBe('high');
  });

  it('shows unknown phases before the first recorded period', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const days = buildCalendarMonth(model, 2025, 0); // Jan 2025, all before Feb 2025 first record
    expect(days.every((d) => d.phase === null && d.status === 'unknown')).toBe(true);
  });
});

describe('isRecordedMenstruationDate', () => {
  it('gates on recorded periods only, including across a leap day', () => {
    const rows = mkRows([['2024-02-26', '2024-03-02']]);
    expect(isRecordedMenstruationDate(rows, '2024-02-29')).toBe(true);
    expect(isRecordedMenstruationDate(rows, '2024-03-02')).toBe(true);
    expect(isRecordedMenstruationDate(rows, '2024-03-03')).toBe(false);
    expect(isRecordedMenstruationDate([], '2024-02-29')).toBe(false);
  });

  it('treats an open (ongoing) period as recorded through today', () => {
    const rows = mkRows([['2025-05-06']]);
    expect(isRecordedMenstruationDate(rows, '2025-05-09', '2025-05-09')).toBe(true);
    expect(isRecordedMenstruationDate(rows, '2025-05-04', '2025-05-09')).toBe(false);
  });
});

describe('serializePhaseModel', () => {
  it('strips internal lookup state', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    const s = serializePhaseModel(model);
    for (const key of Object.keys(s)) expect(key.startsWith('_')).toBe(false);
    expect(s.currentPhase.phase).toBe('follicular');
  });
});

describe('fertility content integrity', () => {
  it('never emits a fabricated pregnancy probability', () => {
    const model = computePhaseModel(REGULAR_28, '2025-05-08');
    expect(JSON.stringify(model.fertility)).not.toMatch(/\d+\s?%/);
  });

  it('includes the exact required disclaimer', () => {
    expect(FERTILITY_DISCLAIMER).toBe(
      'These dates are estimates based on your recorded menstrual history. They cannot confirm ovulation, predict an individual\u2019s chance of pregnancy, or be used as a contraceptive method. PCOS and irregular cycles can make calendar-based predictions particularly unreliable.'
    );
  });

  it('includes the exact insufficiency message for irregular cycles', () => {
    expect(FERTILITY_INSUFFICIENT_MESSAGE).toBe(
      'Your cycle history does not provide enough reliable information to estimate your fertile window. This can happen with irregular cycles, including those associated with PCOS.'
    );
  });
});
