import React, { useState, useEffect } from 'react';
import { Employee, PayPeriod, UserRole, Shift } from '../types';
import { 
  getDatesInPeriod, 
  formatDateLabel, 
  calculateHours,
  calculateRegularHours,
  calculateWageHours,
  getPeriodKey,
  formatPeriodLabel
} from '../utils/dateHelpers';
import { getInitials } from '../utils/uiHelpers';
import { 
  Clock, 
  User, 
  Lock, 
  Check, 
  Calendar, 
  Umbrella, 
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  X
} from 'lucide-react';
import { PeriodSelector } from './PeriodSelector';

interface ShiftsTimesheetProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole: UserRole;
  onUpdateShift: (employeeId: string, date: string, shift: Shift) => void;
  onToggleVacationPeriod: (employeeId: string, periodKey: string) => void;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
  onChangePeriod?: (period: PayPeriod) => void;
}

const PRESET_REASONS = ["Sick", "Family Emergency", "Vacation", "Doctor Appointment"];

const getReasonSelectValue = (comment: string | undefined): string => {
  if (!comment) return "";
  if (PRESET_REASONS.includes(comment)) return comment;
  return "Other";
};

const VACATION_REASONS = [
  "Vacation",
  "Sick Leave",
  "Family Care / Emergency"
];

const getVacationSelectValue = (comment: string | undefined): string => {
  if (!comment) return "";
  if (VACATION_REASONS.includes(comment)) return comment;
  return "Other";
};

