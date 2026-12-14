import { addDays, daysBetween, parseDay, toDay, todayUTC } from '../utils/dates.js';

/**
 * Four-phase menstrual cycle engine.
 *
 * Single source of truth for phase, cycle-day, ovulation and fertile-window
 * calculations. Pure functions over serialized cycle rows (see cycleService
 * `withCycleLengths`): each row has startDate/endDate ("YYYY-MM-DD" or null),
 * cycleLengthDays (days to next recorded start, null for newest) and
 * periodDays (null when end date unknown).
 *
 * Date convention (no gaps, no overlaps):
 *   Cycle Day 1 = first day of menstruation (recorded start date).
 *   Menstruation  = Day 1 .. recorded end date (or today when ongoing).
 *   Ovulation day = next expected period start − 14 days (conventional
 *                   calendar estimate only; never a confirmation).
 *   Ovulation phase = fertile window = ovulation day − 5 .. ovulation day
 *                   (6 days, ovulation day highlighted).
 *   Follicular    = day after menstruation ends .. day before fertile window.
 *   Luteal        = day after ovulation day .. day before next period start.
 *
 * Recorded vs calculated vs estimated:
 *   - Menstruation dates are RECORDED (user-entered).
 *   - Cycle lengths / averages are CALCULATED from recorded starts.
 *   - Follicular / ovulation / luteal dates and all future dates are
 *     ESTIMATED from the model and labelled as such.
 *
 * Prediction confidence is based on recent variability. One recorded period
 * uses an explicit low-confidence 28-day/5-day fallback; no records produce
 * no predictions. Estimates are always labelled and never persisted.
 */

export const PHASE_KEYS = ['menstruation', 'follicular', 'ovulation', 'luteal'];

export const PHASE_META = {
  menstruation: { key: 'menstruation', name: 'Menstruation', color: '#F4A6B7' },
  follicular: { key: 'follicular', name: 'Follicular', color: '#B8A5E8' },
  ovulation: { key: 'ovulation', name: 'Ovulation', color: '#F4CD79' },
  luteal: { key: 'luteal', name: 'Luteal', color: '#91C9B5' },
};

export const FERTILITY_DISCLAIMER =
  'These dates are estimates based on your recorded menstrual history. They cannot confirm ovulation, predict an individual\u2019s chance of pregnancy, or be used as a contraceptive method. PCOS and irregular cycles can make calendar-based predictions particularly unreliable.';

export const FERTILITY_INSUFFICIENT_MESSAGE =
  'Your cycle history does not provide enough reliable information to estimate your fertile window. This can happen with irregular cycles, including those associated with PCOS.';

const MIN_MEASURED_FOR_PREDICTION = 1;
const RECENT_WINDOW = 6;
const OVULATION_OFFSET_DAYS = 14;
const FERTILE_DAYS_BEFORE_OVULATION = 5;

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const round1 = (n) => Math.round(n * 10) / 10;


function confidenceFor(recentLengths, hasSinglePeriodFallback = false) {
  if (hasSinglePeriodFallback) return 'low';
  if (recentLengths.length < 2) return 'moderate';
  const variation = Math.max(...recentLengths) - Math.min(...recentLengths);
  if (variation >= 8) return 'low';
  if (variation >= 5) return 'moderate';
  return 'high';
}

function uncertaintyFor(recentLengths) {
  if (recentLengths.length === 0) return 'insufficient';
  if (recentLengths.length === 1) return 'high';
  const variation = Math.max(...recentLengths) - Math.min(...recentLengths);
  if (variation >= 8) return 'high';
  if (variation >= 5) return 'medium';
  return 'low';
}

/**
 * Build the full phase model for a user's cycle history.
 * @param {Array} rowsAsc serialized cycles sorted ascending by startDate
 * @param {string} [todayStr] "YYYY-MM-DD", defaults to today (UTC)
 */
