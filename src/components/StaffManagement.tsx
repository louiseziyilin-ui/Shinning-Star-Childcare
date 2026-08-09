import React, { useState } from 'react';
import { Employee, UserRole } from '../types';
import { getInitials } from '../utils/uiHelpers';
import { 
  User, 
  Plus, 
  Trash2, 
  FileEdit, 
  UserPlus, 
  X,
  Mail,
  Clock,
  Search
} from 'lucide-react';

interface StaffManagementProps {
  employees: Employee[];
  currentRole: UserRole;
  onAddEmployee?: (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string; email?: string; systemRole?: 'employee' | 'owner' }) => void;
  onUpdateEmployeeProfile?: (employeeId: string, updates: Partial<Employee>) => void;
  onRemoveEmployee?: (employeeId: string) => void;
}

export const StaffManagement: React.FC<StaffManagementProps> = ({
  employees,
  currentRole,
  onAddEmployee,
  onUpdateEmployeeProfile,
  onRemoveEmployee,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);

  // Form states
  const [formData, setFormData] = useState<{
    legalName: string;
    englishName: string;
    email: string;
    usualStart: string;
    usualEnd: string;
    systemRole: 'employee' | 'owner';
  }>({
    legalName: '',
    englishName: '',
    email: '',
    usualStart: '08:00',
    usualEnd: '16:30',
    systemRole: 'employee'
  });

  const openModal = (mode: 'add' | 'edit', emp?: Employee) => {
    setModalMode(mode);
    if (mode === 'edit' && emp) {
      setSelectedEmp(emp);
      setFormData({
        legalName: emp.legalName,
        englishName: emp.englishName,
        email: emp.email || '',
        usualStart: emp.usualStartTime || '08:00',
        usualEnd: emp.usualEndTime || '16:30',
        systemRole: emp.systemRole || 'employee'
      });
    } else {
      setSelectedEmp(null);
      setFormData({
        legalName: '',
        englishName: '',
        email: '',
        usualStart: '08:00',
        usualEnd: '16:30',
        systemRole: 'employee'
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.legalName.trim()) {
      alert('Please enter a Legal Name.');
      return;
    }
    const preferredName = formData.englishName.trim() || formData.legalName.trim();
    
    if (modalMode === 'add' && onAddEmployee) {
      onAddEmployee({
        legalName: formData.legalName.trim(),
        englishName: preferredName,
        usualStartTime: formData.usualStart,
        usualEndTime: formData.usualEnd,
        avatar: preferredName.substring(0, 2).toUpperCase(),
        email: formData.email.trim() || undefined,
        systemRole: formData.systemRole
      });
    } else if (modalMode === 'edit' && onUpdateEmployeeProfile && selectedEmp) {
      onUpdateEmployeeProfile(selectedEmp.id, {
        legalName: formData.legalName.trim(),
        englishName: preferredName,
        usualStartTime: formData.usualStart,
        usualEndTime: formData.usualEnd,
        email: formData.email.trim() || undefined,
        systemRole: formData.systemRole,
        role: formData.systemRole === 'owner' ? 'Owner' : 'Staff Member'
      });
    }
    setModalMode(null);
  };

  // Filter staff based on search query
  const filteredEmployees = employees.filter(emp => {
    const searchString = `${emp.englishName} ${emp.legalName} ${emp.email || ''}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  return (
    <div id="staff-management-module" className="space-y-4">
      {/* Directory Header Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 font-display">Staff Directory</h2>
        </div>
        
        <button
          onClick={() => openModal('add')}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-2xs self-start sm:self-center"
        >
          <UserPlus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {/* Directory Interactive Search Filter */}
      <div className="bg-white p-3 rounded-xl border border-slate-100 flex items-center gap-2 shadow-2xs">
        <Search className="w-5 h-5 text-slate-400 shrink-0 ml-1" />
        <input 
          type="text"
          placeholder="Search staff by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-sm bg-transparent border-none focus:outline-none placeholder-slate-400 text-slate-700 font-medium"
        />
        {searchTerm && (
          <button 
            onClick={() => setSearchTerm('')}
            className="text-slate-400 hover:text-slate-600 p-0.5"
            title="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* High-density, professional team listing */}
      <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-2xs">
        {/* Table Headings (Visible on tablet/desktop, cleanly hidden on mobile) */}
        <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-3.5 bg-slate-50 border-b border-slate-100 text-xs font-extrabold text-slate-400 uppercase tracking-wider">
          <div className="col-span-4">Staff</div>
          <div className="col-span-4">Email</div>
          <div className="col-span-3">Usual Shift</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {/* Directory Rows */}
        <div className="divide-y divide-slate-50">
          {filteredEmployees.length > 0 ? (
            filteredEmployees.map(emp => (
              <div 
                key={emp.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center px-5 py-3.5 hover:bg-slate-50/40 transition-colors duration-150"
              >
                {/* 1. Name and Avatar Info */}
                <div className="col-span-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-50/80 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0 border border-blue-100/10">
                    {getInitials(emp.englishName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 leading-tight truncate">{emp.englishName}</span>
                      {emp.systemRole === 'owner' ? (
                        <span className="px-1 py-0.5 text-[10px] font-extrabold uppercase bg-amber-50 text-amber-600 border border-amber-100 rounded">Owner</span>
                      ) : (
                        <span className="px-1 py-0.5 text-[10px] font-extrabold uppercase bg-slate-50 text-slate-500 border border-slate-100/60 rounded">Employee</span>
                      )}
                    </div>
                    {emp.legalName && emp.legalName !== emp.englishName && (
                      <span className="block text-xs text-slate-400 leading-none mt-1 truncate" title={emp.legalName}>
                        {emp.legalName}
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Email Address Info */}
                <div className="col-span-4 text-sm">
                  <div className="flex items-center gap-2 text-slate-600 min-w-0">
                    <Mail className="w-4 h-4 text-slate-350 shrink-0" />
                    {emp.email ? (
                      <span className="font-mono text-sm truncate text-slate-700" title={emp.email}>{emp.email}</span>
                    ) : (
                      <span className="text-slate-400 italic text-xs">No registered email</span>
                    )}
                  </div>
                </div>

                {/* 3. Usual Scheduled Shift times */}
                <div className="col-span-3 text-sm">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Clock className="w-4 h-4 text-slate-350 shrink-0" />
                    <span className="font-bold text-slate-700 font-mono text-xs">
                      {emp.usualStartTime || '08:00'} – {emp.usualEndTime || '16:30'}
                    </span>
                  </div>
                </div>

                {/* 4. Directory Quick Actions */}
                <div className="col-span-1 flex items-center justify-start md:justify-end gap-1.5 pt-1.5 md:pt-0">
                  <button
                    onClick={() => openModal('edit', emp)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit profile details"
                  >
                    <FileEdit className="w-4 h-4" />
                  </button>
                  {employees.length > 1 && (
                    <button
                      onClick={() => setShowDeleteConfirm(emp.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove profile"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center bg-slate-50/10">
              <User className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400 font-semibold">No registered staff match your search criteria.</p>
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="mt-2 text-sm text-blue-600 font-bold hover:underline"
                >
                  Clear search query
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal Form overlay */}
      {modalMode && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">{modalMode === 'add' ? 'Add New Daycare Staff' : 'Edit Staff Profile'}</h3>
              <button type="button" onClick={() => setModalMode(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Legal Full Name</label>
                <input 
                  type="text" 
                  required 
                  value={formData.legalName} 
                  onChange={(e) => setFormData({...formData, legalName: e.target.value})} 
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none text-slate-700" 
                  placeholder="e.g. Louise Sheng-Yi Lin"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">English Name / Preferred Name</label>
                <input 
                  type="text" 
                  value={formData.englishName} 
                  onChange={(e) => setFormData({...formData, englishName: e.target.value})} 
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none text-slate-700" 
                  placeholder="e.g. Louise Lin"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Google Email Address</label>
                <input 
                  type="email" 
                  value={formData.email} 
                  onChange={(e) => setFormData({...formData, email: e.target.value})} 
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none font-mono text-slate-700" 
                  placeholder="e.g. employee@gmail.com"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">System Access Level</label>
                <select
                  value={formData.systemRole}
                  onChange={(e) => setFormData({...formData, systemRole: e.target.value as 'employee' | 'owner'})}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none text-slate-700 cursor-pointer"
                >
                  <option value="employee">Employee (restricts to shifts tab only)</option>
                  <option value="owner">Owner (full dashboard, staff, and payroll access)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Usual Start Time</label>
                  <input 
                    type="time" 
                    value={formData.usualStart} 
                    onChange={(e) => setFormData({...formData, usualStart: e.target.value})} 
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none text-center text-slate-700" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Usual End Time</label>
                  <input 
                    type="time" 
                    value={formData.usualEnd} 
                    onChange={(e) => setFormData({...formData, usualEnd: e.target.value})} 
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 focus:border-blue-500 focus:bg-white rounded-xl p-3 transition-all outline-none text-center text-slate-700" 
                  />
                </div>
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all mt-4">Save Profile</button>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4 text-center">
            <h3 className="font-bold text-slate-900">Remove Staff Member?</h3>
            <p className="text-xs text-slate-500">Are you sure? All of their scheduled shifts and records will be permanently removed. This cannot be undone.</p>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setShowDeleteConfirm(null)} className="flex-1 py-2.5 bg-slate-100 rounded-lg text-xs font-bold text-slate-700">Cancel</button>
              <button type="button" onClick={() => { if (onRemoveEmployee) onRemoveEmployee(showDeleteConfirm); setShowDeleteConfirm(null); }} className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-xs font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
