/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, Shift } from '../types';
import { calculateHours } from '../utils/dateHelpers';

export function generateShiftsForMonths(
  monthsList: { year: number; month: number }[],
  usualStart: string,
  usualEnd: string
): { [date: string]: Shift } {
  const shifts: { [date: string]: Shift } = {};
  const hrs = calculateHours(usualStart, usualEnd);

  monthsList.forEach(({ year, month }) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      const dayOfWeek = dateObj.getDay();
      // Monday (1) through Friday (5)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const mStr = String(month + 1).padStart(2, '0');
        const dStr = String(d).padStart(2, '0');
        const dateKey = `${year}-${mStr}-${dStr}`;
        shifts[dateKey] = {
          start: usualStart,
          end: usualEnd,
          isVacation: false,
          hoursWorked: hrs
        };
      }
    }
  });

  return shifts;
}

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    legalName: 'Sheng-Yi Lin',
    englishName: 'Louise Lin',
    hourlyWage: 28.50,
    role: 'Program Supervisor (ECE)',
    avatar: '👩‍💼',
    email: 'louise.ziyi.lin@gmail.com',
    vacationPeriods: [],
    usualStartTime: '08:00',
    usualEndTime: '16:30',
    systemRole: 'owner',
    shifts: generateShiftsForMonths(
      [
        { year: 2026, month: 6 }, // July (0-indexed month 6)
        { year: 2026, month: 7 }, // August
        { year: 2026, month: 8 }, // September
        { year: 2026, month: 9 }, // October
        { year: 2026, month: 10 }, // November
        { year: 2026, month: 11 }  // December
      ],
      '08:00',
      '16:30'
    )
  }
];
