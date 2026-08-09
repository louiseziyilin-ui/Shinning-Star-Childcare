/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Employee, PayPeriod, UserRole } from '../types';
import { 
  getDatesInPeriod, 
  getPeriodKey, 
  calculateRegularHours, 
  calculateWageHours,
  formatPeriodLabel 
} from '../utils/dateHelpers';
import { getInitials } from '../utils/uiHelpers';
import { 
  Download, 
  FileText,
  Umbrella,
  Info
} from 'lucide-react';

interface SummaryAndPayrollPortalProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole: UserRole;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
}

interface SummaryRow {
  employeeId: string;
  legalName: string;
  englishName: string;
  regularHours: number;
  wageHours: number;
  isVacation: boolean;
}

export const SummaryAndPayrollPortal: React.FC<SummaryAndPayrollPortalProps> = ({
  employees,
  currentPeriod,
  currentRole
}) => {
  const dates = getDatesInPeriod(currentPeriod);
  const periodKey = getPeriodKey(currentPeriod);

  // Summary rows state
  const [summaryRows, setSummaryRows] = useState<SummaryRow[]>([]);

  // Calculate and sync rows whenever employees or currentPeriod changes
  useEffect(() => {
    const rows: SummaryRow[] = employees.map(emp => {
      const isAway = emp.vacationPeriods.includes(periodKey);
      let totalRegular = 0;
      let totalWage = 0;

      if (!isAway) {
        dates.forEach(date => {
          const shift = emp.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
          if (!shift.isVacation) {
            const start = shift.start || emp.usualStartTime || '08:00';
            const end = shift.end || emp.usualEndTime || '16:30';
            totalRegular += calculateRegularHours(start, end, shift.intervals);
            totalWage += calculateWageHours(start, end, shift.intervals);
          }
        });
      }

      return {
        employeeId: emp.id,
        legalName: emp.legalName,
        englishName: emp.englishName,
        regularHours: Math.round(totalRegular * 100) / 100,
        wageHours: Math.round(totalWage * 100) / 100,
        isVacation: isAway
      };
    });

    setSummaryRows(rows);
  }, [employees, currentPeriod]);

  // Export beautiful Google Doc style text statement file (excluding people on vacation/zero hours)
  const handleExportTextFile = () => {
    const periodLabel = formatPeriodLabel(currentPeriod);
    
    // Filter out people on vacation / zero hours
    const activeSummaryRows = summaryRows.filter(row => !row.isVacation && (row.regularHours > 0 || row.wageHours > 0));
    
    let content = `Here is the payroll for the weeks of ${periodLabel}\n\n`;
    
    activeSummaryRows.forEach((row) => {
        content += `${row.englishName} ${row.regularHours.toFixed(1)} hours\n`;
    });

    content += `\n\nWage Enhancement\n\n`;
    activeSummaryRows.forEach((row) => {
        content += `${row.englishName} hours\n`;
    });

    content += `\n\nCompensation\n\n`;
    activeSummaryRows.forEach((row) => {
        content += `${row.englishName} hours\n`;
    });

    content += `\nThanks Vivian\nRespectfully\nHolly\n`;
    
    // Create download link
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Payroll_${periodLabel}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Sum totals from current spreadsheet state
  const totalRegularHoursAll = summaryRows.reduce((sum, r) => sum + (r.isVacation ? 0 : r.regularHours), 0);
  const totalWageHoursAll = summaryRows.reduce((sum, r) => sum + (r.isVacation ? 0 : r.wageHours), 0);
  const activeCount = summaryRows.filter(r => !r.isVacation).length;
  const vacationCount = summaryRows.filter(r => r.isVacation).length;

  return (
    <div id="summary-payroll-combined-view" className="space-y-4">
      {/* Main Combined spreadsheet & actions container */}
      <div className="bg-white border border-slate-100 rounded-xl shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-sm md:text-base flex items-center gap-1.5 font-display">
              <FileText className="w-4 h-4 text-blue-600" />
              Payroll Summary
            </h3>
          </div>
          
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleExportTextFile}
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs uppercase tracking-wider font-extrabold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
              title="Download hours statement as text report"
            >
              <Download className="w-3 h-3" /> Export Text Document
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-400 text-xs font-extrabold uppercase tracking-wider">
                <th className="py-2.5 px-4">Avatar</th>
                <th className="py-2.5 px-4">Legal Name</th>
                <th className="py-2.5 px-4">Preferred Name</th>
                <th className="py-2.5 px-4 text-center">Total Regular Hours <span className="text-[10px] text-slate-400/80 font-normal">(-0.5h Break)</span></th>
                <th className="py-2.5 px-4 text-center">Total Wage Hours <span className="text-[10px] text-slate-400/80 font-normal">(-1.0h Break)</span></th>
                <th className="py-2.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {summaryRows.map((row) => (
                <tr 
                  key={row.employeeId}
                  className={`hover:bg-slate-50/30 transition-all ${
                    row.isVacation ? 'bg-amber-50/10 text-slate-400 font-medium' : 'font-semibold'
                  }`}
                >
                  {/* Avatar */}
                  <td className="py-2.5 px-4">
                    <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-500 text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(row.englishName)}
                    </div>
                  </td>
                  {/* Legal Name */}
                  <td className="py-2.5 px-4 text-slate-800">
                    {row.legalName}
                  </td>

                  {/* English Name */}
                  <td className="py-2.5 px-4 text-slate-600">
                    {row.englishName}
                  </td>

                  {/* Total Regular Hours */}
                  <td className="py-2.5 px-4 text-center font-mono">
                    {row.isVacation ? (
                      <span className="text-slate-300 font-normal">0.0 hrs</span>
                    ) : (
                      <span className="text-slate-800">{row.regularHours.toFixed(1)} hrs</span>
                    )}
                  </td>

                  {/* Total Wage Hours */}
                  <td className="py-2.5 px-4 text-center font-mono">
                    {row.isVacation ? (
                      <span className="text-slate-300 font-normal">0.0 hrs</span>
                    ) : (
                      <span className="text-emerald-700 font-bold">{row.wageHours.toFixed(1)} hrs</span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-2.5 px-4 text-center whitespace-nowrap">
                    {row.isVacation ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-amber-50 text-amber-600 border border-amber-100/60 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        <Umbrella className="w-3 h-3" /> Away
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-emerald-50 text-emerald-600 border border-emerald-100/40 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        Active
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {/* Total Summary Footer Row */}
              <tr className="bg-slate-50/50 text-slate-800 font-bold text-sm border-t border-slate-100">
                <td colSpan={3} className="py-3 px-4 text-right font-extrabold text-slate-400 tracking-wider text-xs uppercase">
                  Summary Totals:
                </td>
                <td className="py-3 px-4 text-center text-slate-800 font-extrabold font-display text-base font-mono">
                  {totalRegularHoursAll.toFixed(1)} hrs
                </td>
                <td className="py-3 px-4 text-center text-emerald-700 font-extrabold font-display text-base font-mono">
                  {totalWageHoursAll.toFixed(1)} hrs
                </td>
                <td className="py-3 px-4 text-center text-slate-300">
                  -
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50/20 border border-blue-100/30 rounded-xl p-3 flex gap-2.5 text-xs text-slate-500 shadow-2xs">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <h5 className="font-bold text-slate-700">Export Info</h5>
          <p className="mt-0.5 leading-relaxed font-medium">
            This panel displays the Bi-Weekly Summary and compiled payroll times. Staff regular hours are compiled using shift durations minus 30 minutes (0.5 hours), and wage hours are compiled using shift durations minus 1 hour. All records are synchronized in real-time. Exporting downloads an hours statement that omits employees currently flagged as away.
          </p>
        </div>
      </div>
    </div>
  );
};
