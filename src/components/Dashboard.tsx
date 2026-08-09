import React from 'react';
import { Employee, PayPeriod, UserRole } from '../types';
import { 
  getDatesInPeriod, 
  getPeriodKey, 
  calculateRegularHours, 
  calculateWageHours,
  formatDateLabel,
  formatPeriodLabel,
  calculateHours
} from '../utils/dateHelpers';
import { getInitials } from '../utils/uiHelpers';
import { 
  Clock, 
  Users, 
  Umbrella, 
  UserCheck, 
  Calendar, 
  Sun, 
  ArrowRight, 
  CheckCircle, 
  CalendarDays,
  Coffee,
  AlertCircle
} from 'lucide-react';

interface DashboardProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole?: UserRole;
  onNavigate?: (tab: 'shifts' | 'staff' | 'summary' | 'dashboard' | 'settings') => void;
  onUpdateShift?: (employeeId: string, date: string, shift: { start: string; end: string; isVacation: boolean; hoursWorked: number }) => void;
  onToggleVacationPeriod?: (employeeId: string, periodKey: string) => void;
}

// Helper to get Monday of a date
const getMondayOfDate = (dateStr: string): string => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const dateVal = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${dateVal}`;
};

// Helper to get 5 work days of a week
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

// Helper to format short day names
const getShortDayName = (dateStr: string): string => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const d = new Date(dateStr + 'T00:00:00');
  return days[d.getDay()];
};

export const Dashboard: React.FC<DashboardProps> = ({
  employees,
  currentPeriod,
  currentRole,
  onNavigate,
  onUpdateShift,
}) => {
  const dates = getDatesInPeriod(currentPeriod);
  const periodKey = getPeriodKey(currentPeriod);

  const isEmployee = currentRole?.type === 'employee';
  const activeEmployee = isEmployee 
    ? employees.find(emp => emp.id === currentRole.employeeId)
    : null;

  // Formatted date string in YYYY-MM-DD
  const todayStr = new Date().toISOString().slice(0, 10);

  if (isEmployee && activeEmployee) {
    const isAway = activeEmployee.vacationPeriods.includes(periodKey);
    let totalRegularHours = 0;
    let totalWageHours = 0;
    let workingDays = 0;
    let vacationDays = 0;

    if (!isAway) {
      dates.forEach(date => {
        const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
        if (shift.isVacation) {
          vacationDays++;
        } else {
          workingDays++;
          const start = shift.start || activeEmployee.usualStartTime || '08:00';
          const end = shift.end || activeEmployee.usualEndTime || '16:30';
          totalRegularHours += calculateRegularHours(start, end, shift.intervals);
          totalWageHours += calculateWageHours(start, end, shift.intervals);
        }
      });
    }

    // Determine target date to show current work week schedule (always the actual current calendar week, independent of active shifts pay period)
    const targetWeekDate = todayStr;
    const mondayOfCurrentWeek = getMondayOfDate(targetWeekDate);
    const currentWeekDays = getWorkWeekDays(mondayOfCurrentWeek);

    // Find the date to highlight: ONLY the next upcoming workday (>= todayStr) in the week
    let highlightedDate = '';
    const upcomingWorkday = currentWeekDays.find(date => {
      if (date < todayStr) return false;
      const s = activeEmployee.shifts[date];
      const isVacation = isAway || (s && s.isVacation);
      return !isVacation;
    });

    if (upcomingWorkday) {
      highlightedDate = upcomingWorkday;
    }

    // Get today's shift details
    const todayShift = activeEmployee.shifts[todayStr];
    const isTodayOff = isAway || (todayShift && todayShift.isVacation);
    const todayStart = todayShift?.start || activeEmployee.usualStartTime || '08:00';
    const todayEnd = todayShift?.end || activeEmployee.usualEndTime || '16:30';

    const defaultStart = activeEmployee.usualStartTime || '08:00';
    const defaultEnd = activeEmployee.usualEndTime || '16:30';

    // Useful function: Quick toggle for today's rest day / work status
    const handleQuickToggleToday = () => {
      if (!onUpdateShift) return;
      if (isTodayOff) {
        // Switch to working (reset to default usual hours)
        onUpdateShift(activeEmployee.id, todayStr, {
          start: defaultStart,
          end: defaultEnd,
          isVacation: false,
          hoursWorked: calculateHours(defaultStart, defaultEnd, true)
        });
      } else {
        // Switch to rest/vacation day
        onUpdateShift(activeEmployee.id, todayStr, {
          start: defaultStart,
          end: defaultEnd,
          isVacation: true,
          hoursWorked: 0
        });
      }
    };

    return (
      <div className="space-y-5 max-w-md mx-auto">
        {/* Simple & Elegant Welcome Greeting */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-base shrink-0">
              {getInitials(activeEmployee.englishName)}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-800 leading-none">Hi, {activeEmployee.englishName}</h2>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mt-1">{activeEmployee.role}</span>
            </div>
          </div>
          <div className="bg-blue-50/50 border border-blue-100/50 px-2 py-0.5 rounded text-[9px] font-bold text-blue-600">
            {formatPeriodLabel(currentPeriod)}
          </div>
        </div>

        {/* Clean, Non-Crowded Statistics Strip */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block leading-none">Worked Hours</span>
              <span className="text-base font-black text-slate-800 block mt-0.5">{totalRegularHours.toFixed(1)} hrs</span>
            </div>
          </div>
          
          <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block leading-none">Days On Duty</span>
              <span className="text-base font-black text-slate-800 block mt-0.5">{workingDays} days</span>
            </div>
          </div>
        </div>

        {/* Weekly Timeline - Vertical, minimal and non-crowded */}
        <div className="bg-white border border-slate-100 rounded-xl shadow-3xs overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-blue-500" />
              <h3 className="text-xs font-bold text-slate-700">Weekly Summary (Mon–Fri)</h3>
            </div>
            <span className="text-[7px] font-black text-slate-400 uppercase tracking-wider">Schedule</span>
          </div>
          
          <div className="divide-y divide-slate-100">
            {currentWeekDays.map(date => {
              const isToday = date === todayStr;
              const isHighlighted = date === highlightedDate;
              const shift = activeEmployee.shifts[date];
              const isDayVacation = isAway || (shift && shift.isVacation);
              
              const start = shift?.start || activeEmployee.usualStartTime || '08:00';
              const end = shift?.end || activeEmployee.usualEndTime || '16:30';

              let rowClass = "px-3.5 py-2.5 flex items-center justify-between transition-all ";
              if (isHighlighted) {
                rowClass += "bg-indigo-50/45 border-l-4 border-indigo-500 pl-2.5";
              } else {
                rowClass += "hover:bg-slate-50/50";
              }

              return (
                <div key={date} className={rowClass}>
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2 h-2 rounded-full ${
                      isHighlighted
                        ? 'bg-indigo-500 ring-4 ring-indigo-100'
                        : isToday
                        ? 'bg-blue-500'
                        : isDayVacation 
                        ? 'bg-amber-400' 
                        : 'bg-slate-200'
                    }`}></span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-semibold ${
                          isHighlighted
                            ? 'text-indigo-700 font-extrabold'
                            : isToday 
                            ? 'text-blue-700 font-bold'
                            : 'text-slate-700'
                        }`}>
                          {getShortDayName(date)}, {formatDateLabel(date).split(', ')[1]}
                        </span>
                        {isHighlighted && (
                          <span className="text-[8px] font-black px-1 rounded uppercase tracking-wider leading-none py-0.5 bg-indigo-100 text-indigo-800">
                            Upcoming
                          </span>
                        )}
                        {!isHighlighted && isToday && (
                          <span className="text-[8px] font-black px-1 rounded uppercase tracking-wider leading-none py-0.5 bg-blue-100 text-blue-800">
                            Today
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {isDayVacation ? (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100/20">Day Off</span>
                    ) : (
                      <span className={`text-xs font-semibold font-mono ${
                        isHighlighted
                          ? 'text-indigo-700 font-bold'
                          : isToday 
                          ? 'text-blue-700 font-bold'
                          : 'text-slate-600'
                      }`}>
                        {start} – {end}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>


      </div>
    );
  }

  // Admin View (Default)
  let totalRegularHoursAll = 0;
  let totalWageHoursAll = 0;
  let activeCount = 0;
  let vacationCount = 0;

  employees.forEach(emp => {
    const isAway = emp.vacationPeriods.includes(periodKey);
    if (isAway) {
      vacationCount++;
    } else {
      activeCount++;
      dates.forEach(date => {
        const shift = emp.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
        if (!shift.isVacation) {
          const start = shift.start || emp.usualStartTime || '08:00';
          const end = shift.end || emp.usualEndTime || '16:30';
          totalRegularHoursAll += calculateRegularHours(start, end, shift.intervals);
          totalWageHoursAll += calculateWageHours(start, end, shift.intervals);
        }
      });
    }
  });

  // Determine roster display date
  let displayDate = todayStr;
  if (!dates.includes(displayDate)) {
    displayDate = dates[0] || '2026-07-16';
  }

  return (
    <div className="space-y-4 w-full mx-auto">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 font-display">Dashboard</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Owner / Administrator Portal</p>
        </div>
        <div className="bg-slate-50 border border-slate-200/50 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-slate-500 self-start sm:self-auto">
          Period: {formatPeriodLabel(currentPeriod)}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Regular Hours */}
        <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
          <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-400 uppercase block mb-0.5 leading-none">Regular Hours</span>
            <span className="text-base font-extrabold text-slate-800 block truncate">
              {totalRegularHoursAll.toFixed(1)} hrs
            </span>
          </div>
        </div>

        {/* Total Wage Hours */}
        <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
          <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-400 uppercase block mb-0.5 leading-none">Wage Hours</span>
            <span className="text-base font-extrabold text-slate-800 block truncate">
              {totalWageHoursAll.toFixed(1)} hrs
            </span>
          </div>
        </div>

        {/* Active Staff */}
        <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
          <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-400 uppercase block mb-0.5 leading-none">Active Staff</span>
            <span className="text-base font-extrabold text-slate-800 block truncate">
              {activeCount} / {employees.length}
            </span>
          </div>
        </div>

        {/* Staff Away */}
        <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-3xs flex items-center gap-2.5">
          <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg shrink-0">
            <Umbrella className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-400 uppercase block mb-0.5 leading-none">Staff Away</span>
            <span className="text-base font-extrabold text-slate-800 block truncate">
              {vacationCount}
            </span>
          </div>
        </div>
      </div>

      {/* Staff Roster for the day */}
      <div className="bg-white border border-slate-100 rounded-xl shadow-3xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {employees.map(emp => {
            const isEmpAway = emp.vacationPeriods.includes(periodKey);
            const shift = emp.shifts[displayDate];
            const isDayVacation = isEmpAway || (shift && shift.isVacation);
            
            const displayStart = shift?.start || emp.usualStartTime || '08:00';
            const displayEnd = shift?.end || emp.usualEndTime || '16:30';
            
            return (
              <div key={emp.id} className="px-3.5 py-2.5 flex items-center justify-between hover:bg-slate-50/10 transition-all">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 border border-blue-100/50 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {getInitials(emp.englishName)}
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-800 block leading-tight">{emp.englishName}</span>
                  </div>
                </div>
                
                <div className="text-right">
                  {isDayVacation ? (
                    <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100/25">Day Off</span>
                  ) : (
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-700 block font-mono">
                        {shift?.intervals && shift.intervals.length > 0 
                          ? shift.intervals.map(inv => `${inv.start}–${inv.end}`).join(', ')
                          : `${displayStart} – ${displayEnd}`}
                      </span>
                      <span className="text-[8px] font-semibold text-slate-400 block">
                        {calculateRegularHours(displayStart, displayEnd, shift?.intervals).toFixed(1)} hrs
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
