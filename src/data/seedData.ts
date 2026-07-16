/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee } from '../types';

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    legalName: 'Sheng-Yi Lin',
    englishName: 'Louise Lin',
    hourlyWage: 28.50,
    role: 'Program Supervisor (ECE)',
    avatar: '👩‍💼',
    vacationPeriods: [],
    usualStartTime: '08:00',
    usualEndTime: '16:30',
    shifts: {
      // July 1 - 15, 2026 (Working standard 8am - 4:30pm = 8 hrs after 30m unpaid break)
      '2026-07-01': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-02': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-03': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-06': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-07': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-08': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-09': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-10': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-13': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-14': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-15': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      // July 16 - 31, 2026
      '2026-07-16': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-17': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-20': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-21': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-22': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-23': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-24': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-27': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-28': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-29': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-30': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-31': { start: '08:00', end: '16:30', isVacation: false, hoursWorked: 8.0 },
    }
  },
  {
    id: 'emp-2',
    legalName: 'Mei-Ling Zhang',
    englishName: 'Sophia Zhang',
    hourlyWage: 24.00,
    role: 'Infant Room Lead ECE',
    avatar: '👶',
    vacationPeriods: [],
    usualStartTime: '07:30',
    usualEndTime: '16:00',
    shifts: {
      // July 1 - 15, 2026 (Working standard 7:30am - 4pm = 8 hrs after 30m break)
      '2026-07-01': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-02': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-03': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-06': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-07': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-08': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-09': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-10': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-13': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-14': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-15': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      // July 16 - 31, 2026
      '2026-07-16': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-17': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-20': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-21': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-22': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-23': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-24': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-27': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-28': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-29': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-30': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
      '2026-07-31': { start: '07:30', end: '16:00', isVacation: false, hoursWorked: 8.0 },
    }
  },
  {
    id: 'emp-3',
    legalName: 'Zhi-Mei Chen',
    englishName: 'Emily Chen',
    hourlyWage: 22.50,
    role: 'Toddler Room ECE',
    avatar: '🎨',
    // Marked away on vacation for July 1-15 period! Shows automation skipping Emily
    vacationPeriods: ['2026-07-1-15'],
    usualStartTime: '09:00',
    usualEndTime: '17:30',
    shifts: {
      // July 1 - 15, 2026 (All shifts marked vacation/away)
      '2026-07-01': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-02': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-03': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-06': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-07': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-08': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-09': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-10': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-13': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-14': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-15': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      // July 16 - 31, 2026 (Returns to work! 9am - 5:30pm = 8 hrs)
      '2026-07-16': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-17': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-20': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-21': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-22': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-23': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-24': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-27': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-28': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-29': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-30': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-31': { start: '09:00', end: '17:30', isVacation: false, hoursWorked: 8.0 },
    }
  },
  {
    id: 'emp-4',
    legalName: 'Jia-Hao Wu',
    englishName: 'Kevin Wu',
    hourlyWage: 19.50,
    role: 'ECE Assistant (Float)',
    avatar: '🧸',
    vacationPeriods: [],
    usualStartTime: '10:00',
    usualEndTime: '18:30',
    shifts: {
      // July 1 - 15, 2026 (Working varying hours/shifts, e.g. 10:00 - 18:30 = 8 hrs)
      '2026-07-01': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-02': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-03': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-06': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-07': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-08': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-09': { start: '09:00', end: '14:00', isVacation: false, hoursWorked: 5.0 }, // Half day, no break deducted (<6 hrs)
      '2026-07-10': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-13': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-14': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-15': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      // July 16 - 31, 2026
      '2026-07-16': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-17': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-20': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-21': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-22': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-23': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-24': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-27': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-28': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-29': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-30': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
      '2026-07-31': { start: '10:00', end: '18:30', isVacation: false, hoursWorked: 8.0 },
    }
  },
  {
    id: 'emp-5',
    legalName: 'Xian-Yu Zhao',
    englishName: 'Ryan Zhao',
    hourlyWage: 21.00,
    role: 'Nutritionist / Cook',
    avatar: '👨‍🍳',
    vacationPeriods: [],
    usualStartTime: '07:00',
    usualEndTime: '14:00',
    shifts: {
      // July 1 - 15, 2026 (Working standard 7am - 2pm = 6.5 hrs after break)
      '2026-07-01': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-02': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-03': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-06': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-07': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-08': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-09': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-10': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-13': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-14': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      '2026-07-15': { start: '07:00', end: '14:00', isVacation: false, hoursWorked: 6.5 },
      // July 16 - 31, 2026 (Marked on vacation for second half! Emily returns, Ryan goes away)
      '2026-07-16': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-17': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-20': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-21': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-22': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-23': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-24': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-27': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-28': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-29': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-30': { start: '', end: '', isVacation: true, hoursWorked: 0 },
      '2026-07-31': { start: '', end: '', isVacation: true, hoursWorked: 0 },
    }
  }
];

// Seed vacation array directly corresponding to periods
INITIAL_EMPLOYEES[4].vacationPeriods = ['2026-07-16-31']; // Ryan on vacation in second half of July