export function computePhaseModel(rowsAsc, todayStr) {
  const today = todayStr || toDay(todayUTC());
  const rows = [...(rowsAsc || [])].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const lengths = rows.map((c) => c.cycleLengthDays).filter((n) => n !== null && n !== undefined);
  const recentLengths = lengths.slice(-RECENT_WINDOW);
  const hasSinglePeriodFallback = rows.length === 1 && recentLengths.length === 0;
  const averageCycleLengthDays = recentLengths.length ? Math.round(mean(recentLengths)) : hasSinglePeriodFallback ? 28 : null;
  const averageCycleLengthExact = recentLengths.length ? round1(mean(recentLengths)) : hasSinglePeriodFallback ? 28 : null;
  const periodLengths = rows.map((c) => c.periodDays).filter((n) => n !== null && n !== undefined);
  const averagePeriodDays = periodLengths.length ? round1(mean(periodLengths)) : rows.length ? 5 : null;
  const recentVariation =
    recentLengths.length >= 2 ? Math.max(...recentLengths) - Math.min(...recentLengths) : null;
  const uncertainty = uncertaintyFor(recentLengths);
  const sufficientData = rows.length > 0 && (lengths.length >= MIN_MEASURED_FOR_PREDICTION || hasSinglePeriodFallback);

  const last = rows.length ? rows[rows.length - 1] : null;
  const first = rows.length ? rows[0] : null;

  const model = {
    today,
    recordedPeriods: rows.length,
    measuredCycles: lengths.length,
    cycleLengths: lengths,
    recentCycleLengths: recentLengths,
    averageCycleLengthDays,
    averageCycleLengthExact,
    shortestCycleDays: lengths.length ? Math.min(...lengths) : null,
    longestCycleDays: lengths.length ? Math.max(...lengths) : null,
    variationDays: lengths.length >= 2 ? Math.max(...lengths) - Math.min(...lengths) : null,
    recentVariationDays: recentVariation,
    averagePeriodDays,
    sufficientData,
    uncertainty,
    reliability: sufficientData ? (hasSinglePeriodFallback ? 'low-confidence' : uncertainty) : 'insufficient',
    confidence: sufficientData ? confidenceFor(recentLengths, hasSinglePeriodFallback) : 'unavailable',
    lastPeriod: last
      ? { id: last.id ?? null, startDate: last.startDate, endDate: last.endDate ?? null, periodDays: last.periodDays ?? null }
      : null,
    currentCycle: null,
    currentPhase: null,
    phases: [],
    nextPeriod: null,
    predictedPeriods: [],
    fertility: {
      available: false,
      ovulationDate: null,
      fertileWindowStart: null,
      fertileWindowEnd: null,
      daysUntilOvulation: null,
      uncertainty,
      confidence: sufficientData ? confidenceFor(recentLengths, hasSinglePeriodFallback) : 'unavailable',
      isEstimate: true,
      method: null,
      disclaimer: FERTILITY_DISCLAIMER,
      insufficientMessage: FERTILITY_INSUFFICIENT_MESSAGE,
    },
    // kept for phaseForDate lookups (not serialized directly)
    _rows: rows,
    _averageCycleLengthDays: averageCycleLengthDays,
    _averagePeriodDays: averagePeriodDays,
    _sufficientData: sufficientData,
    _hasSinglePeriodFallback: hasSinglePeriodFallback,
  };

  if (!last) return model;

  const cycleStart = last.startDate;
  const cycleDay = daysBetween(cycleStart, today) + 1;
  const isOngoing = !last.endDate;
  const menstruationEnd = last.endDate || today;
  const menstruationDuration = daysBetween(cycleStart, menstruationEnd) + 1;

  model.currentCycle = {
    startDate: cycleStart,
    cycleDay,
    isOngoing,
    periodEndDate: last.endDate ?? null,
    menstruationEndDate: menstruationEnd,
    menstruationDurationDays: menstruationDuration,
    isOverdue: false,
  };

  // Next-period estimate (same inputs as cycleService stats.estimate).
  let nextPeriodStart = null;
  if (sufficientData && averageCycleLengthDays) {
    nextPeriodStart = toDay(addDays(parseDay(cycleStart), averageCycleLengthDays));
    model.nextPeriod = {
      isEstimate: true,
      startDate: nextPeriodStart,
      earliestDate: toDay(addDays(parseDay(cycleStart), recentLengths.length ? Math.min(...recentLengths) : averageCycleLengthDays)),
      latestDate: toDay(addDays(parseDay(cycleStart), recentLengths.length ? Math.max(...recentLengths) : averageCycleLengthDays)),
      basedOnCycles: recentLengths.length,
      variabilityDays: recentVariation === null ? 0 : Math.ceil(recentVariation / 2),
      confidence: confidenceFor(recentLengths, hasSinglePeriodFallback),
      caveat:
        'This is a rough estimate from your own past entries. Cycles can vary, so it may be inaccurate. It does not indicate ovulation, fertility or any medical condition.',
    };
  }

  // Roll forward beyond the next expected start so any future month can be rendered.
  // Dates are date-only UTC values, and nothing here is persisted.
  if (sufficientData && averageCycleLengthDays) {
    const horizon = addDays(parseDay(today), 365);
    let start = addDays(parseDay(cycleStart), averageCycleLengthDays);
    let guard = 0;
    model.predictedPeriods = [];
    while (guard < 1000 && (model.predictedPeriods.length < 12 || start <= horizon)) {
      if (toDay(start) >= today) {
        const center = toDay(start);
        const variabilityDays = recentVariation === null ? 0 : Math.ceil(recentVariation / 2);
        const periodDays = Math.max(1, Math.min(30, Math.round(averagePeriodDays || 5)));
        model.predictedPeriods.push({
          startDate: center,
          endDate: toDay(addDays(start, periodDays - 1)),
          earliestDate: toDay(addDays(start, -variabilityDays)),
          latestDate: toDay(addDays(start, variabilityDays)),
          variabilityDays,
          confidence: confidenceFor(recentLengths, hasSinglePeriodFallback),
          isEstimate: true,
        });
      }
      start = addDays(start, averageCycleLengthDays);
      guard += 1;
    }
  } else {
    model.predictedPeriods = [];
  }

  // Fertility / ovulation estimate.
  let ovulationDate = null;
  let fertileStart = null;
  let fertileEnd = null;
  if (sufficientData && nextPeriodStart) {
    ovulationDate = toDay(addDays(parseDay(nextPeriodStart), -OVULATION_OFFSET_DAYS));
    fertileStart = toDay(addDays(parseDay(ovulationDate), -FERTILE_DAYS_BEFORE_OVULATION));
    fertileEnd = ovulationDate;
    const daysUntil = daysBetween(today, ovulationDate);
    model.fertility = {
      available: true,
      ovulationDate,
      fertileWindowStart: fertileStart,
      fertileWindowEnd: fertileEnd,
      daysUntilOvulation: daysUntil >= 0 ? daysUntil : null,
      ovulationPassed: daysUntil < 0,
      uncertainty,
      confidence: confidenceFor(recentLengths, hasSinglePeriodFallback),
      isEstimate: true,
      method:
        'Estimated ovulation is placed 14 days before the estimated next period start (conventional calendar method). The estimated fertile window runs from 5 days before that date through the estimated ovulation day. These are approximations only — calendar calculations cannot confirm ovulation.',
      disclaimer: FERTILITY_DISCLAIMER,
      insufficientMessage: FERTILITY_INSUFFICIENT_MESSAGE,
    };
  }

  // Four phases for the current cycle.
  const phases = [];
  phases.push({
    key: 'menstruation',
    name: PHASE_META.menstruation.name,
    color: PHASE_META.menstruation.color,
    startDate: cycleStart,
    endDate: menstruationEnd,
    durationDays: menstruationDuration,
    status: isOngoing ? 'ongoing' : 'recorded',
    cycleDayStart: 1,
    cycleDayEnd: menstruationDuration,
    isEstimate: false,
  });

  if (!sufficientData || !nextPeriodStart || !ovulationDate) {
    for (const key of ['follicular', 'ovulation', 'luteal']) {
      phases.push({
        key,
        name: PHASE_META[key].name,
        color: PHASE_META[key].color,
        startDate: null,
        endDate: null,
        durationDays: null,
        status: 'unavailable',
        cycleDayStart: null,
        cycleDayEnd: null,
        isEstimate: true,
        note: 'Not enough cycle history to estimate this phase.',
      });
    }
  } else if (isOngoing) {
    // Period end not recorded yet: follicular start is unknown, but the
    // ovulation/luteal estimates (anchored to the next period) still apply.
    const lutealStart = toDay(addDays(parseDay(ovulationDate), 1));
    const lutealEnd = toDay(addDays(parseDay(nextPeriodStart), -1));
    phases.push({
      key: 'follicular',
      name: PHASE_META.follicular.name,
      color: PHASE_META.follicular.color,
      startDate: null,
      endDate: toDay(addDays(parseDay(fertileStart), -1)),
      durationDays: null,
      status: 'unavailable',
      cycleDayStart: null,
      cycleDayEnd: null,
      isEstimate: true,
      note: 'Starts after your period ends — record the end date to estimate this phase.',
    });
    phases.push({
      key: 'ovulation',
      name: PHASE_META.ovulation.name,
      color: PHASE_META.ovulation.color,
      startDate: fertileStart,
      endDate: fertileEnd,
      durationDays: daysBetween(fertileStart, fertileEnd) + 1,
      status: 'estimated',
      cycleDayStart: daysBetween(cycleStart, fertileStart) + 1,
      cycleDayEnd: daysBetween(cycleStart, fertileEnd) + 1,
      ovulationDate,
      isEstimate: true,
    });
    phases.push({
      key: 'luteal',
      name: PHASE_META.luteal.name,
      color: PHASE_META.luteal.color,
      startDate: lutealStart,
      endDate: lutealEnd,
      durationDays: daysBetween(lutealStart, lutealEnd) + 1,
      status: 'estimated',
      cycleDayStart: daysBetween(cycleStart, lutealStart) + 1,
      cycleDayEnd: daysBetween(cycleStart, lutealEnd) + 1,
      isEstimate: true,
    });
  } else {
    const follicularStart = toDay(addDays(parseDay(menstruationEnd), 1));
    const follicularEnd = toDay(addDays(parseDay(fertileStart), -1));
    const follicularDays = daysBetween(follicularStart, follicularEnd) + 1;
    const lutealStart = toDay(addDays(parseDay(ovulationDate), 1));
    const lutealEnd = toDay(addDays(parseDay(nextPeriodStart), -1));
    phases.push({
      key: 'follicular',
      name: PHASE_META.follicular.name,
      color: PHASE_META.follicular.color,
      startDate: follicularStart,
      endDate: follicularEnd,
      durationDays: Math.max(0, follicularDays),
      status: 'estimated',
      cycleDayStart: daysBetween(cycleStart, follicularStart) + 1,
      cycleDayEnd: daysBetween(cycleStart, follicularEnd) + 1,
      isEstimate: true,
      ...(follicularDays <= 0
        ? { note: 'No follicular days in this estimate — the estimated fertile window starts right after menstruation in a short cycle.' }
        : {}),
    });
    phases.push({
      key: 'ovulation',
      name: PHASE_META.ovulation.name,
      color: PHASE_META.ovulation.color,
      startDate: fertileStart,
      endDate: fertileEnd,
      durationDays: daysBetween(fertileStart, fertileEnd) + 1,
      status: 'estimated',
      cycleDayStart: daysBetween(cycleStart, fertileStart) + 1,
      cycleDayEnd: daysBetween(cycleStart, fertileEnd) + 1,
      ovulationDate,
      isEstimate: true,
    });
    phases.push({
      key: 'luteal',
      name: PHASE_META.luteal.name,
      color: PHASE_META.luteal.color,
      startDate: lutealStart,
      endDate: lutealEnd,
      durationDays: daysBetween(lutealStart, lutealEnd) + 1,
      status: 'estimated',
      cycleDayStart: daysBetween(cycleStart, lutealStart) + 1,
      cycleDayEnd: daysBetween(cycleStart, lutealEnd) + 1,
      isEstimate: true,
    });
  }
  model.phases = phases;

  // Current phase for today.
  model.currentPhase = phaseForDate(model, today);
  if (model.currentPhase && model.currentPhase.phase === 'luteal' && nextPeriodStart && today >= nextPeriodStart) {
    model.currentCycle.isOverdue = true;
  }
  return model;
}

