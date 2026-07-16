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
    <div id="period-selector-container" className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-4 md:p-6 shadow-md mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-white/10 rounded-lg text-amber-400">
          <CalendarDays className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
            Active Pay Period
          </span>
          <h2 className="text-lg md:text-xl font-bold tracking-tight text-white mt-0.5">
            {formatPeriodLabel(currentPeriod)}
          </h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Navigation buttons */}
        <div className="flex items-center bg-white/10 rounded-lg p-0.5 border border-white/5">
          <button
            onClick={handlePrevious}
            className="p-1.5 hover:bg-white/15 rounded-md text-slate-300 hover:text-white transition-all"
            title="Previous Pay Period"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <div className="h-4 w-[1px] bg-white/10 mx-1"></div>
          
          <button
            onClick={handleNext}
            className="p-1.5 hover:bg-white/15 rounded-md text-slate-300 hover:text-white transition-all"
            title="Next Pay Period"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Custom selectors */}
        <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1 border border-white/5">
          <select
            value={currentPeriod.month}
            onChange={handleMonthChange}
            className="bg-transparent text-xs font-medium text-white border-none py-1 pl-2 pr-6 focus:ring-0 cursor-pointer text-slate-100"
            style={{ colorScheme: 'dark' }}
          >
            {months.map((m, idx) => (
              <option key={m} value={idx} className="bg-slate-800 text-white">
                {m.substring(0, 3)}
              </option>
            ))}
          </select>

          <select
            value={currentPeriod.year}
            onChange={handleYearChange}
            className="bg-transparent text-xs font-medium text-white border-none py-1 pl-2 pr-6 focus:ring-0 cursor-pointer text-slate-100"
            style={{ colorScheme: 'dark' }}
          >
            {[2025, 2026, 2027].map(y => (
              <option key={y} value={y} className="bg-slate-800 text-white">
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Half toggle */}
        <div className="flex items-center bg-white/10 rounded-lg p-1 border border-white/5">
          <button
            onClick={() => handleHalfChange(1)}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              currentPeriod.half === 1
                ? 'bg-amber-400 text-slate-900 shadow'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            1st – 15th
          </button>
          <button
            onClick={() => handleHalfChange(2)}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              currentPeriod.half === 2
                ? 'bg-amber-400 text-slate-900 shadow'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            16th – End
          </button>
        </div>
      </div>
    </div>
  );
};
