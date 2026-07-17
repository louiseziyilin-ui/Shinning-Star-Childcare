/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
import { 
  Clock, 
  User, 
  Lock, 
  Check, 
  FileEdit, 
  Calendar, 
  Umbrella, 
  Plus,
  UserPlus,
  ShieldAlert,
  Trash2
} from 'lucide-react';

const PRESET_REASONS = ["Sick", "Family Emergency", "Vacation", "Doctor Appointment", "Personal Day", "Late Arrival", "Early Departure"];

const getReasonSelectValue = (comment: string | undefined): string => {
  if (!comment) return "";
  if (PRESET_REASONS.includes(comment)) return comment;
  return "Other";
};

interface EmployeeChartsProps {
  employees: Employee[];
  currentPeriod: PayPeriod;
  currentRole: UserRole;
  onUpdateShift: (employeeId: string, date: string, shift: Shift) => void;
  onToggleVacationPeriod: (employeeId: string, periodKey: string) => void;
  onAddEmployee?: (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string }) => void;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
  onRemoveEmployee?: (employeeId: string) => void;
}

export const EmployeeCharts: React.FC<EmployeeChartsProps> = ({
  employees,
  currentPeriod,
  currentRole,
  onUpdateShift,
  onToggleVacationPeriod,
  onAddEmployee,
  onUpdateEmployeeProfile,
  onRemoveEmployee
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [timeValidationError, setTimeValidationError] = useState<string | null>(null);

  // Lock selected employee if acting as employee
  useEffect(() => {
    if (currentRole.type === 'employee') {
      setSelectedEmpId(currentRole.employeeId);
    } else {
      const exists = employees.some(emp => emp.id === selectedEmpId);
      if (!exists && employees.length > 0) {
        setSelectedEmpId(employees[0].id);
      } else if (!selectedEmpId && employees.length > 0) {
        setSelectedEmpId(employees[0].id);
      } else if (employees.length === 0) {
        setSelectedEmpId('');
      }
    }
  }, [currentRole, employees, selectedEmpId]);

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

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLegalName.trim()) {
      alert('Please fill out the Legal Name.');
      return;
    }
    const partsStart = newUsualStart.split(':').map(Number);
    const partsEnd = newUsualEnd.split(':').map(Number);
    const startMin = partsStart[0] * 60 + partsStart[1];
    const endMin = partsEnd[0] * 60 + partsEnd[1];
    if (endMin < startMin) {
      alert(`Error: Default End time (${newUsualEnd}) cannot be earlier than start time (${newUsualStart}).`);
      return;
    }
    const preferredName = newEnglishName.trim() || newLegalName.trim();
    if (onAddEmployee) {
      onAddEmployee({
        legalName: newLegalName.trim(),
        englishName: preferredName,
        usualStartTime: newUsualStart,
        usualEndTime: newUsualEnd,
        avatar: '👤'
      });
      setNewLegalName('');
      setNewEnglishName('');
      setNewUsualStart('08:00');
      setNewUsualEnd('16:30');
      setShowAddForm(false);
      setTimeValidationError(null);
    }
  };

  if (!activeEmployee) {
    return (
      <div id="no-staff-empty-state" className="max-w-md mx-auto my-8 bg-white border border-slate-200 rounded-xl p-6 shadow-md text-center space-y-4">
        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mx-auto">
          <UserPlus className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800">No Daycare Staff Found</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          The daycare staff list is currently empty. Add your first staff member below to begin scheduling shifts and tracking bi-weekly hours.
        </p>
        
        <form onSubmit={handleAddStaffSubmit} className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left space-y-3">
          <h4 className="text-xs font-bold text-slate-700">Add First Staff Member</h4>
          <div>
            <label className="block text-[9px] font-bold text-slate-400 uppercase">Legal Name</label>
            <input
              type="text"
              required
              value={newLegalName}
              onChange={(e) => setNewLegalName(e.target.value)}
              className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. Sheng-Yi Lin"
            />
          </div>
          <div>
            <label className="block text-[9px] font-bold text-slate-400 uppercase">Preferred Name</label>
            <input
              type="text"
              value={newEnglishName}
              onChange={(e) => setNewEnglishName(e.target.value)}
              className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. Louise Lin (Optional)"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual Start</label>
              <input
                type="time"
                step="300"
                value={newUsualStart}
                onChange={(e) => setNewUsualStart(e.target.value)}
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual End</label>
              <input
                type="time"
                step="300"
                value={newUsualEnd}
                onChange={(e) => setNewUsualEnd(e.target.value)}
                className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer mt-1"
          >
            Create Staff Profile
          </button>
        </form>
      </div>
    );
  }

  const dates = getDatesInPeriod(currentPeriod);
  const periodKey = getPeriodKey(currentPeriod);
  const isEmployeeVacationForPeriod = activeEmployee.vacationPeriods.includes(periodKey);

  // Check if current logged-in user can edit this employee's schedule
  const canEdit = currentRole.type === 'admin' || 
                  (currentRole.type === 'employee' && currentRole.employeeId === activeEmployee.id);

  // Helper to convert HH:MM to numeric minutes for strict comparisons
  const timeToMinutes = (t: string): number => {
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  // Calculate stats for active period - automatically applying usual schedule for blank days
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
      totalRegularPeriodHours += calculateRegularHours(start, end);
      totalWagePeriodHours += calculateWageHours(start, end);
    }
  });

  // Round a HH:MM string to the nearest 5-minute interval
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

    // Enforce 5-minute interval rounding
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

    // Validation check: end time must not be earlier than start time
    if (timeToMinutes(updatedShift.end) < timeToMinutes(updatedShift.start)) {
      setTimeValidationError(
        `Error on ${formatDateLabel(date)}: End time (${updatedShift.end}) cannot be earlier than start time (${updatedShift.start}).`
      );
      return;
    }

    // Clear error if validation passes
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

  const togglePeriodVacation = () => {
    if (currentRole.type !== 'admin') {
      alert('Only administrators can approve vacation status for an entire period.');
      return;
    }
    setTimeValidationError(null);
    onToggleVacationPeriod(activeEmployee.id, periodKey);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLegalName.trim()) {
      alert('Please enter a Legal Name.');
      return;
    }
    if (timeToMinutes(editUsualEnd) < timeToMinutes(editUsualStart)) {
      alert(`Error: Usual End time (${editUsualEnd}) cannot be earlier than start time (${editUsualStart}).`);
      return;
    }
    const preferredName = editEnglishName.trim() || editLegalName.trim();
    if (onUpdateEmployeeProfile) {
      onUpdateEmployeeProfile(activeEmployee.id, {
        legalName: editLegalName.trim(),
        englishName: preferredName,
        usualStartTime: editUsualStart,
        usualEndTime: editUsualEnd
      });
      setIsEditingProfile(false);
      setTimeValidationError(null);
    }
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

  return (
    <div id="employee-charts-view" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Sidebar: Staff Selector & Profile Card */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        
        {/* Compact Staff Selector - Optimized for Phone vs Laptop */}
        {currentRole.type === 'admin' && (
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Select Staff Member
              </span>
              
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer ${
                  showAddForm
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Staff
              </button>
            </div>

            {/* Mobile Dropdown */}
            <div className="block lg:hidden">
              <select
                value={selectedEmpId}
                onChange={(e) => {
                  setSelectedEmpId(e.target.value);
                  setIsEditingProfile(false);
                  setTimeValidationError(null);
                }}
                className="w-full text-xs font-bold bg-slate-50 border border-slate-200 text-slate-800 rounded-lg py-2 px-2.5 focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
              >
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.englishName} ({emp.legalName}) {emp.vacationPeriods.includes(periodKey) ? ' [Vacation]' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop List Layout */}
            <div className="hidden lg:grid grid-cols-1 gap-1" id="staff-profile-select">
              {employees.map(emp => {
                const isSelected = emp.id === selectedEmpId;
                const hasVacation = emp.vacationPeriods.includes(periodKey);
                const initial = emp.englishName.charAt(0);
                return (
                  <button
                    key={emp.id}
                    onClick={() => {
                      setSelectedEmpId(emp.id);
                      setIsEditingProfile(false);
                      setTimeValidationError(null);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-200 text-blue-900 ring-1 ring-blue-100/50 font-bold'
                        : 'border-slate-100 bg-slate-50/30 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold uppercase shrink-0 ${
                        isSelected ? 'bg-blue-200 text-blue-800' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {initial}
                      </div>
                      <div className="text-left">
                        <h4 className="font-bold text-slate-800 text-xs leading-none">
                          {emp.englishName}
                        </h4>
                        <p className="text-[9px] text-slate-400 font-medium leading-none mt-0.5">
                          {emp.legalName}
                        </p>
                      </div>
                    </div>
                    {hasVacation && (
                      <span className="text-[8px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded leading-none">
                        Away
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Add New Staff Inline Form */}
            {showAddForm && (
              <form onSubmit={handleAddStaffSubmit} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-2">
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <UserPlus className="w-3.5 h-3.5 text-blue-500" /> New Staff Member
                </h4>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Legal Name</label>
                  <input
                    type="text"
                    required
                    value={newLegalName}
                    onChange={(e) => setNewLegalName(e.target.value)}
                    className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1 focus:outline-none"
                    placeholder="e.g. Sheng-Yi Lin"
                  />
                </div>
                 <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Preferred Name</label>
                  <input
                    type="text"
                    value={newEnglishName}
                    onChange={(e) => setNewEnglishName(e.target.value)}
                    className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1 focus:outline-none"
                    placeholder="e.g. Louise Lin (Optional)"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual Start</label>
                    <input
                      type="time"
                      step="300"
                      value={newUsualStart}
                      onChange={(e) => setNewUsualStart(e.target.value)}
                      className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual End</label>
                    <input
                      type="time"
                      step="300"
                      value={newUsualEnd}
                      onChange={(e) => setNewUsualEnd(e.target.value)}
                      className="w-full text-xs font-medium bg-white border border-slate-200 rounded p-1"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1 pt-1.5 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Profile Card & Period Performance Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-3">
          {!isEditingProfile ? (
            <div className="space-y-3">
              {/* Profile Details Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 font-display">
                    {activeEmployee.englishName}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Legal Name: {activeEmployee.legalName}
                  </p>
                </div>
                
                {currentRole.type === 'admin' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="p-1.5 border border-slate-200 hover:border-blue-200 hover:bg-blue-50/20 text-blue-600 rounded-lg transition-all cursor-pointer"
                      title="Edit Profile"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(activeEmployee.id)}
                      className="p-1.5 border border-slate-200 hover:border-red-200 hover:bg-red-50 text-red-600 rounded-lg transition-all cursor-pointer"
                      title="Remove Staff Member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Usual Hours details */}
              <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                <span className="font-semibold text-[10px]">Default Schedule:</span>
                <span className="font-bold text-slate-800">
                  {activeEmployee.usualStartTime || '08:00'} – {activeEmployee.usualEndTime || '16:30'}
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="border-b border-slate-100 pb-2.5 space-y-2 relative">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
                <FileEdit className="w-3.5 h-3.5 text-blue-500" /> Edit Profile
              </h4>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Legal Name</label>
                  <input
                    type="text"
                    required
                    value={editLegalName}
                    onChange={(e) => setEditLegalName(e.target.value)}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-1 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Preferred Name</label>
                  <input
                    type="text"
                    value={editEnglishName}
                    onChange={(e) => setEditEnglishName(e.target.value)}
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-1 focus:outline-none"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual Start</label>
                  <input
                    type="time"
                    step="300"
                    value={editUsualStart}
                    onChange={(e) => setEditUsualStart(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Usual End</label>
                  <input
                    type="time"
                    step="300"
                    value={editUsualEnd}
                    onChange={(e) => setEditUsualEnd(e.target.value)}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(activeEmployee.id)}
                  className="px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 hover:text-red-700 rounded border border-red-200/50 cursor-pointer"
                >
                  Remove Staff
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="px-2 py-0.5 text-[10px] font-bold text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Quick Period Summary */}
          <div className="py-0.5">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Performance Period
              </h4>
              <span className="text-[10px] text-slate-500 font-bold">
                {formatPeriodLabel(currentPeriod)}
              </span>
            </div>
            
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-50/50 p-1.5 rounded-lg border border-slate-100">
                <span className="text-[8px] font-bold text-slate-400 uppercase block leading-none">Reg</span>
                <span className="text-xs font-bold text-slate-800">{totalRegularPeriodHours.toFixed(1)}h</span>
              </div>
              <div className="bg-slate-50/50 p-1.5 rounded-lg border border-slate-100">
                <span className="text-[8px] font-bold text-slate-400 uppercase block leading-none">Wage</span>
                <span className="text-xs font-bold text-emerald-700">{totalWagePeriodHours.toFixed(1)}h</span>
              </div>
              <div className="bg-slate-50/50 p-1.5 rounded-lg border border-slate-100">
                <span className="text-[8px] font-bold text-slate-400 uppercase block leading-none">Days</span>
                <span className="text-xs font-bold text-slate-700">{totalWorkingDays}d</span>
              </div>
            </div>
          </div>

          {/* Vacation Setting for Admins */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  Vacation Status
                </h4>
              </div>
              <div>
                {currentRole.type === 'admin' ? (
                  <button
                    onClick={togglePeriodVacation}
                    className={`relative inline-flex h-4 w-8 items-center rounded-full transition-all duration-200 focus:outline-none cursor-pointer ${
                      isEmployeeVacationForPeriod ? 'bg-amber-500' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-all duration-200 ${
                        isEmployeeVacationForPeriod ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                ) : (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    isEmployeeVacationForPeriod 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {isEmployeeVacationForPeriod ? 'Vacation' : 'Active'}
                  </span>
                )}
              </div>
            </div>
            {isEmployeeVacationForPeriod && (
              <div className="space-y-2 mt-2">
                <div className="bg-amber-50 border border-amber-100 rounded-lg p-2 text-[10px] text-amber-800 leading-snug">
                  <p>
                    <strong>Vacation Active:</strong> Automatically skipped in payroll summaries and documents.
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-amber-700 uppercase tracking-wider">
                    Vacation Reason / Comment
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Family trip, sick leave, entire 2-week vacation..."
                    value={activeEmployee.vacationComments?.[periodKey] || ''}
                    disabled={currentRole.type !== 'admin'}
                    onChange={(e) => handleVacationCommentChange(periodKey, e.target.value)}
                    className="w-full text-xs font-medium p-2 bg-amber-50/50 border border-amber-200 rounded-lg focus:ring-1 focus:ring-amber-500 focus:bg-white text-amber-900 placeholder:text-amber-600/55 focus:outline-none resize-none transition-all"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-3.5 md:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-sm md:text-base flex items-center gap-1.5 font-display">
              <Calendar className="w-4.5 h-4.5 text-blue-600" />
              Daily Shift Times & Logs
            </h3>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {canEdit ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full shadow-xs">
                <Check className="w-3 h-3" /> Can Edit
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full shadow-xs">
                <Lock className="w-3 h-3" /> Locked
              </span>
            )}
          </div>
        </div>

        {/* Validation Error Banner */}
        {timeValidationError && (
          <div className="mx-4 mt-3 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 animate-bounce" />
              <span>{timeValidationError}</span>
            </div>
            <button 
              onClick={() => setTimeValidationError(null)}
              className="text-red-500 hover:text-red-700 font-bold px-1.5 text-sm cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {isEmployeeVacationForPeriod ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-amber-50/10 min-h-[300px]">
            <div className="p-3.5 bg-amber-100/50 rounded-2xl text-amber-600 mb-3 border border-amber-200 shadow-xs">
              <Umbrella className="w-7 h-7" />
            </div>
            <h4 className="font-bold text-slate-800 text-sm font-display">Period Vacation Approved</h4>
            <p className="text-[11px] text-slate-500 max-w-xs mt-1 font-medium leading-relaxed">
              {activeEmployee.englishName} is away on leave during {formatPeriodLabel(currentPeriod)}. Shift modifications are disabled and this period is excluded.
            </p>
            {activeEmployee.vacationComments?.[periodKey] && (
              <div className="mt-3.5 max-w-md bg-amber-50 border border-amber-150 rounded-xl p-3 text-xs text-amber-900 font-medium italic shadow-xs text-left">
                <span className="font-bold text-amber-800 not-italic block text-[10px] uppercase tracking-wider mb-1">Vacation Reason / Details:</span>
                "{activeEmployee.vacationComments[periodKey]}"
              </div>
            )}
            {currentRole.type === 'admin' && (
              <button
                onClick={togglePeriodVacation}
                className="mt-4 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                End Vacation Status
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {/* Desktop View Table: Visible on medium/large screens */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                    <th className="py-2.5 px-3 md:px-4">Date & Day</th>
                    <th className="py-2.5 px-3 md:px-4">Start</th>
                    <th className="py-2.5 px-3 md:px-4">End</th>
                    <th className="py-2.5 px-1 md:px-2 text-center">Reg</th>
                    <th className="py-2.5 px-1 md:px-2 text-center text-emerald-700">Wage</th>
                    <th className="py-2.5 px-3 md:px-4">Comment</th>
                    <th className="py-2.5 px-3 md:px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {dates.map(date => {
                    const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
                    const isDayVacation = shift.isVacation;

                    // Auto-apply usual schedule if shift fields are blank
                    const displayStart = shift.start || activeEmployee.usualStartTime || '08:00';
                    const displayEnd = shift.end || activeEmployee.usualEndTime || '16:30';

                    const regHr = isDayVacation ? 0 : calculateRegularHours(displayStart, displayEnd);
                    const wageHr = isDayVacation ? 0 : calculateWageHours(displayStart, displayEnd);

                    return (
                      <tr 
                        key={date} 
                        className={`hover:bg-slate-50/40 transition-colors ${
                          isDayVacation ? 'bg-amber-50/30 text-amber-900' : 'text-slate-700'
                        }`}
                      >
                        {/* Date label */}
                        <td className="py-2.5 px-3 md:px-4 font-semibold whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`w-1 h-5 rounded-full shrink-0 ${
                              isDayVacation ? 'bg-amber-400' : 'bg-blue-500'
                            }`}></span>
                            <div>
                              <span className="font-bold block text-slate-800 text-[11px] md:text-xs">
                                {formatDateLabel(date)}
                              </span>
                              {isDayVacation && (
                                <span className="text-[9px] font-bold text-amber-600 block leading-none">Day Off</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Start Time Input */}
                        <td className="py-2.5 px-2 md:px-4">
                          {isDayVacation ? (
                            <span className="text-amber-600 text-[10px] font-bold bg-amber-50 px-2.5 py-1.5 rounded border border-amber-100 block text-center md:inline-block">Away</span>
                          ) : (
                            <input
                              type="time"
                              step="300"
                              value={shift.start || activeEmployee.usualStartTime || '08:00'}
                              disabled={!canEdit}
                              onChange={(e) => handleTimeChange(date, 'start', e.target.value)}
                              className={`px-2 py-2 md:py-1 md:px-1.5 rounded border text-xs font-bold focus:ring-1 focus:ring-blue-500 focus:outline-none bg-white transition-all h-[40px] md:h-auto min-w-[90px] w-full text-center md:text-left ${
                                !canEdit 
                                  ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            />
                          )}
                        </td>

                        {/* End Time Input */}
                        <td className="py-2.5 px-2 md:px-4">
                          {isDayVacation ? (
                            <span className="text-amber-600 text-[10px] font-bold bg-amber-50 px-2.5 py-1.5 rounded border border-amber-100 block text-center md:inline-block">Away</span>
                          ) : (
                            <input
                              type="time"
                              step="300"
                              value={shift.end || activeEmployee.usualEndTime || '16:30'}
                              disabled={!canEdit}
                              onChange={(e) => handleTimeChange(date, 'end', e.target.value)}
                              className={`px-2 py-2 md:py-1 md:px-1.5 rounded border text-xs font-bold focus:ring-1 focus:ring-blue-500 focus:outline-none bg-white transition-all h-[40px] md:h-auto min-w-[90px] w-full text-center md:text-left ${
                                !canEdit 
                                  ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            />
                          )}
                        </td>

                        {/* Regular Hours Column */}
                        <td className="py-2.5 px-1 md:px-2 text-center">
                          {isDayVacation ? (
                            <span className="font-extrabold text-amber-700 text-[10px] bg-amber-100/50 px-1.5 py-1 rounded">0.0</span>
                          ) : regHr > 0 ? (
                            <span className="font-bold text-slate-800 text-[11px] md:text-xs">{regHr.toFixed(1)}h</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Wage Hours Column */}
                        <td className="py-2.5 px-1 md:px-2 text-center">
                          {isDayVacation ? (
                            <span className="font-extrabold text-amber-700 text-[10px] bg-amber-100/50 px-1.5 py-1 rounded">0.0</span>
                          ) : wageHr > 0 ? (
                            <span className="font-bold text-emerald-700 text-[11px] md:text-xs">{wageHr.toFixed(1)}h</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Comment Input Column */}
                        <td className="py-2.5 px-2 md:px-4 min-w-[180px]">
                          {(isDayVacation || (shift.start !== undefined && shift.start !== "" && shift.start !== (activeEmployee.usualStartTime || '08:00')) || (shift.end !== undefined && shift.end !== "" && shift.end !== (activeEmployee.usualEndTime || '16:30'))) ? (
                            <div className="space-y-1 w-full text-left">
                              <select
                                value={getReasonSelectValue(shift.comment)}
                                disabled={!canEdit}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === 'Other') {
                                    handleCommentChange(date, shift.comment && !PRESET_REASONS.includes(shift.comment) ? shift.comment : 'Other');
                                  } else {
                                    handleCommentChange(date, val);
                                  }
                                }}
                                className={`px-2 py-1 rounded border text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none bg-white transition-all w-full cursor-pointer ${
                                  !canEdit 
                                    ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                    : 'border-slate-200 hover:border-slate-300 text-slate-700 font-bold'
                                }`}
                              >
                                <option value="">Select reason...</option>
                                <option value="Sick">Sick</option>
                                <option value="Family Emergency">Family Emergency</option>
                                <option value="Vacation">Vacation</option>
                                <option value="Doctor Appointment">Doctor Appointment</option>
                                <option value="Personal Day">Personal Day</option>
                                <option value="Late Arrival">Late Arrival</option>
                                <option value="Early Departure">Early Departure</option>
                                <option value="Other">Other...</option>
                              </select>
                              {getReasonSelectValue(shift.comment) === 'Other' && (
                                <input
                                  type="text"
                                  placeholder="Specify reason..."
                                  value={shift.comment === 'Other' ? '' : shift.comment || ''}
                                  disabled={!canEdit}
                                  onChange={(e) => handleCommentChange(date, e.target.value || 'Other')}
                                  className={`px-2 py-1 rounded border text-[11px] focus:ring-1 focus:ring-blue-500 focus:outline-none bg-white transition-all w-full ${
                                    !canEdit 
                                      ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                                      : 'border-slate-200 hover:border-slate-300 text-slate-700 font-medium'
                                  }`}
                                />
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300 italic text-[10px]">Standard schedule</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-2.5 px-3 md:px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {canEdit ? (
                              <>
                                <button
                                  onClick={() => handleToggleDayVacation(date)}
                                  className={`p-2 md:p-1.5 rounded transition-all cursor-pointer border ${
                                    isDayVacation 
                                      ? 'bg-amber-100 text-amber-700 border-amber-200 shadow-xs' 
                                      : 'bg-slate-50 hover:bg-slate-100 text-slate-400 border-slate-200/50'
                                  } h-[40px] w-[40px] md:h-7 md:w-7 flex items-center justify-center`}
                                  title={isDayVacation ? "Remove Day Off" : "Mark Single Day Off / Absent"}
                                >
                                  <Umbrella className="w-4 h-4 md:w-3.5 md:h-3.5" />
                                </button>

                                {(shift.start || shift.end || isDayVacation) && (
                                  <button
                                    onClick={() => clearShift(date)}
                                    className="px-2.5 py-2 md:py-1 md:px-2 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 rounded text-[10px] font-bold transition-all cursor-pointer border border-red-100 hover:border-transparent h-[40px] md:h-7 flex items-center justify-center"
                                    title="Clear edits back to standard usual schedule"
                                  >
                                    Clear
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-slate-300 p-2 md:p-1">
                                <Lock className="w-3.5 h-3.5 md:w-3 md:h-3" />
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

            {/* Mobile-First Card List Layout: Beautiful, Touch-Friendly cards */}
            <div className="block md:hidden divide-y divide-slate-100">
              {dates.map(date => {
                const shift = activeEmployee.shifts[date] || { start: '', end: '', isVacation: false, hoursWorked: 0 };
                const isDayVacation = shift.isVacation;

                const displayStart = shift.start || activeEmployee.usualStartTime || '08:00';
                const displayEnd = shift.end || activeEmployee.usualEndTime || '16:30';

                const regHr = isDayVacation ? 0 : calculateRegularHours(displayStart, displayEnd);
                const wageHr = isDayVacation ? 0 : calculateWageHours(displayStart, displayEnd);

                return (
                  <div 
                    key={date} 
                    className={`p-4 space-y-3 transition-colors ${
                      isDayVacation ? 'bg-amber-50/25' : 'bg-white'
                    }`}
                  >
                    {/* Top Row: Date Name and Computed Hours */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-5 rounded-full shrink-0 ${
                          isDayVacation ? 'bg-amber-400' : 'bg-blue-500'
                        }`}></span>
                        <div>
                          <span className="font-extrabold text-slate-800 text-sm">
                            {formatDateLabel(date)}
                          </span>
                          {isDayVacation && (
                            <span className="text-[9px] font-extrabold text-amber-600 ml-2 bg-amber-100 px-1.5 py-0.5 rounded uppercase tracking-wider">
                              Day Off
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Regular & Wage badges */}
                      <div className="flex items-center gap-1.5">
                        <div className="bg-slate-50 border border-slate-100 px-2 py-1 rounded-md text-center shrink-0">
                          <span className="text-[8px] font-bold text-slate-400 uppercase block leading-none">Reg</span>
                          <span className="text-xs font-extrabold text-slate-700 leading-none">
                            {regHr.toFixed(1)}h
                          </span>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100/60 px-2 py-1 rounded-md text-center shrink-0">
                          <span className="text-[8px] font-bold text-emerald-600 uppercase block leading-none">Wage</span>
                          <span className="text-xs font-extrabold text-emerald-700 leading-none">
                            {wageHr.toFixed(1)}h
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Middle Row: Time Input Fields (If Working) */}
                    {!isDayVacation ? (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1 tracking-wider">
                            Start Shift
                          </label>
                          <input
                            type="time"
                            step="300"
                            value={shift.start || activeEmployee.usualStartTime || '08:00'}
                            disabled={!canEdit}
                            onChange={(e) => handleTimeChange(date, 'start', e.target.value)}
                            className={`w-full h-[44px] px-3 rounded-xl border text-sm font-bold text-center focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50 transition-all ${
                              !canEdit 
                                ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400' 
                                : 'border-slate-200 hover:border-slate-300 focus:bg-white'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1 tracking-wider">
                            End Shift
                          </label>
                          <input
                            type="time"
                            step="300"
                            value={shift.end || activeEmployee.usualEndTime || '16:30'}
                            disabled={!canEdit}
                            onChange={(e) => handleTimeChange(date, 'end', e.target.value)}
                            className={`w-full h-[44px] px-3 rounded-xl border text-sm font-bold text-center focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50 transition-all ${
                              !canEdit 
                                ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400' 
                                : 'border-slate-200 hover:border-slate-300 focus:bg-white'
                            }`}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-50/40 border border-amber-100 rounded-xl p-3 text-center text-amber-800 text-xs font-semibold flex items-center justify-center gap-1.5">
                        <Umbrella className="w-4 h-4 text-amber-500" />
                        Rest Day — Excluded from summaries
                      </div>
                    )}

                    {/* Comment/Reason Section */}
                    {(isDayVacation || (shift.start !== undefined && shift.start !== "" && shift.start !== (activeEmployee.usualStartTime || '08:00')) || (shift.end !== undefined && shift.end !== "" && shift.end !== (activeEmployee.usualEndTime || '16:30'))) ? (
                      <div className="space-y-1.5 text-left">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          Comment
                        </label>
                        <select
                          value={getReasonSelectValue(shift.comment)}
                          disabled={!canEdit}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'Other') {
                              handleCommentChange(date, shift.comment && !PRESET_REASONS.includes(shift.comment) ? shift.comment : 'Other');
                            } else {
                              handleCommentChange(date, val);
                            }
                          }}
                          className={`w-full h-[38px] px-3 rounded-xl border text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none bg-slate-50 transition-all cursor-pointer ${
                            !canEdit 
                              ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400 font-normal' 
                              : 'border-slate-200 hover:border-slate-300 focus:bg-white text-slate-700 font-bold'
                          }`}
                        >
                          <option value="">Select reason...</option>
                          <option value="Sick">Sick</option>
                          <option value="Family Emergency">Family Emergency</option>
                          <option value="Vacation">Vacation</option>
                          <option value="Doctor Appointment">Doctor Appointment</option>
                          <option value="Personal Day">Personal Day</option>
                          <option value="Late Arrival">Late Arrival</option>
                          <option value="Early Departure">Early Departure</option>
                          <option value="Other">Other...</option>
                        </select>
                        {getReasonSelectValue(shift.comment) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify reason..."
                            value={shift.comment === 'Other' ? '' : shift.comment || ''}
                            disabled={!canEdit}
                            onChange={(e) => handleCommentChange(date, e.target.value || 'Other')}
                            className={`w-full h-[38px] px-3 rounded-xl border text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none bg-slate-50 transition-all ${
                              !canEdit 
                                ? 'border-slate-100 bg-slate-50/50 cursor-not-allowed text-slate-400' 
                                : 'border-slate-200 hover:border-slate-300 focus:bg-white text-slate-700 font-medium'
                            }`}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400 italic text-center py-1">
                        Standard schedule — Comment disabled
                      </div>
                    )}

                    {/* Bottom Row: Quick Action Buttons */}
                    {canEdit && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-50">
                        <button
                          onClick={() => handleToggleDayVacation(date)}
                          className={`flex-1 flex items-center justify-center gap-1.5 h-9 rounded-xl text-xs font-bold transition-all border ${
                            isDayVacation 
                              ? 'bg-amber-100 text-amber-800 border-amber-200' 
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/60'
                          }`}
                        >
                          <Umbrella className="w-3.5 h-3.5 shrink-0" />
                          {isDayVacation ? "Set to Working" : "Set Off Day"}
                        </button>

                        {(shift.start || shift.end || isDayVacation) && (
                          <button
                            onClick={() => clearShift(date)}
                            className="px-4 h-9 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 rounded-xl text-xs font-bold transition-all border border-red-100 hover:border-transparent shrink-0"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4 animate-in zoom-in-95 duration-150 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600 mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">Remove Staff Member?</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Are you sure you want to remove <strong className="text-slate-800">{employees.find(e => e.id === showDeleteConfirm)?.englishName || "this staff member"}</strong>? This will permanently delete all of their scheduled shifts, vacation comments, and logs. This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onRemoveEmployee) {
                      onRemoveEmployee(showDeleteConfirm);
                    }
                    setShowDeleteConfirm(null);
                  }}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
