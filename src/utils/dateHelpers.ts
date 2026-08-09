/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PayPeriod } from '../types';

/**
 * Gets the number of days in a given month of a year.
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/**
 * Generates a string key for a PayPeriod, e.g., "2026-07-1-15" or "2026-07-16-31"
 */
export function getPeriodKey(period: PayPeriod): string {
  const days = getDaysInMonth(period.year, period.month);
  const startDay = period.half === 1 ? 1 : 16;
  const endDay = period.half === 1 ? 15 : days;
  return `${period.year}-${String(period.month + 1).padStart(2, '0')}-${startDay}-${endDay}`;
}

/**
 * Formats a PayPeriod for display, e.g., "July 1 - July 15, 2026"
 */
export function formatPeriodLabel(period: PayPeriod): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const days = getDaysInMonth(period.year, period.month);
  const monthName = months[period.month];
  if (period.half === 1) {
    return `${monthName} 1 – 15, ${period.year}`;
  } else {
    return `${monthName} 16 – ${days}, ${period.year}`;
  }
}

/**
 * Returns an array of date strings ("YYYY-MM-DD") that belong to the PayPeriod
 */
export function getDatesInPeriod(period: PayPeriod): string[] {
  const dates: string[] = [];
  const startDay = period.half === 1 ? 1 : 16;
  const endDay = period.half === 1 ? 15 : getDaysInMonth(period.year, period.month);

  for (let d = startDay; d <= endDay; d++) {
    const dateStr = `${period.year}-${String(period.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (!isWeekend(dateStr)) {
      dates.push(dateStr);
    }
  }
  return dates;
}

/**
 * Formats a YYYY-MM-DD string into a nice format: "Wed, Jul 15"
 */
export function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00'); // Prevent timezone shift
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

/**
 * Check if a date string is a weekend (Saturday or Sunday)
 */
export function isWeekend(dateStr: string): boolean {
  const date = new Date(dateStr + 'T00:00:00');
  const day = date.getDay();
  return day === 0 || day === 6;
}

/**
 * Calculates hours worked between a start time and end time (both "HH:MM")
 * Standard deduction for lunch breaks of 30 mins can be set if shift is long.
 * We'll return hours as decimal, rounded to 2 decimal places.
 */
export function calculateHours(start: string, end: string, deductLunch: boolean = true, intervals?: { start: string; end: string }[]): number {
  if (intervals && intervals.length > 0) {
    let totalRaw = 0;
    intervals.forEach(inv => {
      totalRaw += calculateRawHours(inv.start, inv.end);
    });
    if (deductLunch && totalRaw >= 6) {
      totalRaw -= 0.5;
    }
    return Math.max(0, Math.round(totalRaw * 100) / 100);
  }

  if (!start || !end) return 0;
  
  const [startH, startM] = start.split(':').map(Number);
  const [endH, endM] = end.split(':').map(Number);
  
  if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
  
  let diffMin = (endH * 60 + endM) - (startH * 60 + startM);
  if (diffMin <= 0) return 0; // Negative or same time
  
  // Convert to hours
  let hrs = diffMin / 60;
  
  // Standard lunch deduction: if shift is 6 hours or more, deduct 30 mins (0.5 hrs)
  if (deductLunch && hrs >= 6) {
    hrs -= 0.5;
  }
  
  return Math.max(0, Math.round(hrs * 100) / 100);
}

/**
 * Calculates the raw difference in hours between start and end times.
 */
export function calculateRawHours(start: string, end: string): number {
  if (!start || !end) return 0;
  const [startH, startM] = start.split(':').map(Number);
  const [endH, endM] = end.split(':').map(Number);
  if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
  
  const diffMin = (endH * 60 + endM) - (startH * 60 + startM);
  return diffMin <= 0 ? 0 : diffMin / 60;
}

/**
 * Calculates regular hours: total shift hours minus 0.5 hours.
 */
export function calculateRegularHours(start: string, end: string, intervals?: { start: string; end: string }[]): number {
  if (intervals && intervals.length > 0) {
    let totalRaw = 0;
    intervals.forEach(inv => {
      totalRaw += calculateRawHours(inv.start, inv.end);
    });
    if (totalRaw === 0) return 0;
    return Math.max(0, Math.round((totalRaw - 0.5) * 100) / 100);
  }
  const raw = calculateRawHours(start, end);
  if (raw === 0) return 0;
  return Math.max(0, Math.round((raw - 0.5) * 100) / 100);
}

/**
 * Calculates wage hours: total shift hours minus 1 hour.
 */
export function calculateWageHours(start: string, end: string, intervals?: { start: string; end: string }[]): number {
  if (intervals && intervals.length > 0) {
    let totalRaw = 0;
    intervals.forEach(inv => {
      totalRaw += calculateRawHours(inv.start, inv.end);
    });
    if (totalRaw === 0) return 0;
    return Math.max(0, Math.round((totalRaw - 1.0) * 100) / 100);
  }
  const raw = calculateRawHours(start, end);
  if (raw === 0) return 0;
  return Math.max(0, Math.round((raw - 1.0) * 100) / 100);
}
