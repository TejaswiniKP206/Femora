import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import CycleCalendar from '../components/tracking/CycleCalendar';

describe('CycleCalendar future predictions', () => {
  it('renders future phase dates with the distinct dotted prediction treatment', () => {
    const calendarDays = Array.from({ length: 31 }, (_, index) => {
      const day = index + 1;
      const date = `2025-12-${String(day).padStart(2, '0')}`;
      return {
        date,
        day,
        phase: day <= 5 ? 'menstruation' : 'follicular',
        status: 'predicted',
        isEstimate: true,
        isPredicted: true,
        isRecordedMenstruation: false,
        isPeriodStart: day === 1,
        isPeriodEnd: day === 5,
      };
    });
    render(<CycleCalendar calendarDays={calendarDays} initialMonth="2025-12" onSelectDate={() => {}} />);

    const predictedDay = screen.getByRole('gridcell', { name: /1 December 2025, Menstruation phase \(predicted\)/ });
    expect(predictedDay.style.border).toContain('dotted');
    expect(screen.getByText(/dotted, lighter border = predicted future phases/i)).toBeTruthy();
  });
});