/** Serializable view (strips internal lookup rows). */
export function serializePhaseModel(model) {
  const { _rows, _averageCycleLengthDays, _averagePeriodDays, _sufficientData, _hasSinglePeriodFallback, ...rest } = model;
  return rest;
}

/**
 * Phase for an arbitrary calendar date.
 * Returns { phase, cycleDay, status, isRecordedMenstruation, isOvulationDay,
 *           isFertileWindow, cycleStartDate, isEstimate }.
 * phase is null when unknown (before first period, or insufficient data).
 */
export function phaseForDate(model, dateStr) {
  const rows = model._rows || [];
  const unknown = { phase: null, cycleDay: null, status: 'unknown', isRecordedMenstruation: false, isOvulationDay: false, isFertileWindow: false, isPeriodStart: false, isPeriodEnd: false, cycleStartDate: null, isEstimate: false };
  if (!dateStr || !parseDay(dateStr) || rows.length === 0) return unknown;
  if (dateStr < rows[0].startDate) return unknown;

  // Find owning cycle: last cycle whose start <= date.
  let idx = -1;
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].startDate <= dateStr) idx = i;
    else break;
  }
  if (idx === -1) return unknown;

  const cycle = rows[idx];
  const isLast = idx === rows.length - 1;
  const cycleStart = cycle.startDate;
  const cycleDay = daysBetween(cycleStart, dateStr) + 1;

  // Recorded menstruation always wins.
  const recordedEnd = cycle.endDate || (isLast ? model.today : cycle.startDate);
  if (dateStr >= cycleStart && dateStr <= recordedEnd) {
    return {
      phase: 'menstruation',
      cycleDay,
      status: cycle.endDate ? 'recorded' : 'ongoing',
      isRecordedMenstruation: true,
      isOvulationDay: false,
      isFertileWindow: false,
      isPeriodStart: dateStr === cycleStart,
      isPeriodEnd: dateStr === recordedEnd,
      cycleStartDate: cycleStart,
      isEstimate: false,
    };
  }

  if (!isLast) {
    // Completed historical cycle: anchor ovulation to the actual next start.
    const nextStart = rows[idx + 1].startDate;
    const ovulation = toDay(addDays(parseDay(nextStart), -OVULATION_OFFSET_DAYS));
    const fertileStart = toDay(addDays(parseDay(ovulation), -FERTILE_DAYS_BEFORE_OVULATION));
    const menEnd = cycle.endDate || cycle.startDate;
    let phase = null;
    if (dateStr < fertileStart) phase = 'follicular';
    else if (dateStr <= ovulation) phase = 'ovulation';
    else phase = 'luteal';
    // Guard: dates before menstruation end already handled above; if the
    // fertile window overlaps menstruation in a very short cycle, the
    // recorded menstruation branch above takes precedence.
    return {
      phase,
      cycleDay,
      status: 'estimated',
      isRecordedMenstruation: false,
      isOvulationDay: dateStr === ovulation,
      isFertileWindow: dateStr >= fertileStart && dateStr <= ovulation,
      isPeriodStart: false,
      isPeriodEnd: false,
      cycleStartDate: cycleStart,
      isEstimate: true,
    };
  }

  // Last (current) cycle.
  if (!model._sufficientData || !model._averageCycleLengthDays) {
    return { ...unknown, cycleDay, cycleStartDate: cycleStart };
  }
  const nextStart = toDay(addDays(parseDay(cycleStart), model._averageCycleLengthDays));
  const ovulation = toDay(addDays(parseDay(nextStart), -OVULATION_OFFSET_DAYS));
  const fertileStart = toDay(addDays(parseDay(ovulation), -FERTILE_DAYS_BEFORE_OVULATION));
  const menEnd = cycle.endDate || model.today;

  // Projected future cycles beyond the estimated next period.
  if (dateStr >= nextStart) {
    return projectedPhase(model, dateStr, cycleStart, nextStart);
  }

  let phase = null;
  if (dateStr > menEnd && dateStr < fertileStart) phase = 'follicular';
  else if (dateStr >= fertileStart && dateStr <= ovulation) phase = 'ovulation';
  else if (dateStr > ovulation) phase = 'luteal';
  if (!phase) return { ...unknown, cycleDay, cycleStartDate: cycleStart };
  return {
    phase,
    cycleDay,
    status: 'estimated',
    isRecordedMenstruation: false,
    isOvulationDay: dateStr === ovulation,
    isFertileWindow: dateStr >= fertileStart && dateStr <= ovulation,
    isPeriodStart: false,
    isPeriodEnd: false,
    cycleStartDate: cycleStart,
    isEstimate: true,
  };
}

