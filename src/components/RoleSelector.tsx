/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Employee, UserRole } from '../types';
import { Shield, User, Lock } from 'lucide-react';

interface RoleSelectorProps {
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  employees: Employee[];
}

export const RoleSelector: React.FC<RoleSelectorProps> = ({
  currentRole,
  onChangeRole,
  employees
}) => {
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'admin') {
      onChangeRole({ type: 'admin' });
    } else {
      onChangeRole({ type: 'employee', employeeId: value });
    }
  };

  const getSelectValue = () => {
    if (currentRole.type === 'admin') return 'admin';
    return currentRole.employeeId;
  };

  const activeEmployee = currentRole.type === 'employee' 
    ? employees.find(emp => emp.id === currentRole.employeeId)
    : null;

  return (
    <div id="role-selector-container" className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-50 rounded-lg text-blue-600 mt-0.5">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm md:text-base flex items-center gap-1.5">
              Access Control & Permissions
              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-normal">
                Requirement Active
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              To keep schedules secure, only the <strong>Admin</strong> or the <strong>specific employee</strong> assigned to a shift can edit times. Swap personas below to test this security constraint in real time!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-stretch md:self-auto">
          <label htmlFor="user-role-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            Acting As:
          </label>
          <div className="relative flex-1 md:w-64">
            <select
              id="user-role-select"
              value={getSelectValue()}
              onChange={handleSelectChange}
              className="w-full text-sm font-medium bg-slate-50 border border-slate-200 text-slate-800 rounded-lg py-2 pl-3 pr-8 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all cursor-pointer"
            >
              <option value="admin">🔑 Admin / Owner (Full Access)</option>
              <optgroup label="Employee Access Accounts">
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.avatar} {emp.englishName} ({emp.legalName})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <span className="flex items-center gap-1.5 text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          Status: <strong>{currentRole.type === 'admin' ? 'Super Admin' : 'Employee Access'}</strong>
        </span>
        <span className="flex items-center gap-1.5 text-slate-500">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          Can edit: <strong className="text-slate-700">
            {currentRole.type === 'admin' 
              ? 'All schedules, wages, and vacation statuses' 
              : `Only ${activeEmployee?.englishName}'s own schedule`
            }
          </strong>
        </span>
      </div>
    </div>
  );
};
