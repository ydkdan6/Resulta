'use client';

import { useState } from 'react';
import { Plus, Trash2, Search, Layers, UserCheck } from 'lucide-react';

interface DepartmentRow {
  id: string;
  name: string;
  _count: {
    students: number;
    teacherAssignments: number;
  };
}

interface StudentSearchResult {
  id: string;
  full_name: string;
  admission_number: string;
  class_name: string;
  department_id: string | null;
  department_name: string | null;
}

interface DepartmentsClientProps {
  schoolId: string;
  schoolName: string;
  initialDepartments: DepartmentRow[];
}

export default function DepartmentsClient({
  schoolId,
  schoolName,
  initialDepartments,
}: DepartmentsClientProps) {
  const [departments, setDepartments] = useState<DepartmentRow[]>(initialDepartments);
  const [newDeptName, setNewDeptName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Student department assignment
  const [studentQuery, setStudentQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [students, setStudents] = useState<StudentSearchResult[]>([]);
  const [updatingStudentId, setUpdatingStudentId] = useState<string | null>(null);

  const refreshDepartments = async () => {
    const res = await fetch(`/api/admin/departments?schoolId=${encodeURIComponent(schoolId)}`);
    if (res.ok) {
      const data = await res.json();
      setDepartments(data.departments ?? data ?? []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setCreating(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/admin/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ school_id: schoolId, name: newDeptName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create department');
      } else {
        setNewDeptName('');
        setSuccess(`Department created for ${schoolName}`);
        await refreshDepartments();
      }
    } catch {
      setError('Network error creating department');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (dept: DepartmentRow) => {
    if (!confirm(`Delete department "${dept.name}" from ${schoolName}?`)) return;
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/departments/${dept.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to delete department');
      } else {
        setSuccess(`Deleted "${dept.name}" from ${schoolName}`);
        await refreshDepartments();
      }
    } catch {
      setError('Network error deleting department');
    }
  };

  const handleSearchStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentQuery.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/schools/${encodeURIComponent(schoolId)}/roster/history?search=${encodeURIComponent(studentQuery.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students ?? []);
      } else {
        setStudents([]);
      }
    } catch {
      setError('Failed to search students');
    } finally {
      setSearching(false);
    }
  };

  const handleAssignDepartment = async (studentId: string, departmentId: string | null) => {
    setUpdatingStudentId(studentId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/students/${studentId}/department`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ department_id: departmentId }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to update student department');
      } else {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId
              ? {
                  ...s,
                  department_id: departmentId,
                  department_name:
                    departments.find((d) => d.id === departmentId)?.name ?? null,
                }
              : s
          )
        );
        setSuccess(`Updated student department in ${schoolName}`);
        await refreshDepartments();
      }
    } catch {
      setError('Network error updating student department');
    } finally {
      setUpdatingStudentId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
          {success}
        </div>
      )}

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            Departments in {schoolName}
          </h2>
        </div>

        <form onSubmit={handleCreate} className="flex gap-3 mb-6">
          <input
            type="text"
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
            placeholder="New department name (e.g. Science, Arts, Commercial)"
            className="flex-1 px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
          />
          <button
            type="submit"
            disabled={creating || !newDeptName.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {creating ? 'Adding...' : 'Add Department'}
          </button>
        </form>

        {departments.length === 0 ? (
          <p className="text-sm text-[#6B645D]">
            No departments configured for {schoolName} yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {departments.map((dept) => (
              <div
                key={dept.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-medium text-[#2C2825]">{dept.name}</span>
                  <span className="ml-3 text-xs text-[#6B645D]">
                    {dept._count.students} students &middot;{' '}
                    {dept._count.teacherAssignments} assignments
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(dept)}
                  className="text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50"
                  title={`Delete ${dept.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <UserCheck className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            Assign Student Department
          </h2>
        </div>

        <form onSubmit={handleSearchStudents} className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search student by admission number or name..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !studentQuery.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {students.length > 0 && (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {students.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between px-4 py-3 text-sm gap-4"
              >
                <div>
                  <div className="font-medium text-[#2C2825]">{student.full_name}</div>
                  <div className="text-xs text-[#6B645D]">
                    {student.admission_number} &middot; {student.class_name}
                  </div>
                </div>
                <select
                  value={student.department_id ?? ''}
                  disabled={updatingStudentId === student.id}
                  onChange={(e) =>
                    handleAssignDepartment(student.id, e.target.value || null)
                  }
                  className="px-3 py-1.5 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40] bg-white"
                >
                  <option value="">No department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