function projectedPhase(model, dateStr, lastStart, nextStart) {
  const avg = model._averageCycleLengthDays;
  const avgPeriod = model._averagePeriodDays;
  // Which projected cycle does this date fall in?
  const cyclesAhead = Math.floor(daysBetween(nextStart, dateStr) / avg);
  const projStart = toDay(addDays(parseDay(nextStart), cyclesAhead * avg));
  const cycleDay = daysBetween(projStart, dateStr) + 1;
  const projNext = toDay(addDays(parseDay(projStart), avg));
  const ovulation = toDay(addDays(parseDay(projNext), -OVULATION_OFFSET_DAYS));
  const fertileStart = toDay(addDays(parseDay(ovulation), -FERTILE_DAYS_BEFORE_OVULATION));
  // Estimated menstruation length: average recorded period, else start day only.
  const menDays = avgPeriod ? Math.max(1, Math.round(avgPeriod)) : 1;
  const menEnd = toDay(addDays(parseDay(projStart), menDays - 1));
  let phase = null;
  if (dateStr <= menEnd) phase = 'menstruation';
  else if (dateStr < fertileStart) phase = 'follicular';
  else if (dateStr <= ovulation) phase = 'ovulation';
  else phase = 'luteal';
  return {
    phase,
    cycleDay,
    status: 'predicted',
    isRecordedMenstruation: false,
    isOvulationDay: dateStr === ovulation,
    isFertileWindow: dateStr >= fertileStart && dateStr <= ovulation,
    isPeriodStart: dateStr === projStart,
    isPeriodEnd: dateStr === menEnd,
    cycleStartDate: projStart,
    isEstimate: true,
  };
}

/** True when the date falls inside a recorded menstruation period. */
export function isRecordedMenstruationDate(rowsAsc, dateStr, todayStr) {
  const today = todayStr || toDay(todayUTC());
  for (const c of rowsAsc || []) {
    const end = c.endDate || today;
    if (dateStr >= c.startDate && dateStr <= end) return true;
  }
  return false;
}

/** Day-by-day calendar data for one month. */
export function buildCalendarMonth(model, year, month) {
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const p = phaseForDate(model, dateStr);
    days.push({
      date: dateStr,
      day: d,
      phase: p.phase,
      cycleDay: p.cycleDay,
      status: p.status,
      isEstimate: p.isEstimate,
      isPredicted: p.status === 'predicted',
      isRecordedMenstruation: p.isRecordedMenstruation,
      isOvulationDay: p.isOvulationDay,
      isFertileWindow: p.isFertileWindow,
      isPeriodStart: p.isPeriodStart,
      isPeriodEnd: p.isPeriodEnd,
      cycleStartDate: p.cycleStartDate,
    });
  }
  return days;
}