const getMondayOfDate = (dateStr: string): string => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday to get Monday
  const monday = new Date(d.setDate(diff));
  
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const dateVal = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${dateVal}`;
};

const CANADIAN_HOLIDAYS_2026: { [key: string]: string } = {
  '2026-01-01': "New Year's Day",
  '2026-02-16': 'Family Day',
  '2026-04-03': 'Good Friday',
  '2026-05-18': 'Victoria Day',
  '2026-07-01': 'Canada Day',
  '2026-08-03': 'Civic Holiday',
  '2026-09-07': 'Labour Day',
  '2026-10-12': 'Thanksgiving',
  '2026-11-11': 'Remembrance Day',
  '2026-12-25': 'Christmas Day',
  '2026-12-26': 'Boxing Day',
};

const getHolidayName = (dateStr: string): string | null => {
  return CANADIAN_HOLIDAYS_2026[dateStr] || null;
};

const getWorkWeekDays = (mondayStr: string): string[] => {
  const monday = new Date(mondayStr + 'T00:00:00');
  const days: string[] = [];
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dateVal = String(d.getDate()).padStart(2, '0');
    days.push(`${y}-${m}-${dateVal}`);
  }
  return days;
};

const formatWeekLabel = (mondayStr: string): string => {
  const monday = new Date(mondayStr + 'T00:00:00');
  const friday = new Date(mondayStr + 'T00:00:00');
  friday.setDate(monday.getDate() + 4);
  
  const optionsShort: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const startStr = monday.toLocaleDateString('en-US', optionsShort);
  
  if (monday.getMonth() === friday.getMonth()) {
    return `${startStr} – ${friday.getDate()}, ${monday.getFullYear()}`;
  } else {
    const endStr = friday.toLocaleDateString('en-US', optionsShort);
    return `${startStr} – ${endStr}, ${monday.getFullYear()}`;
  }
};

const formatSegmentLabel = (dates: string[]): string => {
  if (dates.length === 0) return '';
  const first = new Date(dates[0] + 'T00:00:00');
  const last = new Date(dates[dates.length - 1] + 'T00:00:00');
  
  const optionsShort: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const startStr = first.toLocaleDateString('en-US', optionsShort);
  
  if (first.getMonth() === last.getMonth()) {
    return `${startStr} – ${last.getDate()}`;
  } else {
    const endStr = last.toLocaleDateString('en-US', optionsShort);
    return `${startStr} – ${endStr}`;
  }
};

interface MobileWeekSegment {
  half: 1 | 2;
  mondayStr: string;
  label: string;
  weekNum: number;
  dates: string[];
}

export const ShiftsTimesheet: React.FC<ShiftsTimesheetProps> = ({
  employees,
  currentPeriod,
  currentRole,
  onUpdateShift,
  onToggleVacationPeriod,
  onUpdateEmployeeProfile,
  onChangePeriod
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [timeValidationError, setTimeValidationError] = useState<string | null>(null);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  // Collapsible States
  const [isSelectorCollapsed, setIsSelectorCollapsed] = useState(false);
  const [isTableCollapsed, setIsTableCollapsed] = useState(false);

  // Sync selected employee based on access control
  useEffect(() => {
    if (currentRole.type === 'employee') {
      setSelectedEmpId(currentRole.employeeId);
    } else {
      const exists = employees.some(emp => emp.id === selectedEmpId);
      if (!exists && employees.length > 0) {
        setSelectedEmpId(employees[0].id);
      } else if (!selectedEmpId && employees.length > 0) {
        setSelectedEmpId(employees[0].id);
      }
    }
  }, [currentRole, employees, selectedEmpId]);

  const activeEmployee = employees.find(emp => emp.id === selectedEmpId) || employees[0];

  if (!activeEmployee) {
    return (
      <div className="bg-white rounded-xl p-8 text-center text-slate-500">
        No staff members found to display shifts.
      </div>
    );
  }

  const dates = getDatesInPeriod(currentPeriod);
  
  // Find weeks overlapping with current pay period
  const periodMondays = React.useMemo(() => {
    const allPeriodDates = getDatesInPeriod(currentPeriod);
    const mSet = new Set(allPeriodDates.map(d => getMondayOfDate(d)));
    return Array.from(mSet).sort();
  }, [currentPeriod]);

  const [selectedWeekMonday, setSelectedWeekMonday] = useState<string>('');

  // Sync selectedWeekMonday with current period
  useEffect(() => {
    if (periodMondays.length > 0) {
      const todayMonday = getTodayMonday();
      if (!selectedWeekMonday || !periodMondays.includes(selectedWeekMonday)) {
        setSelectedWeekMonday(periodMondays.includes(todayMonday) ? todayMonday : periodMondays[0]);
      }
    } else {
      setSelectedWeekMonday('');
    }
  }, [periodMondays]);

  const handlePrevWeek = () => {
    const idx = periodMondays.indexOf(selectedWeekMonday);
    if (idx > 0) {
      setSelectedWeekMonday(periodMondays[idx - 1]);
    } else {
      // Go to previous period
      if (!onChangePeriod) return;
      
      // Determine what the previous period is
      let prevPeriod: PayPeriod;
      if (currentPeriod.half === 2) {
        prevPeriod = { ...currentPeriod, half: 1 };
      } else {
        let newMonth = currentPeriod.month - 1;
        let newYear = currentPeriod.year;
        if (newMonth < 0) {
          newMonth = 11;
          newYear -= 1;
        }
        prevPeriod = { year: newYear, month: newMonth, half: 2 };
      }
      
      // Calculate the previous period's mondays to select the last one
      const prevDates = getDatesInPeriod(prevPeriod);
      const prevMSet = new Set(prevDates.map(d => getMondayOfDate(d)));
      const prevMondays = Array.from(prevMSet).sort();
      
      onChangePeriod(prevPeriod);
      if (prevMondays.length > 0) {
        setSelectedWeekMonday(prevMondays[prevMondays.length - 1]);
      }
    }
  };

  const handleNextWeek = () => {
    const idx = periodMondays.indexOf(selectedWeekMonday);
    if (idx >= 0 && idx < periodMondays.length - 1) {
      setSelectedWeekMonday(periodMondays[idx + 1]);
    } else {
      // Go to next period
      if (!onChangePeriod) return;
      
      let nextPeriod: PayPeriod;
      if (currentPeriod.half === 1) {
        nextPeriod = { ...currentPeriod, half: 2 };
      } else {
        let newMonth = currentPeriod.month + 1;
        let newYear = currentPeriod.year;
        if (newMonth > 11) {
          newMonth = 0;
          newYear += 1;
        }
        nextPeriod = { year: newYear, month: newMonth, half: 1 };
      }
      
      // Calculate the next period's mondays to select the first one
      const nextDates = getDatesInPeriod(nextPeriod);
      const nextMSet = new Set(nextDates.map(d => getMondayOfDate(d)));
      const nextMondays = Array.from(nextMSet).sort();
      
      onChangePeriod(nextPeriod);
      if (nextMondays.length > 0) {
        setSelectedWeekMonday(nextMondays[0]);
      }
    }
  };

  const handleGoToCurrentWeek = () => {
    const today = new Date();
    const todayY = today.getFullYear();
    const todayM = String(today.getMonth() + 1).padStart(2, '0');
    const todayD = String(today.getDate()).padStart(2, '0');
    const todayStr = `${todayY}-${todayM}-${todayD}`;
    const todayMonday = getMondayOfDate(todayStr);

    const todayPeriod: PayPeriod = {
      year: today.getFullYear(),
      month: today.getMonth(),
      half: today.getDate() <= 15 ? 1 : 2
    };

    if (onChangePeriod) {
      onChangePeriod(todayPeriod);
    }
    setSelectedWeekMonday(todayMonday);
  };

  const checkOverlappingIntervals = (intervalsList: { start: string; end: string }[]): boolean => {
    const toMins = (t: string): number => {
      if (!t) return 0;
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    
    for (let i = 0; i < intervalsList.length; i++) {
      const minIStart = toMins(intervalsList[i].start);
      const minIEnd = toMins(intervalsList[i].end);
      if (minIEnd <= minIStart) return true; // invalid interval (end <= start) is treated as overlap/error
      
      for (let j = i + 1; j < intervalsList.length; j++) {
        const minJStart = toMins(intervalsList[j].start);
        const minJEnd = toMins(intervalsList[j].end);
        if (minJEnd <= minJStart) return true;
        
        if (minIStart < minJEnd && minJStart < minIEnd) {
          return true; // Overlap detected!
        }
      }
    }
    return false;
  };

  const handleAddInterval = (date: string) => {
    if (!canEdit) return;

    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const defaultStart = activeEmployee.usualStartTime || '08:00';
    const defaultEnd = activeEmployee.usualEndTime || '16:30';

    let existingIntervals = currentShift.intervals ? [...currentShift.intervals] : [];
    
    // If no intervals exist yet, convert the current single shift into the first interval
    if (existingIntervals.length === 0) {
      existingIntervals.push({
        id: 'inv-1',
        start: currentShift.start || defaultStart,
        end: currentShift.end || defaultEnd
      });
    }

    const timeToMins = (t: string): number => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const minsToTime = (mins: number): string => {
      const h = Math.floor(mins / 60) % 24;
      const m = mins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    let maxEndMins = 0;
    existingIntervals.forEach(inv => {
      const em = timeToMins(inv.end);
      if (em > maxEndMins) maxEndMins = em;
    });

    let newStartMins = maxEndMins + 60;
    if (newStartMins >= 1440) {
      newStartMins = 0;
    }
    let newEndMins = newStartMins + 120;
    if (newEndMins > 1440) {
      newEndMins = 1440;
    }

    const newInterval = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      start: minsToTime(newStartMins),
      end: minsToTime(newEndMins)
    };

    const tempIntervals = [...existingIntervals, newInterval];
    const isOverlapping = checkOverlappingIntervals(tempIntervals);
    if (isOverlapping) {
      newInterval.start = "18:00";
      newInterval.end = "20:00";
    }

    const finalIntervals = [...existingIntervals, newInterval];
    
    const updatedShift = {
      ...currentShift,
      start: finalIntervals[0].start,
      end: finalIntervals[finalIntervals.length - 1].end,
      intervals: finalIntervals,
      hoursWorked: calculateHours('', '', true, finalIntervals)
    };

    setTimeValidationError(null);
    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const handleIntervalTimeChange = (date: string, intervalId: string, field: 'start' | 'end', value: string) => {
    if (!canEdit) return;

    const roundedValue = roundTo5Minutes(value);
    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    if (!currentShift.intervals) return;

    const updatedIntervals = currentShift.intervals.map(inv => {
      if (inv.id === intervalId) {
        return {
          ...inv,
          [field]: roundedValue
        };
      }
      return inv;
    });

    const isOverlapping = checkOverlappingIntervals(updatedIntervals);
    if (isOverlapping) {
      setTimeValidationError(
        `Error on ${formatDateLabel(date)}: Shifts cannot be overlapping or invalid (end time must be after start time).`
      );
      return;
    }

    setTimeValidationError(null);

    const toMins = (t: string): number => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    updatedIntervals.sort((a, b) => toMins(a.start) - toMins(b.start));

    const updatedShift = {
      ...currentShift,
      start: updatedIntervals[0].start,
      end: updatedIntervals[updatedIntervals.length - 1].end,
      intervals: updatedIntervals,
      hoursWorked: calculateHours('', '', true, updatedIntervals)
    };

    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const handleRemoveInterval = (date: string, intervalId: string) => {
    if (!canEdit) return;

    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    if (!currentShift.intervals) return;

    const updatedIntervals = currentShift.intervals.filter(inv => inv.id !== intervalId);

    if (updatedIntervals.length === 0) {
      const blankShift: Shift = {
        start: '',
        end: '',
        isVacation: false,
        hoursWorked: 0
      };
      setTimeValidationError(null);
      onUpdateShift(activeEmployee.id, date, blankShift);
    } else {
      setTimeValidationError(null);
      const toMins = (t: string): number => {
        const [h, m] = t.split(':').map(Number);
        return h * 60 + m;
      };
      updatedIntervals.sort((a, b) => toMins(a.start) - toMins(b.start));

      const updatedShift = {
        ...currentShift,
        start: updatedIntervals[0].start,
        end: updatedIntervals[updatedIntervals.length - 1].end,
        intervals: updatedIntervals,
        hoursWorked: calculateHours('', '', true, updatedIntervals)
      };
      onUpdateShift(activeEmployee.id, date, updatedShift);
    }
  };

  const mobileDates = React.useMemo(() => {
    if (!selectedWeekMonday) return [];
    return getWorkWeekDays(selectedWeekMonday);
  }, [selectedWeekMonday]);

  const isEmployeeRole = currentRole.type === 'employee';

  const periodKey = getPeriodKey(currentPeriod);
  const isEmployeeVacationForPeriod = activeEmployee.vacationPeriods.includes(periodKey);

  const canEdit = currentRole.type === 'admin' || 
                  (currentRole.type === 'employee' && currentRole.employeeId === activeEmployee.id);

  // Calculate statistics for active period
  let totalRegularPeriodHours = 0;
  let totalWagePeriodHours = 0;
  let totalWorkingDays = 0;
  let totalVacationDays = 0;

  dates.forEach(date => {
    const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    if (shift.isVacation) {
      totalVacationDays++;
    } else {
      totalWorkingDays++;
      const start = shift.start || activeEmployee.usualStartTime || '08:00';
      const end = shift.end || activeEmployee.usualEndTime || '16:30';
      totalRegularPeriodHours += calculateRegularHours(start, end, shift.intervals);
      totalWagePeriodHours += calculateWageHours(start, end, shift.intervals);
    }
  });

  const timeToMinutes = (t: string): number => {
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  const roundTo5Minutes = (timeStr: string): string => {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return timeStr;
    
    m = Math.round(m / 5) * 5;
    if (m === 60) {
      m = 0;
      h = (h + 1) % 24;
    }
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleTimeChange = (date: string, field: 'start' | 'end', value: string) => {
    if (!canEdit) return;

    const roundedValue = roundTo5Minutes(value);
    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const updatedShift = { ...currentShift };
    
    const defaultStart = activeEmployee.usualStartTime || '08:00';
    const defaultEnd = activeEmployee.usualEndTime || '16:30';

    if (field === 'start') {
      updatedShift.start = roundedValue;
      if (!updatedShift.end) {
        updatedShift.end = defaultEnd;
      }
    } else {
      updatedShift.end = roundedValue;
      if (!updatedShift.start) {
        updatedShift.start = defaultStart;
      }
    }

    if (timeToMinutes(updatedShift.end) < timeToMinutes(updatedShift.start)) {
      setTimeValidationError(
        `Error on ${formatDateLabel(date)}: End time (${updatedShift.end}) cannot be earlier than start time (${updatedShift.start}).`
      );
      return;
    }

    setTimeValidationError(null);
    updatedShift.hoursWorked = calculateHours(updatedShift.start, updatedShift.end, true);
    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const handleToggleDayVacation = (date: string) => {
    if (!canEdit) return;

    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const nextVacationState = !currentShift.isVacation;
    const defaultStart = activeEmployee.usualStartTime || '08:00';
    const defaultEnd = activeEmployee.usualEndTime || '16:30';

    const updatedShift = {
      ...currentShift,
      isVacation: nextVacationState,
      hoursWorked: 0,
      start: defaultStart,
      end: defaultEnd
    };

    setTimeValidationError(null);
    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const clearShift = (date: string) => {
    if (!canEdit) return;
    const blankShift: Shift = {
      start: '',
      end: '',
      isVacation: false,
      hoursWorked: 0
    };
    setTimeValidationError(null);
    onUpdateShift(activeEmployee.id, date, blankShift);
  };

  const handlePreviousPeriod = () => {
    if (!onChangePeriod) return;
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

  const handleNextPeriod = () => {
    if (!onChangePeriod) return;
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

  const handleHalfChange = (half: 1 | 2) => {
    if (onChangePeriod) {
      onChangePeriod({ ...currentPeriod, half });
    }
  };

  const togglePeriodVacation = () => {
    onToggleVacationPeriod(activeEmployee.id, periodKey);
  };

  const handleCommentChange = (date: string, value: string) => {
    if (!canEdit) return;
    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const updatedShift = {
      ...currentShift,
      comment: value
    };
    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const handleVacationCommentChange = (pKey: string, commentVal: string) => {
    if (onUpdateEmployeeProfile) {
      const currentComments = activeEmployee.vacationComments || {};
      onUpdateEmployeeProfile(activeEmployee.id, {
        vacationComments: {
          ...currentComments,
          [pKey]: commentVal
        }
      });
    }
  };

  const getTodayMonday = () => {
    const today = new Date();
    const todayY = today.getFullYear();
    const todayM = String(today.getMonth() + 1).padStart(2, '0');
    const todayD = String(today.getDate()).padStart(2, '0');
    const todayStr = `${todayY}-${todayM}-${todayD}`;
    return getMondayOfDate(todayStr);
  };

  return (
    <div id="shifts-timesheet-module" className={`space-y-4 ${currentRole.type === 'employee' ? 'sm:space-y-4' : 'sm:space-y-6'}`}>
      
      {/* 1. Integrated Header, Profile & Leave Controls */}
      <div className={`bg-white rounded-2xl border border-slate-100 shadow-2xs ${currentRole.type === 'employee' ? 'py-2 px-3' : 'p-4 sm:p-5'} space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Employee Profile info */}
          <div className="flex items-center gap-3">
            <div className={`rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0 ${currentRole.type === 'employee' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'}`}>
              {getInitials(activeEmployee.englishName)}
            </div>
            <div className="min-w-0">
              <h2 className={`font-bold text-slate-800 leading-tight ${currentRole.type === 'employee' ? 'text-sm' : 'text-base'}`}>
                {activeEmployee.englishName}
                {activeEmployee.legalName && activeEmployee.legalName !== activeEmployee.englishName && (
                  <span className="text-xs font-normal text-slate-400 ml-2">({activeEmployee.legalName})</span>
                )}
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                <Clock className="w-3.5 h-3.5 text-slate-350 shrink-0" />
                <span>Usual: <strong className="text-slate-500 font-semibold">{activeEmployee.usualStartTime || '08:00'} – {activeEmployee.usualEndTime || '16:30'}</strong></span>
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          {currentRole.type !== 'employee' && (
            <div className="flex flex-wrap items-center gap-3">
              {currentRole.type === 'admin' && (
                <div className="flex items-center gap-1.5 bg-slate-50/50 border border-slate-200/40 rounded-xl px-2.5 py-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">Staff:</span>
                  <select
                    value={selectedEmpId}
                    onChange={(e) => {
                      setSelectedEmpId(e.target.value);
                      setTimeValidationError(null);
                    }}
                    className="text-xs font-bold bg-transparent border-none p-0 focus:ring-0 focus:outline-none text-slate-700 cursor-pointer"
                  >
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.englishName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Leave Status Indicator for both Roles */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className={`w-1.5 h-1.5 rounded-full ${isEmployeeVacationForPeriod ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">
                    {isEmployeeVacationForPeriod ? 'On Leave' : 'Working'}
                  </span>
                </div>
                <button
                  onClick={togglePeriodVacation}
                  disabled={!canEdit}
                  className={`px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider font-extrabold border transition-all cursor-pointer whitespace-nowrap ${
                    isEmployeeVacationForPeriod 
                      ? 'bg-amber-50 hover:bg-amber-100/50 text-amber-700 border-amber-200' 
                      : 'bg-white hover:bg-slate-50 text-slate-500 border-slate-200 shadow-3xs'
                  }`}
                >
                  {isEmployeeVacationForPeriod ? 'Cancel Leave' : 'Mark Leave'}
                </button>
              </div>
            </div>
          )}
        </div>


        {/* Leave Comments selector if on leave */}
        {isEmployeeVacationForPeriod && (
          <div className="bg-amber-50/40 border border-amber-100/80 rounded-xl p-3 flex flex-col sm:flex-row gap-2.5 items-center animate-in slide-in-from-top-1 duration-200">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 shrink-0">
              Leave Reason:
            </span>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:flex-1">
              <select
                value={getVacationSelectValue(activeEmployee.vacationComments?.[periodKey])}
                disabled={!canEdit}
                onChange={(e) => {
                  const val = e.target.value;
                  handleVacationCommentChange(periodKey, val === 'Other' ? 'Other' : val);
                }}
                className="text-xs font-bold bg-white border border-amber-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-700 w-full sm:w-48"
              >
                <option value="">Select reason...</option>
                {VACATION_REASONS.map(reason => (
                  <option key={reason} value={reason}>{reason}</option>
                ))}
                <option value="Other">Other...</option>
              </select>

              {(getVacationSelectValue(activeEmployee.vacationComments?.[periodKey]) === 'Other' || 
                (activeEmployee.vacationComments?.[periodKey] && !VACATION_REASONS.includes(activeEmployee.vacationComments?.[periodKey]))) && (
                <input
                  type="text"
                  placeholder="Provide reason details..."
                  value={activeEmployee.vacationComments?.[periodKey] === 'Other' ? '' : activeEmployee.vacationComments?.[periodKey] || ''}
                  disabled={!canEdit}
                  onChange={(e) => handleVacationCommentChange(periodKey, e.target.value || 'Other')}
                  className="text-xs font-semibold bg-white border border-amber-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-700 w-full sm:flex-1"
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Admin Totals Ribbon */}
      {currentRole.type === 'admin' && (
        <div className="hidden md:flex bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs flex-col gap-4">
          <div className="pb-2 border-b border-slate-50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Totals Summary</h3>
          </div>
          
          <div className="grid grid-cols-4 gap-4">
            <div className="p-3 bg-slate-50/50 rounded-xl">
              <span className="text-[10px] font-semibold text-slate-400 block mb-1">Regular Hours</span>
              <span className="text-lg font-bold text-slate-800 font-mono leading-none">
                {totalRegularPeriodHours.toFixed(1)}<span className="text-xs font-medium text-slate-400 ml-0.5">h</span>
              </span>
            </div>
            
            <div className="p-3 bg-emerald-50/20 rounded-xl">
              <span className="text-[10px] font-semibold text-emerald-600/80 block mb-1">Wage Hours</span>
              <span className="text-lg font-bold text-emerald-700 font-mono leading-none">
                {totalWagePeriodHours.toFixed(1)}<span className="text-xs font-medium text-emerald-600 ml-0.5">h</span>
              </span>
            </div>

            <div className="p-3 bg-slate-50/50 rounded-xl">
              <span className="text-[10px] font-semibold text-slate-400 block mb-1">Days Worked</span>
              <span className="text-lg font-bold text-slate-800 font-mono leading-none">
                {totalWorkingDays}<span className="text-xs font-medium text-slate-400 ml-0.5">d</span>
              </span>
            </div>

            <div className="p-3 bg-amber-50/20 rounded-xl">
              <span className="text-[10px] font-semibold text-amber-700/80 block mb-1">Days Off</span>
              <span className="text-lg font-bold text-amber-700 font-mono leading-none">
                {totalVacationDays}<span className="text-xs font-medium text-amber-600 ml-0.5">d</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Daily Shifts Spreadsheet Panel with integrated Pay Period controls */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-2xs">
        <div className={`bg-slate-50/60 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${currentRole.type === 'employee' ? 'px-4 py-2.5' : 'px-5 py-4'}`}>
          {/* Integrated Pay Period selector */}
          {onChangePeriod && (
            <div className="hidden md:flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
              <div className="flex items-center gap-1 bg-white border border-slate-200/60 rounded-lg p-0.5 shadow-3xs">
                <button
                  type="button"
                  onClick={handlePreviousPeriod}
                  className="p-1 hover:bg-slate-50 rounded text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
                  title="Previous Period"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                
                <span className="text-[10px] font-black uppercase text-slate-600 px-2 whitespace-nowrap">
                  {formatPeriodLabel(currentPeriod)}
                </span>

                <button
                  type="button"
                  onClick={handleNextPeriod}
                  className="p-1 hover:bg-slate-50 rounded text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
                  title="Next Period"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick 1st / 2nd half Toggle */}
              <div className="hidden md:flex items-center bg-white border border-slate-200/60 rounded-lg p-0.5 shadow-3xs">
                <button
                  type="button"
                  onClick={() => handleHalfChange(1)}
                  className={`px-2 py-1 text-[9px] font-black uppercase rounded transition-all cursor-pointer ${
                    currentPeriod.half === 1
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  1st–15th
                </button>
                <button
                  type="button"
                  onClick={() => handleHalfChange(2)}
                  className={`px-2 py-1 text-[9px] font-black uppercase rounded transition-all cursor-pointer ${
                    currentPeriod.half === 2
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  16th–End
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Validation Errors banner */}
        {timeValidationError && (
          <div className="m-4 bg-red-50 p-3 rounded-xl flex items-center gap-2 text-xs text-red-600 font-semibold animate-pulse border border-red-100">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <p>{timeValidationError}</p>
          </div>
        )}

        {isEmployeeVacationForPeriod ? (
          /* Full Period Vacation Screen */
          <div id="vacation-empty-screen" className="p-10 text-center space-y-3.5 max-w-md mx-auto">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 mx-auto">
              <Umbrella className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">On Leave</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong>{activeEmployee.englishName}</strong> is away for this period. No hours are recorded.
              </p>
            </div>
            {activeEmployee.vacationComments?.[periodKey] && (
              <div className="inline-block bg-slate-50 rounded-lg px-3 py-1.5 text-xs text-slate-500 italic">
                "{activeEmployee.vacationComments[periodKey]}"
              </div>
            )}
            {currentRole.type === 'admin' && (
              <button
                onClick={togglePeriodVacation}
                className="mt-2 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Cancel Leave
              </button>
            )}
          </div>
        ) : (
          /* Active Spreadsheet Table */
          <>
            {/* Desktop Spreadsheet */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/20 border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                    <th className="py-3 px-5">Day</th>
                    <th className="py-3 px-5 w-36">Start</th>
                    <th className="py-3 px-5 w-36">End</th>
                    <th className="py-3 px-4 text-center w-20">Regular</th>
                    <th className="py-3 px-4 text-center w-20 text-emerald-700">Wage</th>
                    <th className="py-3 px-5 w-72">Reason</th>
                    <th className="py-3 px-5 text-right w-28">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm">
                  {dates.map(date => {
                    const holidayName = getHolidayName(date);
                    const isHoliday = !!holidayName;
                    const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
                    const isDayVacation = shift.isVacation || isHoliday;

                    const displayStart = shift.start || activeEmployee.usualStartTime || '08:00';
                    const displayEnd = shift.end || activeEmployee.usualEndTime || '16:30';

                    const regHr = isDayVacation ? 0 : calculateRegularHours(displayStart, displayEnd, shift.intervals);
                    const wageHr = isDayVacation ? 0 : calculateWageHours(displayStart, displayEnd, shift.intervals);

                    // Check if shift actually differs from default settings
                    const isModified = isDayVacation || 
                      (shift.start !== undefined && shift.start !== "" && shift.start !== (activeEmployee.usualStartTime || '08:00')) || 
                      (shift.end !== undefined && shift.end !== "" && shift.end !== (activeEmployee.usualEndTime || '16:30')) ||
                      (shift.intervals !== undefined && shift.intervals.length > 1);

                    return (
                      <tr 
                        key={date} 
                        className={`hover:bg-slate-50/20 transition-colors ${
                          isDayVacation ? 'bg-amber-50/10 text-amber-900' : 'text-slate-600'
                        }`}
                      >
                        {/* Day Info */}
                        <td className="py-3 px-5 font-bold text-slate-700 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`w-1 h-5 rounded-full shrink-0 ${
                              isDayVacation ? 'bg-amber-400' : isModified ? 'bg-indigo-400' : 'bg-slate-200'
                            }`}></span>
                            <div>
                              <span className="font-semibold text-slate-800">
                                {formatDateLabel(date)}
                              </span>
                              {isDayVacation && (
                                <span className="text-[9px] font-semibold text-amber-600 block leading-none mt-0.5">Day Off</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Start & End Inputs / Multiple Shifts Intervals */}
                        {shift.intervals && shift.intervals.length > 0 ? (
                          <td colSpan={2} className="py-3 px-5">
                            {isDayVacation ? (
                              <span className="text-amber-600 text-[10px] font-bold bg-amber-50 px-2.5 py-1.5 rounded border border-amber-100/50 block text-center w-56">Away</span>
                            ) : (
                              <div className="space-y-1.5 py-1 max-w-[280px]">
                                {shift.intervals.map((inv, idx) => (
                                  <div key={inv.id || idx} className="flex items-center gap-1.5 animate-in fade-in duration-100">
                                    <input
                                      type="time"
                                      step="300"
                                      value={inv.start}
                                      disabled={!canEdit}
                                      onChange={(e) => handleIntervalTimeChange(date, inv.id, 'start', e.target.value)}
                                      className="px-2 py-1 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-[11px] font-semibold text-center bg-slate-50/50 hover:bg-slate-50 transition-all w-24 outline-none text-slate-700"
                                    />
                                    <span className="text-slate-400 font-medium text-[10px] shrink-0">to</span>
                                    <input
                                      type="time"
                                      step="300"
                                      value={inv.end}
                                      disabled={!canEdit}
                                      onChange={(e) => handleIntervalTimeChange(date, inv.id, 'end', e.target.value)}
                                      className="px-2 py-1 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-[11px] font-semibold text-center bg-slate-50/50 hover:bg-slate-50 transition-all w-24 outline-none text-slate-700"
                                    />
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveInterval(date, inv.id)}
                                        className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                                        title="Remove shift segment"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ))}
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => handleAddInterval(date)}
                                    className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 hover:text-blue-700 flex items-center gap-0.5 mt-1 transition-all cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" /> Add Shift Segment
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        ) : (
                          <>
                            {/* Start Input */}
                            <td className="py-3 px-5 w-36">
                              {isDayVacation ? (
                                <span className="text-amber-600 text-[10px] font-bold bg-amber-50 px-2.5 py-1.5 rounded border border-amber-100/50 block text-center w-28">
                                  {holidayName || 'Away'}
                                </span>
                              ) : (
                                <input
                                  type="time"
                                  step="300"
                                  value={shift.start || activeEmployee.usualStartTime || '08:00'}
                                  disabled={!canEdit}
                                  onChange={(e) => handleTimeChange(date, 'start', e.target.value)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-xs font-semibold text-center bg-slate-50/50 hover:bg-slate-50 transition-all w-28 outline-none text-slate-700"
                                />
                              )}
                            </td>

                            {/* End Input */}
                            <td className="py-3 px-5 w-36">
                              {isDayVacation ? (
                                <span className="text-amber-600 text-[10px] font-bold bg-amber-50 px-2.5 py-1.5 rounded border border-amber-100/50 block text-center w-28">Away</span>
                              ) : (
                                <div className="flex flex-col items-start">
                                  <input
                                    type="time"
                                    step="300"
                                    value={shift.end || activeEmployee.usualEndTime || '16:30'}
                                    disabled={!canEdit}
                                    onChange={(e) => handleTimeChange(date, 'end', e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-xs font-semibold text-center bg-slate-50/50 hover:bg-slate-50 transition-all w-28 outline-none text-slate-700"
                                  />
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => handleAddInterval(date)}
                                      className="text-[9px] font-black uppercase tracking-wider text-blue-600 hover:text-blue-700 flex items-center gap-0.5 mt-1 transition-all cursor-pointer"
                                      title="Convert to multiple shifts"
                                    >
                                      <Plus className="w-2.5 h-2.5" /> Add Shift
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          </>
                        )}

                        {/* Regular Hours compiled */}
                        <td className="py-3 px-4 text-center">
                          {isDayVacation ? (
                            <span className="font-semibold text-slate-400 text-[10px]">0.0</span>
                          ) : regHr > 0 ? (
                            <span className="font-semibold text-slate-800 text-xs font-mono">{regHr.toFixed(1)}h</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Wage Hours compiled */}
                        <td className="py-3 px-4 text-center">
                          {isDayVacation ? (
                            <span className="font-semibold text-slate-400 text-[10px]">0.0</span>
                          ) : wageHr > 0 ? (
                            <span className="font-semibold text-emerald-600 text-xs font-mono">{wageHr.toFixed(1)}h</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Reason select / comment details */}
                        <td className="py-3 px-5 w-72 max-w-[288px]">
                          {isModified ? (
                            <div className="space-y-1 w-full text-left">
                              <select
                                value={getReasonSelectValue(shift.comment)}
                                disabled={!canEdit}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  handleCommentChange(date, val === 'Other' ? (shift.comment && !PRESET_REASONS.includes(shift.comment) ? shift.comment : 'Other') : val);
                                }}
                                className="px-2 py-1 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-[11px] font-medium bg-slate-50/30 text-slate-700 outline-none w-full cursor-pointer transition-all"
                              >
                                <option value="">Select reason...</option>
                                {PRESET_REASONS.map(reason => (
                                  <option key={reason} value={reason}>{reason}</option>
                                ))}
                                <option value="Other">Other...</option>
                              </select>
                              {getReasonSelectValue(shift.comment) === 'Other' && (
                                <input
                                  type="text"
                                  placeholder="Specify reason..."
                                  value={shift.comment === 'Other' ? '' : shift.comment || ''}
                                  disabled={!canEdit}
                                  onChange={(e) => handleCommentChange(date, e.target.value || 'Other')}
                                  className="px-2 py-1 rounded-lg border border-slate-150 focus:border-blue-500 focus:bg-white text-[11px] font-medium text-slate-700 bg-slate-50/30 w-full outline-none mt-1"
                                />
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-350 text-[10px]">Standard</span>
                          )}
                        </td>

                        {/* Row Actions column */}
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {canEdit ? (
                              <>
                                <button
                                  onClick={() => handleToggleDayVacation(date)}
                                  className={`p-1 rounded-lg border transition-all cursor-pointer ${
                                    isDayVacation 
                                      ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                      : 'bg-white hover:bg-slate-50 text-slate-400 border-slate-150 hover:border-slate-250'
                                  } h-7 w-7 flex items-center justify-center`}
                                  title={isDayVacation ? "Cancel Absence / Day Off" : "Set Day Off / Absent"}
                                >
                                  <Umbrella className="w-3.5 h-3.5" />
                                </button>

                                {(shift.start || shift.end || isDayVacation) && (
                                  <button
                                    onClick={() => clearShift(date)}
                                    className="px-2 py-1 bg-slate-50 hover:bg-red-50 hover:text-red-600 text-slate-400 rounded-lg text-[10px] font-semibold border border-slate-150 hover:border-red-100 transition-all cursor-pointer h-7 flex items-center justify-center"
                                    title="Reset to default shift"
                                  >
                                    Reset
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-slate-300 p-1">
                                <Lock className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Week Navigator Card */}
            <div className="block md:hidden bg-slate-50/55 border-b border-slate-100 px-3">
              <div className="flex items-center justify-between bg-white border border-slate-200/60 rounded-xl p-1.5 shadow-3xs">
                <button
                  type="button"
                  onClick={handlePrevWeek}
                  className="p-2 hover:bg-slate-50 active:scale-95 rounded-lg text-slate-500 hover:text-slate-800 transition-all cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-100"
                  title="Previous Week"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <div className="text-center flex items-center justify-center gap-2">
                  <span className="text-sm font-black text-slate-700 tracking-wide block uppercase">
                    {selectedWeekMonday ? formatWeekLabel(selectedWeekMonday) : 'Select Week'}
                  </span>
                  <button
                    type="button"
                    onClick={handleGoToCurrentWeek}
                    className={`p-2 rounded-lg transition-all cursor-pointer ${
                      selectedWeekMonday === getTodayMonday()
                        ? 'text-blue-600 hover:bg-blue-50'
                        : 'text-amber-600 hover:bg-amber-50'
                    }`}
                    title="Go to This Week"
                  >
                    <Calendar className="w-5 h-5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleNextWeek}
                  className="p-2 hover:bg-slate-50 active:scale-95 rounded-lg text-slate-500 hover:text-slate-800 transition-all cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-100"
                  title="Next Week"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mobile Cards List representation (Single Week at a time) */}
            <div className="block md:hidden divide-y divide-slate-100 bg-white">
              {mobileDates.map(date => {
                const holidayName = getHolidayName(date);
                const isHoliday = !!holidayName;
                const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
                const isDayVacation = shift.isVacation || isHoliday;

                const displayStart = shift.start || activeEmployee.usualStartTime || '08:00';
                const displayEnd = shift.end || activeEmployee.usualEndTime || '16:30';

                const regHr = isDayVacation ? 0 : calculateRegularHours(displayStart, displayEnd, shift.intervals);
                const wageHr = isDayVacation ? 0 : calculateWageHours(displayStart, displayEnd, shift.intervals);

                const isExpanded = expandedDate === date;
                const isModified = isDayVacation || 
                  (shift.start !== undefined && shift.start !== "" && shift.start !== (activeEmployee.usualStartTime || '08:00')) || 
                  (shift.end !== undefined && shift.end !== "" && shift.end !== (activeEmployee.usualEndTime || '16:30')) ||
                  (shift.intervals !== undefined && shift.intervals.length > 1);

                return (
                  <div key={date} className={isDayVacation ? 'bg-amber-50/5' : 'bg-white'}>
                    <div 
                      onClick={() => setExpandedDate(isExpanded ? null : date)}
                      className={`flex items-center justify-between p-4 hover:bg-slate-50/30 cursor-pointer select-none ${
                        isExpanded ? 'bg-slate-50/20 border-b border-slate-50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className={`w-1 h-4 rounded-full shrink-0 ${
                          isDayVacation ? 'bg-amber-400' : isModified ? 'bg-indigo-400' : 'bg-slate-200'
                        }`}></span>
                        
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-slate-800 text-sm block">
                            {formatDateLabel(date)}
                          </span>
                          <span className="text-xs text-slate-400 font-medium block mt-1">
                            {isDayVacation ? (
                              <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] border border-amber-100/20">
                                {holidayName || 'Day Off'}
                              </span>
                            ) : (
                              <span>
                                {shift?.intervals && shift.intervals.length > 0 
                                  ? shift.intervals.map(inv => `${inv.start}–${inv.end}`).join(', ')
                                  : `${displayStart} – ${displayEnd}`}
                                {isModified && <span className="text-indigo-600 font-bold ml-1.5">(Custom)</span>}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-slate-400">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 bg-slate-50/30 border-b border-slate-50 space-y-3.5 animate-in slide-in-from-top duration-150">
                        {!isDayVacation ? (
                          shift.intervals && shift.intervals.length > 0 ? (
                            <div className="space-y-3">
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Shifts</label>
                              {shift.intervals.map((inv, idx) => (
                                <div key={inv.id || idx} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-100 shadow-3xs">
                                  <div className="flex-1 grid grid-cols-2 gap-2">
                                    <input
                                      type="time"
                                      step="300"
                                      value={inv.start}
                                      disabled={!canEdit}
                                      onChange={(e) => handleIntervalTimeChange(date, inv.id, 'start', e.target.value)}
                                      className="h-8 px-2 rounded-lg border border-slate-150 text-center text-xs font-semibold focus:outline-none text-slate-700 bg-slate-50/50"
                                    />
                                    <input
                                      type="time"
                                      step="300"
                                      value={inv.end}
                                      disabled={!canEdit}
                                      onChange={(e) => handleIntervalTimeChange(date, inv.id, 'end', e.target.value)}
                                      className="h-8 px-2 rounded-lg border border-slate-150 text-center text-xs font-semibold focus:outline-none text-slate-700 bg-slate-50/50"
                                    />
                                  </div>
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveInterval(date, inv.id)}
                                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleAddInterval(date)}
                                  className="w-full py-2 bg-blue-50 hover:bg-blue-100/70 text-blue-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border border-transparent"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Add Shift Segment
                                </button>
                              )}
                            </div>
                          ) : (
                            <div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[9px] font-semibold text-slate-400 uppercase mb-1 tracking-wider">Start Shift</label>
                                  <input
                                    type="time"
                                    step="300"
                                    value={shift.start || activeEmployee.usualStartTime || '08:00'}
                                    disabled={!canEdit}
                                    onChange={(e) => handleTimeChange(date, 'start', e.target.value)}
                                    className="w-full h-9 px-2 rounded-lg border border-slate-150 bg-white font-semibold text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[9px] font-semibold text-slate-400 uppercase mb-1 tracking-wider">End Shift</label>
                                  <input
                                    type="time"
                                    step="300"
                                    value={shift.end || activeEmployee.usualEndTime || '16:30'}
                                    disabled={!canEdit}
                                    onChange={(e) => handleTimeChange(date, 'end', e.target.value)}
                                    className="w-full h-9 px-2 rounded-lg border border-slate-150 bg-white font-semibold text-center text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700"
                                  />
                                </div>
                              </div>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => handleAddInterval(date)}
                                  className="mt-2.5 w-full py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 rounded-lg text-xs font-bold border border-slate-150/60 hover:border-blue-100 transition-all flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Convert to Multiple Shifts
                                </button>
                              )}
                            </div>
                          )
                        ) : (
                          <div className="bg-amber-50/20 border border-amber-100/30 rounded-lg p-2.5 text-center text-amber-850 text-xs font-semibold flex items-center justify-center gap-1.5">
                            <Umbrella className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            Rest Day / Absent
                          </div>
                        )}

                        {isModified ? (
                          <div className="space-y-1.5 text-left">
                            <label className="block text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Reason</label>
                            <select
                              value={getReasonSelectValue(shift.comment)}
                              disabled={!canEdit}
                              onChange={(e) => {
                                const val = e.target.value;
                                handleCommentChange(date, val === 'Other' ? (shift.comment && !PRESET_REASONS.includes(shift.comment) ? shift.comment : 'Other') : val);
                              }}
                              className="w-full h-9 px-2 rounded-lg border border-slate-150 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              <option value="">Select reason...</option>
                              {PRESET_REASONS.map(reason => (
                                <option key={reason} value={reason}>{reason}</option>
                              ))}
                              <option value="Other">Other...</option>
                            </select>
                            {getReasonSelectValue(shift.comment) === 'Other' && (
                              <input
                                type="text"
                                placeholder="Specify reason..."
                                value={shift.comment === 'Other' ? '' : shift.comment || ''}
                                disabled={!canEdit}
                                onChange={(e) => handleCommentChange(date, e.target.value || 'Other')}
                                className="w-full h-9 px-2 rounded-lg border border-slate-150 text-xs font-medium text-slate-700 bg-white mt-1"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 italic text-center py-1.5 bg-slate-50/40 rounded-lg">
                            Standard Schedule
                          </div>
                        )}

                        {canEdit && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => handleToggleDayVacation(date)}
                              className={`flex-1 flex items-center justify-center gap-1 h-9 rounded-lg text-xs font-semibold border transition-all ${
                                isDayVacation 
                                  ? 'bg-amber-50 text-amber-800 border-amber-200' 
                                  : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                              }`}
                            >
                              <Umbrella className="w-3.5 h-3.5 shrink-0" />
                              {isDayVacation ? "Set Working" : "Set Day Off"}
                            </button>
                            {(shift.start || shift.end || isDayVacation) && (
                              <button
                                type="button"
                                onClick={() => clearShift(date)}
                                className="px-4 h-9 bg-slate-50 hover:bg-red-50 hover:text-red-600 text-slate-400 rounded-lg text-xs font-semibold border border-slate-150 hover:border-red-100 transition-all"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
