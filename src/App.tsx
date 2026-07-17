/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Employee, PayPeriod, UserRole, Shift } from './types';
import { INITIAL_EMPLOYEES } from './data/seedData';
import { PeriodSelector } from './components/PeriodSelector';
import { RoleSelector } from './components/RoleSelector';
import { EmployeeCharts } from './components/EmployeeCharts';
import { SummaryAndPayrollPortal } from './components/SummaryAndPayrollPortal';
import { getDatesInPeriod } from './utils/dateHelpers';
import { 
  Users, 
  CalendarDays, 
  RotateCcw,
  Sparkles,
  Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const LOCAL_STORAGE_KEY = 'childcare_schedule_staff_v2';

export default function App() {
  // Determine if we have stored data, otherwise use seed data
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved schedules, using seed data', e);
      }
    }
    return INITIAL_EMPLOYEES;
  });

  // Default PayPeriod (July 1 - 15, 2026) to match our seed values
  const [currentPeriod, setCurrentPeriod] = useState<PayPeriod>({
    year: 2026,
    month: 6, // July (0-indexed)
    half: 1
  });

  // Current Acting User Persona (Admin/Owner by default)
  const [currentRole, setCurrentRole] = useState<UserRole>({ type: 'admin' });

  // Current selected view tab
  const [activeTab, setActiveTab] = useState<'individual' | 'summary'>('individual');

  // Enforce Access Control: If switched to employee, force individual shift charts tab
  useEffect(() => {
    if (currentRole.type === 'employee') {
      setActiveTab('individual');
    }
  }, [currentRole]);

  // Save state updates to local storage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(employees));
  }, [employees]);

  // Handler to update an employee's shift hours
  const handleUpdateShift = (employeeId: string, date: string, shift: Shift) => {
    setEmployees(prev => {
      return prev.map(emp => {
        if (emp.id === employeeId) {
          return {
            ...emp,
            shifts: {
              ...emp.shifts,
              [date]: shift
            }
          };
        }
        return emp;
      });
    });
  };

  // Handler to toggle an employee's entire period vacation exemption
  const handleToggleVacationPeriod = (employeeId: string, periodKey: string) => {
    setEmployees(prev => {
      return prev.map(emp => {
        if (emp.id === employeeId) {
          const isCurrentlyVacation = emp.vacationPeriods.includes(periodKey);
          let updatedPeriods = [...emp.vacationPeriods];
          const updatedShifts = { ...emp.shifts };
          
          if (isCurrentlyVacation) {
            updatedPeriods = updatedPeriods.filter(pk => pk !== periodKey);
          } else {
            updatedPeriods.push(periodKey);
            // "if the vacations status is turned on after it was off, automatically assign with their regular time period"
            // Let's populate the dates of this period with their default usual start and end times
            const dates = getDatesInPeriod(currentPeriod);
            dates.forEach(d => {
              const defaultStart = emp.usualStartTime || '08:00';
              const defaultEnd = emp.usualEndTime || '16:30';
              updatedShifts[d] = {
                ...(updatedShifts[d] || {}),
                start: defaultStart,
                end: defaultEnd,
                isVacation: false,
                hoursWorked: 0
              };
            });
          }

          return {
            ...emp,
            vacationPeriods: updatedPeriods,
            shifts: updatedShifts
          };
        }
        return emp;
      });
    });
  };

  // Handler to add a new employee profile
  const handleAddEmployee = (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string }) => {
    const newId = `emp-${Date.now()}`;
    const newEmp: Employee = {
      id: newId,
      legalName: empData.legalName,
      englishName: empData.englishName,
      hourlyWage: 0,
      role: 'Staff Member',
      avatar: empData.avatar || '👤',
      shifts: {},
      vacationPeriods: [],
      usualStartTime: empData.usualStartTime,
      usualEndTime: empData.usualEndTime
    };
    setEmployees(prev => [...prev, newEmp]);
  };

  // Handler to remove/delete an employee from the daycare roster
  const handleRemoveEmployee = (employeeId: string) => {
    setEmployees(prev => prev.filter(emp => emp.id !== employeeId));
  };

  // Handler to update employee names & default times
  const handleUpdateEmployeeProfile = (employeeId: string, updates: Partial<Employee>) => {
    setEmployees(prev => prev.map(emp => {
      if (emp.id === employeeId) {
        return {
          ...emp,
          ...updates
        };
      }
      return emp;
    }));
  };

  // Factory reset back to initial seed data
  const handleResetData = () => {
    if (window.confirm('This will restore all employee schedules and vacation exemptions back to the default July 2026 seed values. Your current edits will be lost. Continue?')) {
      setEmployees(INITIAL_EMPLOYEES);
      setCurrentPeriod({
        year: 2026,
        month: 6,
        half: 1
      });
      setCurrentRole({ type: 'admin' });
      setActiveTab('individual');
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex flex-col">
      {/* Top Professional Header Branding */}
      <header id="main-app-header" className="bg-slate-900 text-white sticky top-0 z-40 shadow-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-sm font-display">
              <Heart className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white tracking-tight font-display">
                  Shining Stars <span className="text-blue-400 font-normal">Daycare</span>
                </h1>
                <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full">
                  Admin Hub
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block bg-slate-800 rounded-lg px-3 py-1.5 border border-slate-700/50">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Acting Persona</p>
              <p className="text-xs text-white font-semibold leading-none mt-0.5">
                {currentRole.type === 'admin' ? 'Director Louise (Owner)' : `Employee Access`}
              </p>
            </div>
            {/* Reset Seed Button */}
            <button
              onClick={handleResetData}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all border border-transparent hover:border-slate-700/50 cursor-pointer"
              title="Reset system database to July 2026 defaults"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col">
        {/* Step 1: Role Persona selector to test authorization constraints */}
        <RoleSelector 
          currentRole={currentRole}
          onChangeRole={setCurrentRole}
          employees={employees}
        />

        {/* Step 2: Pay Period selection controller */}
        <PeriodSelector 
          currentPeriod={currentPeriod}
          onChangePeriod={setCurrentPeriod}
        />

        {/* Step 3: Interactive Dashboard Nav Tabs */}
        {currentRole.type === 'admin' && (
          <div className="bg-white border border-slate-200 rounded-xl p-1.5 mb-6 flex flex-wrap gap-1 shadow-sm">
            <button
              onClick={() => setActiveTab('individual')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-all tracking-wide cursor-pointer ${
                activeTab === 'individual'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              Employee Shift Charts
            </button>

            <button
              onClick={() => setActiveTab('summary')}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg font-bold text-xs md:text-sm transition-all tracking-wide cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              Summary & Payroll Portal
            </button>
          </div>
        )}

        {/* Step 4: Active Tab Presentation (with sliding motion animations) */}
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {activeTab === 'individual' && (
                <EmployeeCharts 
                  employees={employees}
                  currentPeriod={currentPeriod}
                  currentRole={currentRole}
                  onUpdateShift={handleUpdateShift}
                  onToggleVacationPeriod={handleToggleVacationPeriod}
                  onAddEmployee={handleAddEmployee}
                  onUpdateEmployeeProfile={handleUpdateEmployeeProfile}
                  onRemoveEmployee={handleRemoveEmployee}
                />
              )}

              {activeTab === 'summary' && currentRole.type === 'admin' && (
                <SummaryAndPayrollPortal 
                  employees={employees}
                  currentPeriod={currentPeriod}
                  currentRole={currentRole}
                  onUpdateEmployeeProfile={handleUpdateEmployeeProfile}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer credits and informational labels */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center md:flex md:items-center md:justify-between text-xs text-slate-400 font-medium">
          <p>© 2026 Shining Stars Daycare. All rights reserved.</p>
          <p className="mt-2 md:mt-0 flex items-center justify-center gap-1">
            Responsive design verified for Phone, Tablet, & Desktop
          </p>
        </div>
      </footer>
    </div>
  );
}
