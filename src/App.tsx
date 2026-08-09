/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Employee, PayPeriod, UserRole, Shift } from './types';
import { INITIAL_EMPLOYEES, generateShiftsForMonths } from './data/seedData';
import { PeriodSelector } from './components/PeriodSelector';
import { RoleSelector } from './components/RoleSelector';
import { ShiftsTimesheet } from './components/ShiftsTimesheet';
import { Dashboard } from './components/Dashboard';
import { StaffManagement } from './components/StaffManagement';
import { SummaryAndPayrollPortal } from './components/SummaryAndPayrollPortal';
import { GoogleLogin } from './components/GoogleLogin';
import { SettingsTab } from './components/SettingsTab';
import { getDatesInPeriod, calculateHours } from './utils/dateHelpers';
import { 
  Users, 
  CalendarDays, 
  RotateCcw,
  Sparkles,
  Star,
  DollarSign,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  ClipboardList,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const LOCAL_STORAGE_KEY = 'childcare_schedule_staff_v2';

const normalizeEmployees = (data: Employee[]): Employee[] => {
  if (!Array.isArray(data)) return [];
  return data.map(emp => {
    const seed = INITIAL_EMPLOYEES.find(se => se.id === emp.id);
    const email = emp.email || seed?.email;
    let systemRole = emp.systemRole;
    if (email?.toLowerCase() === 'louise.ziyi.lin@gmail.com') {
      systemRole = 'owner';
    } else if (!systemRole) {
      systemRole = seed?.systemRole || 'employee';
    }
    return {
      ...emp,
      email,
      systemRole,
      role: systemRole === 'owner' ? 'Owner' : (emp.role === 'Owner' ? 'Staff Member' : (emp.role || 'Staff Member'))
    };
  });
};

export default function App() {
  // Determine if we have stored data, otherwise use seed data
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Employee[];
        return normalizeEmployees(parsed);
      } catch (e) {
        console.error('Failed to parse saved schedules, using seed data', e);
      }
    }
    return INITIAL_EMPLOYEES;
  });

  const [isLoaded, setIsLoaded] = useState(false);
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('appFontSize');
    return saved ? parseInt(saved, 10) : 17;
  });
  const lastSyncedStateRef = useRef<string>('');
  const isSavingRef = useRef<boolean>(false);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    localStorage.setItem('appFontSize', fontSize.toString());
  }, [fontSize]);

  // Set up BroadcastChannel for instant zero-latency cross-tab synchronization
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('childcare_staff_sync_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'SYNC_STAFF' && Array.isArray(event.data.employees)) {
          const fixedData = normalizeEmployees(event.data.employees);
          const str = JSON.stringify(fixedData);
          setEmployees(fixedData);
          localStorage.setItem(LOCAL_STORAGE_KEY, str);
          lastSyncedStateRef.current = str;
        }
      };
      broadcastChannelRef.current = bc;

      return () => {
        bc.close();
      };
    }
  }, []);

  const broadcastSync = (newList: Employee[]) => {
    const fixed = normalizeEmployees(newList);
    const str = JSON.stringify(fixed);
    localStorage.setItem(LOCAL_STORAGE_KEY, str);
    if (broadcastChannelRef.current) {
      try {
        broadcastChannelRef.current.postMessage({
          type: 'SYNC_STAFF',
          employees: fixed
        });
      } catch (e) {
        console.warn('BroadcastChannel postMessage failed:', e);
      }
    }
  };

  // Synchronize state from centralized Express JSON backend database
  const syncEmployeesFromServer = () => {
    if (isSavingRef.current) {
      return Promise.resolve();
    }

    return fetch(`/api/employees?_t=${Date.now()}`, { cache: 'no-store' })
      .then(res => {
        if (!res.ok) throw new Error('API server error');
        return res.json();
      })
      .then(data => {
        if (isSavingRef.current) return;

        if (Array.isArray(data) && data.length > 0) {
          const fixedData = normalizeEmployees(data);
          const nextStr = JSON.stringify(fixedData);
          setEmployees(prev => {
            const prevStr = JSON.stringify(prev);
            if (prevStr === nextStr) return prev;
            return fixedData;
          });
          localStorage.setItem(LOCAL_STORAGE_KEY, nextStr);
          lastSyncedStateRef.current = nextStr;
        }
        setIsLoaded(true);
      })
      .catch(err => {
        console.warn('Could not sync from server database. Falling back to local cache/seed.', err);
        setIsLoaded(true);
      });
  };

  // Initial load
  useEffect(() => {
    syncEmployeesFromServer();
  }, []);

  // Multi-tab synchronization and background polling
  useEffect(() => {
    // 1. Poll every 3 seconds to keep open tabs & external devices up-to-date
    const interval = setInterval(() => {
      syncEmployeesFromServer();
    }, 3000);

    // 2. Immediate refetch when user focuses/switches back to this tab
    const handleFocusAndVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncEmployeesFromServer();
      }
    };

    window.addEventListener('focus', handleFocusAndVisibility);
    document.addEventListener('visibilitychange', handleFocusAndVisibility);

    // 3. Keep same-origin tabs instantly synced via localStorage storage events
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Employee[];
          const fixed = normalizeEmployees(parsed);
          const nextStr = JSON.stringify(fixed);
          setEmployees(prev => {
            const prevStr = JSON.stringify(prev);
            if (prevStr === nextStr) return prev;
            return fixed;
          });
          lastSyncedStateRef.current = nextStr;
        } catch (err) {
          console.warn('Failed to parse storage event data', err);
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocusAndVisibility);
      document.removeEventListener('visibilitychange', handleFocusAndVisibility);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Google Authenticated User
  const [googleUser, setGoogleUser] = useState<{
    email: string;
    name: string;
    picture?: string;
    role: 'admin' | 'employee';
    employeeId?: string;
  } | null>(() => {
    const saved = localStorage.getItem('google_auth_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Default PayPeriod to today's date
  const [currentPeriod, setCurrentPeriod] = useState<PayPeriod>(() => {
    const today = new Date();
    return {
      year: today.getFullYear(),
      month: today.getMonth(),
      half: today.getDate() <= 15 ? 1 : 2
    };
  });

  // Current Acting User Persona (Admin/Owner by default)
  const [currentRole, setCurrentRole] = useState<UserRole>({ type: 'admin' });

  // Current selected view tab
  const [activeTab, setActiveTab] = useState<'shifts' | 'staff' | 'summary' | 'dashboard' | 'settings'>('dashboard');
  const [hasSetInitialTab, setHasSetInitialTab] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  // For employee users, first login must land on shifts page, not dashboard
  useEffect(() => {
    if (googleUser && !hasSetInitialTab) {
      const matched = employees.find(emp => emp.email?.toLowerCase() === googleUser.email.toLowerCase());
      const isEmployee = matched 
        ? matched.systemRole !== 'owner' 
        : (googleUser.email.toLowerCase() !== 'louise.ziyi.lin@gmail.com' && googleUser.role === 'employee');

      if (isEmployee) {
        setActiveTab('shifts');
      } else {
        setActiveTab('dashboard');
      }
      setHasSetInitialTab(true);
    } else if (!googleUser) {
      setHasSetInitialTab(false);
    }
  }, [googleUser, employees, hasSetInitialTab]);

  // Intercept Google OAuth popup callback before loading the app
  useEffect(() => {
    if (window.opener && (window.location.hash || window.location.search)) {
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash || window.location.search);
      const accessToken = params.get('access_token');
      const error = params.get('error');
      
      if (accessToken) {
        window.opener.postMessage({ type: 'GOOGLE_OAUTH_SUCCESS', accessToken }, window.location.origin);
        window.close();
      } else if (error) {
        window.opener.postMessage({ type: 'GOOGLE_OAUTH_ERROR', error }, window.location.origin);
        window.close();
      }
    }
  }, []);

  // Enforce Access Control: If switched to employee, restrict access to shifts, settings, or dashboard
  useEffect(() => {
    if (currentRole.type === 'employee') {
      if (activeTab !== 'shifts' && activeTab !== 'settings' && activeTab !== 'dashboard') {
        setActiveTab('shifts');
      }
    }
  }, [currentRole, activeTab]);

  // Synchronize Google User changes and update active role context dynamically based on the current employees database
  useEffect(() => {
    if (googleUser) {
      localStorage.setItem('google_auth_user', JSON.stringify(googleUser));
      
      // Update employee email inside employees array in case they signed in with custom email and matched
      if (googleUser.employeeId) {
        setEmployees(prev => {
          const hasChange = prev.some(emp => emp.id === googleUser.employeeId && !emp.email);
          if (!hasChange) return prev;
          return prev.map(emp => {
            if (emp.id === googleUser.employeeId && !emp.email) {
              return { ...emp, email: googleUser.email };
            }
            return emp;
          });
        });
      }

      // Find matching employee by email to determine the correct real-time role
      const matched = employees.find(emp => emp.email?.toLowerCase() === googleUser.email.toLowerCase());
      if (matched) {
        if (matched.systemRole === 'owner') {
          setCurrentRole(prev => (prev.type === 'admin' ? prev : { type: 'admin' }));
        } else {
          setCurrentRole(prev => (prev.type === 'employee' && prev.employeeId === matched.id ? prev : { type: 'employee', employeeId: matched.id }));
        }
      } else {
        // Fallback checks
        if (googleUser.email.toLowerCase() === 'louise.ziyi.lin@gmail.com') {
          setCurrentRole(prev => (prev.type === 'admin' ? prev : { type: 'admin' }));
        } else if (googleUser.role === 'admin') {
          setCurrentRole(prev => (prev.type === 'admin' ? prev : { type: 'admin' }));
        } else {
          setCurrentRole(prev => (prev.type === 'employee' && prev.employeeId === googleUser.employeeId ? prev : { type: 'employee', employeeId: googleUser.employeeId }));
        }
      }
    } else {
      localStorage.removeItem('google_auth_user');
    }
  }, [googleUser, employees]);

  // Save state updates to local storage and centralized backend database
  useEffect(() => {
    const currentStr = JSON.stringify(employees);
    localStorage.setItem(LOCAL_STORAGE_KEY, currentStr);
    
    if (isLoaded) {
      // If the local state matches the last synced state, avoid redundant write-back POSTs
      if (currentStr === lastSyncedStateRef.current) {
        return;
      }

      // Update sync reference to avoid duplicate triggers
      lastSyncedStateRef.current = currentStr;
      isSavingRef.current = true;

      fetch('/api/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: currentStr
      })
      .then(res => {
        if (!res.ok) throw new Error('Save failed');
        return res.json();
      })
      .then(() => {
        // Dispatch storage event to alert other listening tabs/components
        window.dispatchEvent(new Event('storage'));
      })
      .catch(err => {
        console.error('Failed to save updated database to server:', err);
      })
      .finally(() => {
        isSavingRef.current = false;
      });
    }
  }, [employees, isLoaded]);

  // Handler to update an employee's shift hours
  const handleUpdateShift = (employeeId: string, date: string, shift: Shift) => {
    setEmployees(prev => {
      const updated = prev.map(emp => {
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
      broadcastSync(updated);
      return updated;
    });
  };

  // Handler to toggle an employee's entire period vacation exemption
  const handleToggleVacationPeriod = (employeeId: string, periodKey: string) => {
    setEmployees(prev => {
      const updated = prev.map(emp => {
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
      broadcastSync(updated);
      return updated;
    });
  };

  // Handler to add a new employee profile
  const handleAddEmployee = (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string; email?: string; systemRole?: 'employee' | 'owner' }) => {
    const newId = `emp-${Date.now()}`;
    const start = empData.usualStartTime || '08:00';
    const end = empData.usualEndTime || '16:30';

    const newEmp: Employee = {
      id: newId,
      legalName: empData.legalName,
      englishName: empData.englishName,
      hourlyWage: 0,
      role: empData.systemRole === 'owner' ? 'Owner' : 'Staff Member',
      avatar: empData.avatar || '👤',
      shifts: generateShiftsForMonths(
        [
          { year: 2026, month: 6 }, // July (0-indexed month 6)
          { year: 2026, month: 7 }, // August
          { year: 2026, month: 8 }, // September
          { year: 2026, month: 9 }, // October
          { year: 2026, month: 10 }, // November
          { year: 2026, month: 11 }  // December
        ],
        start,
        end
      ),
      vacationPeriods: [],
      usualStartTime: start,
      usualEndTime: end,
      email: empData.email,
      systemRole: empData.systemRole || 'employee'
    };

    setEmployees(prev => {
      const updated = [...prev, newEmp];
      broadcastSync(updated);
      return updated;
    });

    fetch('/api/employees/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employee: newEmp })
    })
      .then(res => res.json())
      .then(resData => {
        if (resData.success && Array.isArray(resData.employees)) {
          const normalized = normalizeEmployees(resData.employees);
          setEmployees(normalized);
          broadcastSync(normalized);
        }
      })
      .catch(err => console.error('Failed to add employee to server:', err));
  };

  // Handler to remove/delete an employee from the daycare roster
  const handleRemoveEmployee = (employeeId: string) => {
    setEmployees(prev => {
      const updated = prev.filter(emp => emp.id !== employeeId);
      broadcastSync(updated);
      return updated;
    });

    fetch('/api/employees/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: employeeId })
    })
      .then(res => res.json())
      .then(resData => {
        if (resData.success && Array.isArray(resData.employees)) {
          const normalized = normalizeEmployees(resData.employees);
          setEmployees(normalized);
          broadcastSync(normalized);
        }
      })
      .catch(err => console.error('Failed to remove employee from server:', err));
  };

  // Handler to update employee names & default times
  const handleUpdateEmployeeProfile = (employeeId: string, updates: Partial<Employee>) => {
    setEmployees(prev => {
      const updated = prev.map(emp => {
        if (emp.id === employeeId) {
          const oldStart = emp.usualStartTime || '08:00';
          const oldEnd = emp.usualEndTime || '16:30';

          const isStartChanging = updates.usualStartTime !== undefined && updates.usualStartTime !== emp.usualStartTime;
          const isEndChanging = updates.usualEndTime !== undefined && updates.usualEndTime !== emp.usualEndTime;

          let updatedShifts = { ...emp.shifts };

          if (isStartChanging || isEndChanging) {
            const newStart = updates.usualStartTime !== undefined ? updates.usualStartTime : oldStart;
            const newEnd = updates.usualEndTime !== undefined ? updates.usualEndTime : oldEnd;

            // Get today's date in YYYY-MM-DD
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            const todayStr = `${yyyy}-${mm}-${dd}`;

            // Get all dates in current period to ensure they are covered
            const datesInPeriod = getDatesInPeriod(currentPeriod);
            const allShiftDates = Object.keys(emp.shifts);
            const uniqueDates = Array.from(new Set([...datesInPeriod, ...allShiftDates]));

            uniqueDates.forEach(date => {
              const shift = emp.shifts[date];

              if (date > todayStr) {
                // Future day: changes to the new assigned times if not vacation
                if (!shift || !shift.isVacation) {
                  updatedShifts[date] = {
                    ...(shift || {}),
                    start: newStart,
                    end: newEnd,
                    isVacation: false,
                    hoursWorked: calculateHours(newStart, newEnd, true)
                  };
                }
              } else {
                // Passed day (today and before): keep unchanged.
                // If there was no explicit shift record before, freeze it with the old default times so it doesn't change
                if (!shift) {
                  updatedShifts[date] = {
                    start: oldStart,
                    end: oldEnd,
                    isVacation: false,
                    hoursWorked: calculateHours(oldStart, oldEnd, true)
                  };
                }
              }
            });
          }

          const updatedEmp = {
            ...emp,
            ...updates,
            shifts: updatedShifts
          };

          // Post update to backend
          fetch('/api/employees/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: employeeId, updates: updatedEmp })
          })
            .then(res => res.json())
            .then(resData => {
              if (resData.success && Array.isArray(resData.employees)) {
                const normalized = normalizeEmployees(resData.employees);
                setEmployees(normalized);
                broadcastSync(normalized);
              }
            })
            .catch(err => console.error('Failed to update employee on server:', err));

          return updatedEmp;
        }
        return emp;
      });
      broadcastSync(updated);
      return updated;
    });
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
      setActiveTab('shifts');
      localStorage.removeItem(LOCAL_STORAGE_KEY);

      // Reset on server database
      fetch('/api/employees/reset', { method: 'POST' })
        .catch(err => console.error('Failed to reset database on server:', err));
    }
  };

  if (!googleUser) {
    return (
      <GoogleLogin 
        employees={employees}
        onLoginSuccess={setGoogleUser}
        onAddEmployee={handleAddEmployee}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-900 antialiased font-sans flex flex-col md:flex-row">
      
      {/* Sidebar Navigation (Desktop) */}
      <nav className={`hidden md:flex flex-col bg-white z-50 border-r border-slate-100 transition-all duration-300 sticky top-0 h-screen shrink-0 ${isSidebarExpanded ? 'w-48' : 'w-20'}`}>
        <div className={`flex items-center ${isSidebarExpanded ? 'justify-between' : 'justify-center'} p-4`}>
          {isSidebarExpanded && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                <Star className="w-5 h-5" />
              </div>
              <h1 className="text-sm font-bold text-slate-800">
                Shining Stars
              </h1>
            </div>
          )}
          <button
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex flex-col gap-1 px-2 mt-4">
          {/* Dashboard */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full ${isSidebarExpanded ? 'justify-start' : 'justify-center'} ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            title="Dashboard"
          >
            <LayoutDashboard className="w-5 h-5" />
            {isSidebarExpanded && <span className="font-semibold text-sm">Dashboard</span>}
          </button>

          {/* Daily Shifts */}
          <button
            onClick={() => setActiveTab('shifts')}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full ${isSidebarExpanded ? 'justify-start' : 'justify-center'} ${activeTab === 'shifts' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            title="Shifts"
          >
            <CalendarDays className="w-5 h-5" />
            {isSidebarExpanded && <span className="font-semibold text-sm">Shifts</span>}
          </button>

          {/* Staff Management */}
          {currentRole.type === 'admin' && (
            <button
              onClick={() => setActiveTab('staff')}
              className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full ${isSidebarExpanded ? 'justify-start' : 'justify-center'} ${activeTab === 'staff' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
              title="Staff"
            >
              <Users className="w-5 h-5" />
              {isSidebarExpanded && <span className="font-semibold text-sm">Staff</span>}
            </button>
          )}

          {/* Payroll Summary */}
          {currentRole.type === 'admin' && (
            <button
              onClick={() => setActiveTab('summary')}
              className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full ${isSidebarExpanded ? 'justify-start' : 'justify-center'} ${activeTab === 'summary' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
              title="Summary"
            >
              <ClipboardList className="w-5 h-5" />
              {isSidebarExpanded && <span className="font-semibold text-sm">Summary</span>}
            </button>
          )}

          {/* Settings */}
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all w-full ${isSidebarExpanded ? 'justify-start' : 'justify-center'} ${activeTab === 'settings' ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            title="Settings"
          >
            <Settings className="w-5 h-5" />
            {isSidebarExpanded && <span className="font-semibold text-sm">Settings</span>}
          </button>
        </div>
        
        <div className="mt-auto px-2 pb-4">
          <button
            onClick={() => setGoogleUser(null)}
            className={`flex items-center gap-3 p-3 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-all w-full ${isSidebarExpanded ? '' : 'justify-center'}`}
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
            {isSidebarExpanded && <span className="font-semibold text-sm">Sign Out</span>}
          </button>
        </div>
      </nav>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col pb-20 md:pb-0">
        {/* Header Branding (Mobile only) */}
        <header id="main-app-header" className="md:hidden bg-white/90 backdrop-blur-md sticky top-0 z-40 border-b border-slate-100 shadow-sm">
          <div className={`w-full mx-auto px-4 flex items-center justify-between ${currentRole.type === 'employee' ? 'h-11' : 'h-16'}`}>
            <div className="flex items-center gap-2">
              <div className={`bg-amber-100 rounded-full flex items-center justify-center text-amber-500 ${currentRole.type === 'employee' ? 'w-6 h-6' : 'w-8 h-8'}`}>
                <Star className={currentRole.type === 'employee' ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
              </div>
              <h1 className={`font-display font-bold text-slate-800 tracking-tight ${currentRole.type === 'employee' ? 'text-sm' : 'text-lg'}`}>
                Shining Stars
              </h1>
            </div>
            <button
              onClick={() => setGoogleUser(null)}
              className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-all cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Body Layout */}
        <main className={`flex-1 w-full mx-auto px-4 md:px-6 flex flex-col ${currentRole.type === 'employee' ? 'py-3 sm:py-4' : 'py-6'}`}>
          {/* Step 2: Pay Period selection controller */}
          {activeTab === 'summary' && (
            <div className="mb-6">
              <PeriodSelector 
                currentPeriod={currentPeriod}
                onChangePeriod={setCurrentPeriod}
              />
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
                {activeTab === 'dashboard' && (
                  <Dashboard
                    employees={employees}
                    currentPeriod={currentPeriod}
                    currentRole={currentRole}
                    onNavigate={setActiveTab}
                    onUpdateShift={handleUpdateShift}
                    onToggleVacationPeriod={handleToggleVacationPeriod}
                  />
                )}

                {activeTab === 'shifts' && (
                  <ShiftsTimesheet 
                    employees={employees}
                    currentPeriod={currentPeriod}
                    currentRole={currentRole}
                    onUpdateShift={handleUpdateShift}
                    onToggleVacationPeriod={handleToggleVacationPeriod}
                    onUpdateEmployeeProfile={handleUpdateEmployeeProfile}
                    onChangePeriod={setCurrentPeriod}
                  />
                )}

                {activeTab === 'staff' && currentRole.type === 'admin' && (
                  <StaffManagement 
                    employees={employees}
                    currentRole={currentRole}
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

                {activeTab === 'settings' && (
                  <SettingsTab 
                    currentRole={currentRole}
                    employees={employees}
                    googleUser={googleUser}
                    onResetData={handleResetData}
                    fontSize={fontSize}
                    setFontSize={setFontSize}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile-only Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-2 py-2 flex items-center justify-around z-50">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 p-2 ${activeTab === 'dashboard' ? 'text-blue-600' : 'text-slate-500'}`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase tracking-wider">Home</span>
        </button>
        <button
          onClick={() => setActiveTab('shifts')}
          className={`flex flex-col items-center gap-1 p-2 ${activeTab === 'shifts' ? 'text-blue-600' : 'text-slate-500'}`}
        >
          <CalendarDays className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase tracking-wider">Shifts</span>
        </button>
        {currentRole.type === 'admin' && (
          <>
            <button
              onClick={() => setActiveTab('staff')}
              className={`flex flex-col items-center gap-1 p-2 ${activeTab === 'staff' ? 'text-blue-600' : 'text-slate-500'}`}
            >
              <Users className="w-5 h-5" />
              <span className="text-[9px] font-bold uppercase tracking-wider">Staff</span>
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`flex flex-col items-center gap-1 p-2 ${activeTab === 'summary' ? 'text-blue-600' : 'text-slate-500'}`}
            >
              <ClipboardList className="w-5 h-5" />
              <span className="text-[9px] font-bold uppercase tracking-wider">Summary</span>
            </button>
          </>
        )}
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center gap-1 p-2 ${activeTab === 'settings' ? 'text-blue-600' : 'text-slate-500'}`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[9px] font-bold uppercase tracking-wider">Settings</span>
        </button>
      </nav>
    </div>
  );
}
