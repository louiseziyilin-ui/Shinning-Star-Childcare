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
    <div id="role-selector-container" className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <label htmlFor="user-role-select" className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
        Acting As Account:
      </label>
      <div className="relative w-full sm:w-72">
        <select
          id="user-role-select"
          value={getSelectValue()}
          onChange={handleSelectChange}
          className="w-full text-xs font-bold bg-slate-50 border border-slate-200 text-slate-800 rounded-lg py-2 px-3 focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
        >
          <option value="admin">Admin / Owner (Full Access)</option>
          <optgroup label="Employee Access Accounts">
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
