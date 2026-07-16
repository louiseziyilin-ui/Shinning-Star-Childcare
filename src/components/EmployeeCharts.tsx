/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Employee, PayPeriod, UserRole, Shift } from '../types';
import { 
  getDatesInPeriod, 
  formatDateLabel, 
  isWeekend, 
  calculateHours,
  calculateRegularHours,
  calculateWageHours,
  getPeriodKey,
  formatPeriodLabel
} from '../utils/dateHelpers';
import { 
  Clock, 
  User, 
  Lock, 
  Check, 
  FileEdit, 
  Calendar, 
  Umbrella, 
  Sparkles,
  AlertTriangle,
  Plus,
  UserCheck,
  UserPlus
} from 'lucide-react';

interface EmployeeChartsProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole: UserRole;
  onUpdateShift: (employeeId: string, date: string, shift: Shift) => void;
  onToggleVacationPeriod: (employeeId: string, periodKey: string) => void;
  onAddEmployee?: (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string }) => void;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
}

export const EmployeeCharts: React.FC<EmployeeChartsProps> = ({
  employees,
  currentPeriod,
  currentRole,
  onUpdateShift,
  onToggleVacationPeriod,
  onAddEmployee,
  onUpdateEmployeeProfile
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');

  // Lock selected employee if acting as employee
  useEffect(() => {
    if (currentRole.type === 'employee') {
      setSelectedEmpId(currentRole.employeeId);
    } else if (!selectedEmpId && employees.length > 0) {
      setSelectedEmpId(employees[0].id);
    }
  }, [currentRole, employees]);

  const activeEmployee = employees.find(emp => emp.id === selectedEmpId) || employees[0];

  // Forms states for Admin features
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLegalName, setNewLegalName] = useState('');
  const [newEnglishName, setNewEnglishName] = useState('');
  const [newUsualStart, setNewUsualStart] = useState('08:00');
  const [newUsualEnd, setNewUsualEnd] = useState('16:30');

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editLegalName, setEditLegalName] = useState('');
  const [editEnglishName, setEditEnglishName] = useState('');
  const [editUsualStart, setEditUsualStart] = useState('');
  const [editUsualEnd, setEditUsualEnd] = useState('');

  // Initialize edit profile form when active employee changes or edit mode toggled
  useEffect(() => {
    if (activeEmployee) {
      setEditLegalName(activeEmployee.legalName);
      setEditEnglishName(activeEmployee.englishName);
      setEditUsualStart(activeEmployee.usualStartTime || '08:00');
      setEditUsualEnd(activeEmployee.usualEndTime || '16:30');
    }
  }, [activeEmployee, isEditingProfile]);

  if (!activeEmployee) return <div className="p-4 text-slate-500">No staff found.</div>;

  const dates = getDatesInPeriod(currentPeriod);
  const periodKey = getPeriodKey(currentPeriod);
  const isEmployeeVacationForPeriod = activeEmployee.vacationPeriods.includes(periodKey);

  // Check if current logged-in user can edit this employee's schedule
  const canEdit = currentRole.type === 'admin' || 
                  (currentRole.type === 'employee' && currentRole.employeeId === activeEmployee.id);

  // Calculate stats for active period
  let totalRegularPeriodHours = 0;
  let totalWagePeriodHours = 0;
  let totalWorkingDays = 0;
  let totalVacationDays = 0;

  dates.forEach(date => {
    const shift = activeEmployee.shifts[date];
    if (shift) {
      if (shift.isVacation) {
        totalVacationDays++;
      } else if (shift.start && shift.end) {
        totalWorkingDays++;
        totalRegularPeriodHours += calculateRegularHours(shift.start, shift.end);
        totalWagePeriodHours += calculateWageHours(shift.start, shift.end);
      }
    }
  });

  const handleTimeChange = (date: string, field: 'start' | 'end', value: string) => {
    if (!canEdit) return;

    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const updatedShift = { ...currentShift };
    
    if (field === 'start') {
      updatedShift.start = value;
    } else {
      updatedShift.end = value;
    }

    // Automatically calculate hours worked
    if (updatedShift.start && updatedShift.end) {
      updatedShift.hoursWorked = calculateHours(updatedShift.start, updatedShift.end, true);
    } else {
      updatedShift.hoursWorked = 0;
    }

    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const handleToggleDayVacation = (date: string) => {
    if (!canEdit) return;

    const currentShift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
    const updatedShift = {
      ...currentShift,
      isVacation: !currentShift.isVacation,
      hoursWorked: 0
    };

    onUpdateShift(activeEmployee.id, date, updatedShift);
  };

  const applyStandardShift = (date: string) => {
    if (!canEdit) return;
    const start = activeEmployee.usualStartTime || '08:00';
    const end = activeEmployee.usualEndTime || '16:30';
    const standardShift: Shift = {
      start,
      end,
      isVacation: false,
      hoursWorked: calculateHours(start, end, true)
    };
    onUpdateShift(activeEmployee.id, date, standardShift);
  };

  const clearShift = (date: string) => {
    if (!canEdit) return;
    const blankShift: Shift = {
      start: '',
      end: '',
      isVacation: false,
      hoursWorked: 0
    };
    onUpdateShift(activeEmployee.id, date, blankShift);
  };

  const togglePeriodVacation = () => {
    if (currentRole.type !== 'admin') {
      alert('Only administrators can approve vacation status for an entire period.');
      return;
    }
    onToggleVacationPeriod(activeEmployee.id, periodKey);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLegalName.trim() || !editEnglishName.trim()) {
      alert('Please enter both Legal and English names.');
      return;
    }
    if (onUpdateEmployeeProfile) {
      onUpdateEmployeeProfile(activeEmployee.id, {
        legalName: editLegalName.trim(),
        englishName: editEnglishName.trim(),
        usualStartTime: editUsualStart,
        usualEndTime: editUsualEnd
      });
      setIsEditingProfile(false);
      alert('Profile details updated successfully!');
    }
  };

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLegalName.trim() || !newEnglishName.trim()) {
      alert('Please fill out both Legal and English names.');
      return;
    }
    if (onAddEmployee) {
      onAddEmployee({
        legalName: newLegalName.trim(),
        englishName: newEnglishName.trim(),
        usualStartTime: newUsualStart,
        usualEndTime: newUsualEnd,
        avatar: '👤'
      });
      setNewLegalName('');
      setNewEnglishName('');
      setNewUsualStart('08:00');
      setNewUsualEnd('16:30');
      setShowAddForm(false);
      alert('New staff member added successfully!');
    }
  };

  return (
    <div id="employee-charts-view" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar: Staff Selector & Profile Card */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Quick Selector (Owner Only) */}
        {currentRole.type === 'admin' && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="staff-profile-select" className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Select Staff Member
              </label>
              
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Staff
              </button>
            </div>

            {showAddForm && (
              <form onSubmit={handleAddStaffSubmit} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <UserPlus className="w-3.5 h-3.5 text-blue-500" /> New Staff Member
                </h4>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Legal Name</label>
                  <input
                    type="text"
                    required
                    value={newLegalName}
                    onChange={(e) => setNewLegalName(e.target.value)}
                    className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Sheng-Yi Lin"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">English Name</label>
                  <input
                    type="text"
                    required
                    value={newEnglishName}
                    onChange={(e) => setNewEnglishName(e.target.value)}
                    className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Louise Lin"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">Usual Start</label>
                    <input
                      type="time"
                      value={newUsualStart}
                      onChange={(e) => setNewUsualStart(e.target.value)}
                      className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">Usual End</label>
                    <input
                      type="time"
                      value={newUsualEnd}
                      onChange={(e) => setNewUsualEnd(e.target.value)}
                      className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-[10px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer"
                  >
                    Add Staff
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-2" id="staff-profile-select">
              {employees.map(emp => {
                const isSelected = emp.id === selectedEmpId;
                const hasVacation = emp.vacationPeriods.includes(periodKey);
                return (
                  <button
                    key={emp.id}
                    onClick={() => {
                      setSelectedEmpId(emp.id);
                      setIsEditingProfile(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-200 text-blue-900 shadow-xs ring-1 ring-blue-100/50'
                        : 'border-slate-100 bg-slate-50/30 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl filter drop-shadow-xs">{emp.avatar}</span>
                      <div className="text-left">
                        <h4 className="font-bold text-slate-800 text-sm">
                          {emp.englishName}
                        </h4>
                        <p className="text-xs text-slate-400 font-medium leading-tight">
                          {emp.legalName}
                        </p>
                      </div>
                    </div>
                    {hasVacation && (
                      <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                        Vacation
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
          <div className="absolute -top-3 -right-3 p-4">
            <span className="text-6xl font-black text-slate-50 select-none tracking-tighter">STAFF</span>
          </div>

          {!isEditingProfile ? (
            <>
              <div className="flex items-center gap-4 border-b border-slate-100 pb-5 relative">
                <span className="text-4xl p-2.5 bg-slate-50 rounded-xl border border-slate-200 shadow-xs">
                  {activeEmployee.avatar}
                </span>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Staff Profile
                  </span>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-1.5 font-display">
                    {activeEmployee.englishName}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Legal: {activeEmployee.legalName}
                  </p>
                </div>
              </div>

              <div className="py-4 border-b border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-medium">Usual Shift:</span>
                  <span className="font-bold text-slate-700">
                    {activeEmployee.usualStartTime || '08:00'} – {activeEmployee.usualEndTime || '16:30'}
                  </span>
                </div>
                
                {currentRole.type === 'admin' && (
                  <button
                    onClick={() => setIsEditingProfile(true)}
                    className="w-full mt-2 py-1.5 border border-slate-200 hover:border-blue-200 hover:bg-blue-50/30 text-blue-600 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                  >
                    <FileEdit className="w-3.5 h-3.5" /> Edit Profile & Default Shift
                  </button>
                )}
              </div>
            </>
          ) : (
            <form onSubmit={handleSaveProfile} className="border-b border-slate-100 pb-4 space-y-3 relative z-10">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Edit Profile Info</h4>
              
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Legal Name</label>
                <input
                  type="text"
                  required
                  value={editLegalName}
                  onChange={(e) => setEditLegalName(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-1.5 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">English Name</label>
                <input
                  type="text"
                  required
                  value={editEnglishName}
                  onChange={(e) => setEditEnglishName(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-1.5 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Usual Start</label>
                  <input
                    type="time"
                    value={editUsualStart}
                    onChange={(e) => setEditUsualStart(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Usual End</label>
                  <input
                    type="time"
                    value={editUsualEnd}
                    onChange={(e) => setEditUsualEnd(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {/* Quick Period Summary */}
          <div className="py-4 space-y-3 border-b border-slate-100">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Period Performance
            </h4>
            
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-center col-span-2">
                <span className="text-[10px] font-medium text-slate-400 block">Total Regular Hours</span>
                <span className="text-xs font-extrabold text-slate-800">{totalRegularPeriodHours.toFixed(1)} hrs</span>
              </div>
              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-center">
                <span className="text-[10px] font-medium text-slate-400 block">Days Worked</span>
                <span className="text-xs font-bold text-slate-800">{totalWorkingDays} days</span>
              </div>
            </div>
            
            <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-center">
              <span className="text-[10px] font-medium text-slate-400 block">Total Wage Hours</span>
              <span className="text-sm font-bold text-emerald-700">{totalWagePeriodHours.toFixed(1)} hrs</span>
            </div>
          </div>

          {/* Vacation Setting for Admins */}
          <div className="mt-2 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Umbrella className="w-3.5 h-3.5 text-amber-500" />
                  Vacation Exemption
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Exclude from current payroll sheet.
                </p>
              </div>
              <div>
                {currentRole.type === 'admin' ? (
                  <button
                    onClick={togglePeriodVacation}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 focus:outline-none cursor-pointer ${
                      isEmployeeVacationForPeriod ? 'bg-amber-500' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-all duration-200 ${
                        isEmployeeVacationForPeriod ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                ) : (
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${
                    isEmployeeVacationForPeriod 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {isEmployeeVacationForPeriod ? 'Away' : 'Active'}
                  </span>
                )}
              </div>
            </div>
            {isEmployeeVacationForPeriod && (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mt-3 text-[11px] text-amber-800 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <p>
                  <strong>Vacation Active:</strong> This staff member will be automatically skipped in the Payroll export for this pay period.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2 font-display">
              <Calendar className="w-5 h-5 text-blue-600" />
              Daily Shift Times & Logs
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Daily logs displaying regular hours (shift total -0.5 hours) and wage hours (shift total -1.0 hour).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {canEdit ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full shadow-xs">
                <Check className="w-3.5 h-3.5" /> Can Edit Shift
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full shadow-xs">
                <Lock className="w-3.5 h-3.5" /> Locked (View Only)
              </span>
            )}
          </div>
        </div>

        {isEmployeeVacationForPeriod ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-amber-50/20 min-h-[400px]">
            <div className="p-4 bg-amber-100/50 rounded-2xl text-amber-600 mb-4 border border-amber-200 shadow-xs">
              <Umbrella className="w-8 h-8" />
            </div>
            <h4 className="font-bold text-slate-800 text-base font-display">Period Vacation Approved</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1.5 font-medium leading-relaxed">
              {activeEmployee.englishName} has been approved for vacation/leave during this pay period ({formatPeriodLabel(currentPeriod)}). Shift editing is disabled and this profile will skip the payroll generator.
            </p>
            {currentRole.type === 'admin' && (
              <button
                onClick={togglePeriodVacation}
                className="mt-5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                End Period Vacation
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  <th className="py-3 px-4">Date & Day</th>
                  <th className="py-3 px-4">Shift Start</th>
                  <th className="py-3 px-4">Shift End</th>
                  <th className="py-3 px-4 text-center">Regular (-0.5h)</th>
                  <th className="py-3 px-4 text-center">Wage (-1.0h)</th>
                  <th className="py-3 px-4 text-right">Actions & Presets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {dates.map(date => {
                  const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
                  const weekend = isWeekend(date);
                  const isDayVacation = shift.isVacation;

                  const regHr = isDayVacation ? 0 : calculateRegularHours(shift.start, shift.end);
                  const wageHr = isDayVacation ? 0 : calculateWageHours(shift.start, shift.end);

                  return (
                    <tr 
                      key={date} 
                      className={`hover:bg-slate-50/50 transition-colors ${
                        weekend ? 'bg-slate-50/20 text-slate-400' : 'text-slate-700'
                      } ${isDayVacation ? 'bg-amber-55/10 text-amber-900' : ''}`}
                    >
                      {/* Date details */}
                      <td className="py-3.5 px-4 font-medium whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-1.5 h-6 rounded-full shrink-0 ${
                            isDayVacation ? 'bg-amber-400' : weekend ? 'bg-slate-200' : 'bg-blue-500'
                          }`}></span>
                          <div>
                            <span className="font-bold block text-slate-800">
                              {formatDateLabel(date)}
                            </span>
                            {weekend ? (
                              <span className="text-[10px] font-semibold text-slate-400">Weekend</span>
                            ) : isDayVacation ? (
                              <span className="text-[10px] font-bold text-amber-600 block">Single-Day Off</span>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      {/* Start Time Input */}
                      <td className="py-2.5 px-4">
                        {isDayVacation ? (
                          <span className="text-amber-600 text-[11px] font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">Away</span>
                        ) : (
                          <input
                            type="time"
                            value={shift.start || ''}
                            disabled={!canEdit}
                            onChange={(e) => handleTimeChange(date, 'start', e.target.value)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white transition-all ${
                              !canEdit 
                                ? 'border-slate-200 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          />
                        )}
                      </td>

                      {/* End Time Input */}
                      <td className="py-2.5 px-4">
                        {isDayVacation ? (
                          <span className="text-amber-600 text-[11px] font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">Away</span>
                        ) : (
                          <input
                            type="time"
                            value={shift.end || ''}
                            disabled={!canEdit}
                            onChange={(e) => handleTimeChange(date, 'end', e.target.value)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white transition-all ${
                              !canEdit 
                                ? 'border-slate-200 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          />
                        )}
                      </td>

                      {/* Regular Hours (Shift Total - 0.5 hours) */}
                      <td className="py-2.5 px-4 text-center">
                        {isDayVacation ? (
                          <span className="font-bold text-amber-700 text-[11px] bg-amber-100/70 px-2 py-0.5 rounded-md border border-amber-200">0.0</span>
                        ) : regHr > 0 ? (
                          <span className="font-bold text-slate-800 text-sm">{regHr.toFixed(1)} hrs</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Wage Hours (Shift Total - 1.0 hour) */}
                      <td className="py-2.5 px-4 text-center">
                        {isDayVacation ? (
                          <span className="font-bold text-amber-700 text-[11px] bg-amber-100/70 px-2 py-0.5 rounded-md border border-amber-200">0.0</span>
                        ) : wageHr > 0 ? (
                          <span className="font-bold text-emerald-700 text-sm">{wageHr.toFixed(1)} hrs</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Preset Action Buttons */}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {canEdit ? (
                            <>
                              {!isDayVacation && (
                                <button
                                  onClick={() => applyStandardShift(date)}
                                  className="px-2.5 py-1 text-[10px] font-bold bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-600 rounded-md transition-all cursor-pointer"
                                  title="Apply Usual Shift"
                                >
                                  Apply Usual
                                </button>
                              )}
                              
                              <button
                                onClick={() => handleToggleDayVacation(date)}
                                className={`p-1 rounded-md transition-all cursor-pointer border ${
                                  isDayVacation 
                                    ? 'bg-amber-100 text-amber-700 border-amber-200' 
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-500 border-transparent'
                                }`}
                                title={isDayVacation ? "Remove Day Off" : "Mark Day Off / Vacation"}
                              >
                                <Umbrella className="w-3.5 h-3.5" />
                              </button>

                              {(shift.start || shift.end || isDayVacation) && (
                                <button
                                  onClick={() => clearShift(date)}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 rounded-md text-[10px] font-bold transition-all cursor-pointer border border-red-100 hover:border-transparent"
                                  title="Clear entire day"
                                >
                                  Clear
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
        )}
      </div>
    </div>
  );
};
