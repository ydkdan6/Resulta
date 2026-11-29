'use client';

import { useState } from 'react';
import { GraduationCap, Plus, Trash2, UserPlus, Upload, Download } from 'lucide-react';

interface TeacherAssignment {
  id: string;
  class: { id: string; name: string };
  subject: { id: string; name: string; code: string | null };
  department: { id: string; name: string } | null;
}

interface TeacherRow {
  id: string;
  name: string;
  email: string;
  must_change_password: boolean;
  teacherAssignments: TeacherAssignment[];
}

interface TeachersClientProps {
  schoolId: string;
  schoolName: string;
  initialTeachers: TeacherRow[];
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string; code: string | null }[];
  departments: { id: string; name: string }[];
}

export default function TeachersClient({
  schoolId,
  schoolName,
  initialTeachers,
  classes,
  subjects,
  departments,
}: TeachersClientProps) {
  const [teachers, setTeachers] = useState<TeacherRow[]>(initialTeachers);
  const [subjectList, setSubjectList] = useState(subjects);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [creatingSubject, setCreatingSubject] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  const [assignTeacherId, setAssignTeacherId] = useState(initialTeachers[0]?.id ?? '');
  const [assignClassId, setAssignClassId] = useState(classes[0]?.id ?? '');
  const [assignSubjectId, setAssignSubjectId] = useState(subjects[0]?.id ?? '');
  const [assignDeptId, setAssignDeptId] = useState('');
  const [creatingAssign, setCreatingAssign] = useState(false);

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    setCreatingSubject(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/schools/${schoolId}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newSubjectName.trim(), code: newSubjectCode.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create subject');
      } else {
        setSubjectList((prev) => [...prev, data.subject].sort((a, b) => a.name.localeCompare(b.name)));
        setAssignSubjectId(data.subject.id);
        setNewSubjectName('');
        setNewSubjectCode('');
        setShowSubjectModal(false);
        setSuccess(`Subject "${data.subject.name}" created for ${schoolName}`);
      }
    } catch {
      setError('Network error creating subject');
    } finally {
      setCreatingSubject(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;
    setImportingCsv(true);
    setError(null);
    setSuccess(null);
    try {
      const formData = new FormData();
      formData.append('file', csvFile);
      const res = await fetch(`/api/admin/schools/${schoolId}/teachers/import`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to import teachers');
      } else {
        setSuccess(
          `Imported ${data.imported_teachers} teacher(s) and ${data.created_assignments} assignment(s) for ${schoolName}.`
        );
        setCsvFile(null);
        window.location.reload();
      }
    } catch {
      setError('Network error importing teachers');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingTeacher(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/admin/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ school_id: schoolId, name: name.trim(), email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create teacher');
      } else {
        setSuccess(`Teacher created for ${schoolName}`);
        setName('');
        setEmail('');
        setPassword('');
        const created: TeacherRow = {
          id: data.teacher?.id ?? data.id,
          name: data.teacher?.name ?? name.trim(),
          email: data.teacher?.email ?? email.trim(),
          must_change_password: true,
          teacherAssignments: [],
        };
        setTeachers((prev) => [...prev, created]);
        if (!assignTeacherId) setAssignTeacherId(created.id);
      }
    } catch {
      setError('Network error creating teacher');
    } finally {
      setCreatingTeacher(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTeacherId || !assignClassId || !assignSubjectId) return;
    setCreatingAssign(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/admin/teachers/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          school_id: schoolId,
          teacher_id: assignTeacherId,
          class_id: assignClassId,
          subject_id: assignSubjectId,
          department_id: assignDeptId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to assign teacher');
      } else {
        setSuccess(`Assignment added for ${schoolName}`);
        window.location.reload();
      }
    } catch {
      setError('Network error creating assignment');
    } finally {
      setCreatingAssign(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm(`Remove this teaching assignment from ${schoolName}?`)) return;
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/teachers/assignments/${assignmentId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to remove assignment');
      } else {
        setTeachers((prev) =>
          prev.map((t) => ({
            ...t,
            teacherAssignments: t.teacherAssignments.filter((a) => a.id !== assignmentId),
          }))
        );
        setSuccess(`Assignment removed from ${schoolName}`);
      }
    } catch {
      setError('Network error removing assignment');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-sm text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-sm text-sm">
          {success}
        </div>
      )}

      {/* Bulk CSV import — single card */}
      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#3F4E40]" />
            <h2 className="text-base font-semibold text-[#2C2825]">
              Bulk Import Teachers (CSV)
            </h2>
          </div>
          <a
            href={`/api/admin/schools/${schoolId}/teachers/import`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3F4E40] border border-[#D5CFC4] bg-[#FAF8F3] rounded-sm hover:bg-[#EFECE4]"
          >
            <Download className="w-3.5 h-3.5" />
            Download Template
          </a>
        </div>
        <p className="text-xs text-[#6B645D]">
          {'Columns: name, email, classes, departments, subjects — use semicolons to separate multiple values.'}
        </p>
        <form onSubmit={handleBulkImport} className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="text-xs text-[#2C2825]"
          />
          <button
            type="submit"
            disabled={importingCsv || !csvFile}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {importingCsv ? 'Importing...' : 'Upload & Import'}
          </button>
        </form>
      </div>

      {/* Add teacher + Assign — two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#3F4E40]" />
            <h2 className="text-base font-semibold text-[#2C2825]">
              Add Teacher to {schoolName}
            </h2>
          </div>
          <form onSubmit={handleCreateTeacher} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Temporary password"
              className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            />
            <button
              type="submit"
              disabled={creatingTeacher}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {creatingTeacher ? 'Creating...' : 'Create Teacher'}
            </button>
          </form>
        </div>

        <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#3F4E40]" />
            <h2 className="text-base font-semibold text-[#2C2825]">
              Assign Class &amp; Subject
            </h2>
          </div>
          <form onSubmit={handleCreateAssignment} className="space-y-3">
            <select
              value={assignTeacherId}
              onChange={(e) => setAssignTeacherId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            >
              <option value="">Select teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={assignClassId}
                onChange={(e) => setAssignClassId(e.target.value)}
                className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={assignSubjectId}
                onChange={(e) => setAssignSubjectId(e.target.value)}
                className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
              >
                <option value="">Select subject</option>
                {subjectList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            {departments.length > 0 && (
              <select
                value={assignDeptId}
                onChange={(e) => setAssignDeptId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
              >
                <option value="">All departments (optional)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={creatingAssign || !assignTeacherId || !assignClassId || !assignSubjectId}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {creatingAssign ? 'Assigning...' : 'Assign Teacher'}
              </button>
              <button
                type="button"
                onClick={() => setShowSubjectModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#3F4E40] border border-[#D5CFC4] bg-[#FAF8F3] rounded-sm hover:bg-[#EFECE4]"
              >
                <Plus className="w-4 h-4" />
                Create Subject
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Create Subject modal */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 w-full max-w-md space-y-4 shadow-lg">
            <h3 className="text-base font-semibold text-[#2C2825]">
              Create Subject for {schoolName}
            </h3>
            <form onSubmit={handleCreateSubject} className="space-y-3">
              <input
                type="text"
                required
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Subject name (e.g. Mathematics)"
                className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
              />
              <input
                type="text"
                value={newSubjectCode}
                onChange={(e) => setNewSubjectCode(e.target.value)}
                placeholder="Subject code (optional, e.g. MTH)"
                className="w-full px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-3 py-1.5 text-sm text-[#6B645D] border border-[#D5CFC4] rounded-sm hover:bg-[#FAF8F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSubject || !newSubjectName.trim()}
                  className="px-4 py-1.5 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
                >
                  {creatingSubject ? 'Creating...' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teachers list */}
      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <h2 className="text-base font-semibold text-[#2C2825] mb-4">
          Teachers in {schoolName} ({teachers.length})
        </h2>
        {teachers.length === 0 ? (
          <p className="text-sm text-[#6B645D]">No teachers in {schoolName} yet.</p>
        ) : (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {teachers.map((t) => (
              <div key={t.id} className="p-4 space-y-2">
                <div>
                  <div className="font-medium text-[#2C2825] text-sm">{t.name}</div>
                  <div className="text-xs text-[#6B645D]">{t.email}</div>
                </div>
                {t.teacherAssignments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.teacherAssignments.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-[#FAF8F3] border border-[#E9E4D9] text-[#2C2825]"
                      >
                        {a.class.name} &middot; {a.subject.name}
                        {a.department ? ` (${a.department.name})` : ''}
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="text-[#6B645D] hover:text-[#671B24]"
                          title="Remove assignment"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
