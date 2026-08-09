/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Employee, UserRole } from '../types';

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

  return (
    <div id="role-selector-container" className="bg-white/80 backdrop-blur-md border border-slate-100 rounded-xl p-2.5 shadow-xs mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all">
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-3.5 bg-blue-500 rounded-full"></span>
        <label htmlFor="user-role-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Role
        </label>
      </div>
      <div className="relative w-full sm:w-64">
        <select
          id="user-role-select"
          value={getSelectValue()}
          onChange={handleSelectChange}
          className="w-full text-xs font-semibold bg-slate-50/50 hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-lg py-1.5 px-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all cursor-pointer"
        >
          <option value="admin">Director Louise (Owner)</option>
          <optgroup label="Staff Member Logins">
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>
                {emp.englishName} ({emp.legalName})
              </option>
            ))}
          </optgroup>
        </select>
      </div>
    </div>
  );
};
