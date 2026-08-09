/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ShiftInterval {
  id: string;   // Unique ID to identify this sub-shift
  start: string; // "HH:MM", e.g. "08:30"
  end: string;   // "HH:MM", e.g. "12:00"
}

export interface Shift {
  start: string; // "HH:MM", e.g. "08:30"
  end: string;   // "HH:MM", e.g. "16:30"
  isVacation: boolean; // Is marked as a vacation day
  hoursWorked: number; // calculated automatically, or adjusted
  comment?: string; // Comment or reason for change/absence
  intervals?: ShiftInterval[]; // Support multiple non-overlapping shifts
}

export interface Employee {
  id: string;
  legalName: string;
  englishName: string;
  hourlyWage: number;
  role: string;
  avatar: string;
  // Shifts indexed by date string YYYY-MM-DD
  shifts: Record<string, Shift>;
  // Array of period keys (e.g. "2026-07-1-15") where this employee is on vacation
  vacationPeriods: string[];
  // Vacation comments for entire pay periods, indexed by periodKey
  vacationComments?: Record<string, string>;
  usualStartTime?: string; // e.g. "08:00"
  usualEndTime?: string;   // e.g. "16:30"
  email?: string;          // Google login email address
  systemRole?: 'employee' | 'owner'; // System role access level
}

export interface PayPeriod {
  year: number;
  month: number; // 0-indexed (0 = Jan, 11 = Dec)
  half: 1 | 2;   // 1 = 1st to 15th, 2 = 16th to end of month
}

export type UserRole = 
  | { type: 'admin' }
  | { type: 'employee'; employeeId: string };
