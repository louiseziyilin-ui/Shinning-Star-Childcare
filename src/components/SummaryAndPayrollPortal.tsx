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
import { 
  Clock, 
  Users, 
  Umbrella, 
  Info, 
  Undo2, 
  Download, 
  FileText,
  UserCheck
} from 'lucide-react';

interface SummaryAndPayrollPortalProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole: UserRole;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
}

interface EditableSummaryRow {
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
  currentRole,
  onUpdateEmployeeProfile
}) => {
  const dates = getDatesInPeriod(currentPeriod);
  const periodKey = getPeriodKey(currentPeriod);

  // Editable summary rows state
  const [summaryRows, setSummaryRows] = useState<EditableSummaryRow[]>([]);

  // Calculate and sync initial rows whenever employees or currentPeriod changes
  useEffect(() => {
    const initialRows: EditableSummaryRow[] = employees.map(emp => {
      const isAway = emp.vacationPeriods.includes(periodKey);
      let totalRegular = 0;
      let totalWage = 0;

      if (!isAway) {
        dates.forEach(date => {
          const shift = emp.shifts[date];
          if (shift && !shift.isVacation) {
            totalRegular += calculateRegularHours(shift.start, shift.end);
            totalWage += calculateWageHours(shift.start, shift.end);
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

    setSummaryRows(initialRows);
  }, [employees, currentPeriod]);

  // Handle direct cells changes in the summary sheet
  const handleCellChange = (index: number, field: 'regularHours' | 'wageHours' | 'legalName' | 'englishName', value: string) => {
    const updated = [...summaryRows];
    const row = { ...updated[index] };

    if (field === 'regularHours' || field === 'wageHours') {
      row[field] = Math.max(0, Number(value) || 0);
    } else {
      row[field] = value;
      // Propagate the name update back to App.tsx if handler exists
      if (onUpdateEmployeeProfile) {
        onUpdateEmployeeProfile(row.employeeId, { [field]: value });
      }
    }

    updated[index] = row;
    setSummaryRows(updated);
  };

  // Reset manually adjusted hours back to schedule logs
  const handleReset = () => {
    if (window.confirm('Are you sure you want to discard your manual sheet overrides and reload hours directly from shift logs?')) {
      const resetRows: EditableSummaryRow[] = employees.map(emp => {
        const isAway = emp.vacationPeriods.includes(periodKey);
        let totalRegular = 0;
        let totalWage = 0;

        if (!isAway) {
          dates.forEach(date => {
            const shift = emp.shifts[date];
            if (shift && !shift.isVacation) {
              totalRegular += calculateRegularHours(shift.start, shift.end);
              totalWage += calculateWageHours(shift.start, shift.end);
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
      setSummaryRows(resetRows);
    }
  };

  // Export beautiful Google Doc style text statement file
  const handleExportTextFile = () => {
    const totalReg = summaryRows.reduce((sum, r) => sum + (r.isVacation ? 0 : r.regularHours), 0);
    const totalWage = summaryRows.reduce((sum, r) => sum + (r.isVacation ? 0 : r.wageHours), 0);
    const activeCount = summaryRows.filter(r => !r.isVacation).length;
    const vacationCount = summaryRows.filter(r => r.isVacation).length;

    let content = `================================================================================\n`;
    content += `SUNNY DAYS CHILDCARE LEARNING CENTERS - BI-WEEKLY HOURS STATEMENT\n`;
    content += `================================================================================\n`;
    content += `Pay Period:    ${formatPeriodLabel(currentPeriod)}\n`;
    content += `Generated on:  ${new Date().toLocaleString()}\n`;
    content += `Director:      Louise Lin\n\n`;
    
    content += `--------------------------------------------------------------------------------\n`;
    content += `PERIOD SUMMARY METRICS\n`;
    content += `--------------------------------------------------------------------------------\n`;
    content += `Total Regular Hours:  ${totalReg.toFixed(1)} hrs\n`;
    content += `Total Wage Hours:     ${totalWage.toFixed(1)} hrs\n`;
    content += `Active Staff:         ${activeCount} / ${employees.length}\n`;
    content += `Staff on Vacation:    ${vacationCount}\n\n`;
    
    content += `--------------------------------------------------------------------------------\n`;
    content += `DETAILED HOURS BY STAFF MEMBER\n`;
    content += `--------------------------------------------------------------------------------\n`;
    
    summaryRows.forEach((row, i) => {
      content += `${i + 1}. ${row.legalName} (${row.englishName})\n`;
      content += `   Status:              ${row.isVacation ? 'On Vacation (Skipped)' : 'Active'}\n`;
      content += `   Total Regular Hours: ${row.regularHours.toFixed(1)} hrs\n`;
      content += `   Total Wage Hours:    ${row.wageHours.toFixed(1)} hrs\n\n`;
    });
    
    content += `--------------------------------------------------------------------------------\n`;
    content += `End of Statement. Certified by Louise Lin, Director.\n`;
    content += `================================================================================\n`;
    
    // Create download link
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Sunny_Days_Hours_Statement_${getPeriodKey(currentPeriod)}.txt`;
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
    <div id="summary-payroll-combined-view" className="space-y-6">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Regular Hours */}
        <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wide">Total Regular Hours</span>
            <span className="text-base md:text-lg font-bold text-slate-800 font-display">
              {totalRegularHoursAll.toFixed(1)} hrs
            </span>
          </div>
        </div>

        {/* Total Wage Hours */}
        <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wide">Total Wage Hours</span>
            <span className="text-base md:text-lg font-bold text-slate-800 font-display">
              {totalWageHoursAll.toFixed(1)} hrs
            </span>
          </div>
        </div>

        {/* Active Staff */}
        <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wide">Active Staff</span>
            <span className="text-base md:text-lg font-bold text-slate-800 font-display">
              {activeCount} / {employees.length}
            </span>
          </div>
        </div>

        {/* On Vacation */}
        <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Umbrella className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wide">On Vacation</span>
            <span className="text-base md:text-lg font-bold text-slate-800 font-display">
              {vacationCount}
            </span>
          </div>
        </div>
      </div>

      {/* Main Combined spreadsheet & actions container */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2 font-display">
              <FileText className="w-5 h-5 text-indigo-500" />
              Bi-Weekly Hours Summary & Payroll Portal
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              A comprehensive list of staff members with total regular hours (-0.5 hrs daily break) and wage hours (-1 hr daily break).
            </p>
          </div>
          
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleReset}
              className="px-3.5 py-1.5 border border-slate-200 hover:border-slate-300 text-slate-600 bg-white hover:bg-slate-50 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              title="Discard custom modifications and sync back to timesheet logs"
            >
              <Undo2 className="w-3.5 h-3.5 text-slate-400" /> Reset Sheet
            </button>

            <button
              onClick={handleExportTextFile}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title="Download editable hours statement as text report"
            >
              <Download className="w-3.5 h-3.5" /> Export Text Document
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Legal Name</th>
                <th className="py-3.5 px-4">English Name</th>
                <th className="py-3.5 px-4 text-center">Total Regular Hours (-0.5h break)</th>
                <th className="py-3.5 px-4 text-center">Total Wage Hours (-1.0h break)</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 text-xs text-slate-800">
              {summaryRows.map((row, idx) => (
                <tr 
                  key={row.employeeId}
                  className={`hover:bg-slate-50/50 transition-all ${
                    row.isVacation ? 'bg-amber-50/10 text-slate-400' : ''
                  }`}
                >
                  {/* Legal Name */}
                  <td className="p-1 border-r border-slate-100">
                    <input
                      type="text"
                      value={row.legalName}
                      onChange={(e) => handleCellChange(idx, 'legalName', e.target.value)}
                      className="w-full bg-transparent border-0 font-bold text-slate-800 hover:bg-slate-100/50 focus:bg-white focus:ring-2 focus:ring-blue-500 rounded px-2.5 py-2 focus:outline-none transition-all"
                      placeholder="Legal Name"
                    />
                  </td>

                  {/* English Name */}
                  <td className="p-1 border-r border-slate-100">
                    <input
                      type="text"
                      value={row.englishName}
                      onChange={(e) => handleCellChange(idx, 'englishName', e.target.value)}
                      className="w-full bg-transparent border-0 font-bold text-slate-900 hover:bg-slate-100/50 focus:bg-white focus:ring-2 focus:ring-blue-500 rounded px-2.5 py-2 focus:outline-none transition-all"
                      placeholder="English Name"
                    />
                  </td>

                  {/* Total Regular Hours */}
                  <td className="p-1 border-r border-slate-100 text-center">
                    {row.isVacation ? (
                      <span className="text-slate-300 font-medium font-mono">0.0 hrs</span>
                    ) : (
                      <input
                        type="number"
                        step="0.1"
                        value={row.regularHours}
                        onChange={(e) => handleCellChange(idx, 'regularHours', e.target.value)}
                        className="w-28 text-center bg-transparent border-0 font-bold text-slate-800 hover:bg-slate-100/50 focus:bg-white focus:ring-2 focus:ring-blue-500 rounded px-2 py-1.5 focus:outline-none transition-all mx-auto"
                      />
                    )}
                  </td>

                  {/* Total Wage Hours */}
                  <td className="p-1 border-r border-slate-100 text-center">
                    {row.isVacation ? (
                      <span className="text-slate-300 font-medium font-mono">0.0 hrs</span>
                    ) : (
                      <input
                        type="number"
                        step="0.1"
                        value={row.wageHours}
                        onChange={(e) => handleCellChange(idx, 'wageHours', e.target.value)}
                        className="w-28 text-center bg-transparent border-0 font-bold text-emerald-700 hover:bg-slate-100/50 focus:bg-white focus:ring-2 focus:ring-blue-500 rounded px-2 py-1.5 focus:outline-none transition-all mx-auto"
                      />
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    {row.isVacation ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded-md">
                        <Umbrella className="w-3 h-3" /> Vacation
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-md">
                        Active
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {/* Total Summary Footer Row */}
              <tr className="bg-slate-50 text-slate-800 font-bold text-xs border-t border-slate-200">
                <td colSpan={2} className="py-4.5 px-4 text-right font-bold text-slate-500 tracking-wide">
                  Summary Totals:
                </td>
                <td className="py-4.5 px-4 text-center border-l border-slate-200 text-slate-800 font-bold font-display text-sm">
                  {totalRegularHoursAll.toFixed(1)} hrs
                </td>
                <td className="py-4.5 px-4 text-center border-l border-slate-200 text-emerald-800 font-bold font-display text-sm">
                  {totalWageHoursAll.toFixed(1)} hrs
                </td>
                <td className="py-4.5 px-4 text-center border-l border-slate-200 text-slate-300">
                  -
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-3 text-xs text-slate-500 shadow-2xs">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <h5 className="font-bold text-slate-700">Combined Summary & Export Information</h5>
          <p className="mt-1 leading-relaxed font-medium">
            This workspace combines the Bi-Weekly Summary and Editable Payroll views. Staff regular hours are compiled using shift totals minus 30 minutes (0.5 hours), and wage hours are compiled using shift totals minus 1 hour. You can adjust values directly in cells above to incorporate manual hours updates. Exporting downloads an offline text document report suitable for Google Docs or printable memos.
          </p>
        </div>
      </div>
    </div>
  );
};
