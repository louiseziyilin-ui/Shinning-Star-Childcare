import React from 'react';
import { Employee, UserRole } from '../types';
import { 
  User, 
  Building, 
  RefreshCw, 
  Shield, 
  Clock, 
  Mail, 
  Activity, 
  Settings, 
  AlertTriangle 
} from 'lucide-react';

interface SettingsTabProps {
  currentRole: UserRole;
  employees: Employee[];
  googleUser: {
    email: string;
    name: string;
    picture?: string;
    role: 'admin' | 'employee';
    employeeId?: string;
  } | null;
  onResetData: () => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  currentRole,
  employees,
  googleUser,
  onResetData,
  fontSize,
  setFontSize,
  theme,
  setTheme
}) => {
  const isOwner = currentRole.type === 'admin';
  const employeeData = googleUser
    ? employees.find(e => e.email?.toLowerCase() === googleUser.email.toLowerCase())
    : null;

  return (
    <div className="w-full mx-auto space-y-6">
      {/* Title block */}
      <div className="bg-white/80 border border-slate-100 rounded-3xl p-6 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-base font-display font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            Settings
          </h2>
        </div>
        <div className="px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border" style={{
          backgroundColor: isOwner ? '#FFF9E6' : '#F1F5F9',
          color: isOwner ? '#D97706' : '#475569',
          borderColor: isOwner ? '#FDE68A' : '#E2E8F0'
        }}>
          {isOwner ? <Shield className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
          {isOwner ? 'Owner' : 'Employee'}
        </div>
      </div>

      {/* Display Preferences */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-400" />
          Display Preferences
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-700">
              Base Font Size: {fontSize}px
            </label>
            {fontSize !== 17 && (
              <button
                onClick={() => setFontSize(17)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                title="Reset to default font size"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
          <input
            type="range"
            min="12"
            max="24"
            value={fontSize}
            onChange={(e) => setFontSize(parseInt(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />

          <div className="flex items-center justify-between mt-4">
            <span className="text-sm font-medium text-slate-700">Theme</span>
            <div className="flex bg-slate-100 rounded-lg p-1">
              <button
                onClick={() => setTheme('light')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  theme === 'light' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Light
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  theme === 'dark' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Helpful context */}
      <div className="text-center text-[10px] text-slate-400 pt-4">
        Shining Stars Daycare Scheduling &times; Staff Portal &bull; Secure Authentication Enabled
      </div>
    </div>
  );
};
