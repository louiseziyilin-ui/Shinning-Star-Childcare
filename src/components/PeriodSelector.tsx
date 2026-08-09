/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PayPeriod } from '../types';
import { formatPeriodLabel } from '../utils/dateHelpers';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';

interface PeriodSelectorProps {
  currentPeriod: PayPeriod;
  onChangePeriod: (period: PayPeriod) => void;
}

export const PeriodSelector: React.FC<PeriodSelectorProps> = ({
  currentPeriod,
  onChangePeriod
}) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevious = () => {
    if (currentPeriod.half === 2) {
      onChangePeriod({ ...currentPeriod, half: 1 });
    } else {
      let newMonth = currentPeriod.month - 1;
      let newYear = currentPeriod.year;
      if (newMonth < 0) {
        newMonth = 11;
        newYear -= 1;
      }
      onChangePeriod({ year: newYear, month: newMonth, half: 2 });
    }
  };

  const handleNext = () => {
    if (currentPeriod.half === 1) {
      onChangePeriod({ ...currentPeriod, half: 2 });
    } else {
      let newMonth = currentPeriod.month + 1;
      let newYear = currentPeriod.year;
      if (newMonth > 11) {
        newMonth = 0;
        newYear += 1;
      }
      onChangePeriod({ year: newYear, month: newMonth, half: 1 });
    }
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChangePeriod({ ...currentPeriod, month: parseInt(e.target.value) });
  };

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChangePeriod({ ...currentPeriod, year: parseInt(e.target.value) });
  };

  const handleHalfChange = (half: 1 | 2) => {
    onChangePeriod({ ...currentPeriod, half });
  };

  return (
    <div id="period-selector-container" className="bg-white border border-slate-100 rounded-xl p-3 shadow-xs mb-4 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all">
      <div className="flex items-center gap-2.5">
        <div className="p-2 bg-blue-50 rounded-lg text-blue-600 shrink-0">
          <CalendarDays className="w-4.5 h-4.5" />
        </div>
        <div>
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 block">
            Pay Period
          </span>
          <h2 className="text-sm font-extrabold tracking-tight text-slate-800 mt-0.5 leading-none">
            {formatPeriodLabel(currentPeriod)}
          </h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Navigation buttons */}
        <div className="flex items-center bg-slate-50 border border-slate-200/60 rounded-lg p-0.5">
          <button
            onClick={handlePrevious}
            className="p-1 hover:bg-slate-200/50 rounded-md text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
            title="Previous Pay Period"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <div className="h-3.5 w-[1px] bg-slate-200 mx-0.5"></div>
          
          <button
            onClick={handleNext}
            className="p-1 hover:bg-slate-200/50 rounded-md text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
            title="Next Pay Period"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Custom selectors */}
        <div className="flex items-center gap-0.5 bg-slate-50 border border-slate-200/60 rounded-lg p-0.5">
          <select
            value={currentPeriod.month}
            onChange={handleMonthChange}
            className="bg-transparent text-xs font-semibold text-slate-700 border-none py-1 pl-1.5 pr-5 focus:ring-0 focus:outline-none cursor-pointer"
          >
            {months.map((m, idx) => (
              <option key={m} value={idx} className="bg-white text-slate-700">
                {m.substring(0, 3)}
              </option>
            ))}
          </select>

          <select
            value={currentPeriod.year}
            onChange={handleYearChange}
            className="bg-transparent text-xs font-semibold text-slate-700 border-none py-1 pl-1 pr-5 focus:ring-0 focus:outline-none cursor-pointer"
          >
            {[2025, 2026, 2027].map(y => (
              <option key={y} value={y} className="bg-white text-slate-700">
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Half toggle */}
        <div className="flex items-center bg-slate-50 border border-slate-200/60 rounded-lg p-0.5">
          <button
            onClick={() => handleHalfChange(1)}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
              currentPeriod.half === 1
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
            }`}
          >
            1st – 15th
          </button>
          <button
            onClick={() => handleHalfChange(2)}
            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
              currentPeriod.half === 2
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
            }`}
          >
            16th – End
          </button>
        </div>
      </div>
    </div>
  );
};
