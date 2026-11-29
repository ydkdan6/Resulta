'use client';

import { useState } from 'react';
import { Award, Plus, Trash2 } from 'lucide-react';

interface SchemePart {
  name: string;
  max_score: number;
}

interface GradeBoundary {
  grade: string;
  min_score: number;
  remark: string;
}

interface SchemeRow {
  id: string;
  name: string;
  class_level: string | null;
  created_at: string;
}

interface GradingClientProps {
  schoolId: string;
  schoolName: string;
  initialSchemes: SchemeRow[];
}

const DEFAULT_PARTS: SchemePart[] = [
  { name: 'CA 1', max_score: 20 },
  { name: 'CA 2', max_score: 20 },
  { name: 'Exam', max_score: 60 },
];

const DEFAULT_BOUNDARIES: GradeBoundary[] = [
  { grade: 'A', min_score: 70, remark: 'Excellent' },
  { grade: 'B', min_score: 55, remark: 'Very Good' },
  { grade: 'C', min_score: 45, remark: 'Good' },
  { grade: 'D', min_score: 40, remark: 'Pass' },
  { grade: 'F', min_score: 0, remark: 'Fail' },
];

export default function GradingClient({
  schoolId,
  schoolName,
  initialSchemes,
}: GradingClientProps) {
  const [schemes, setSchemes] = useState<SchemeRow[]>(initialSchemes);
  const [name, setName] = useState('');
  const [classLevel, setClassLevel] = useState('');
  const [parts, setParts] = useState<SchemePart[]>(DEFAULT_PARTS);
  const [boundaries, setBoundaries] = useState<GradeBoundary[]>(DEFAULT_BOUNDARIES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/admin/grading-scheme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          school_id: schoolId,
          name: name.trim(),
          class_level: classLevel.trim() || null,
          parts,
          boundaries,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save grading scheme');
      } else {
        setSuccess(`Grading scheme "${name.trim()}" saved for ${schoolName}`);
        setSchemes((prev) => [
          {
            id: data.scheme?.id ?? data.id ?? String(Date.now()),
            name: name.trim(),
            class_level: classLevel.trim() || null,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setName('');
        setClassLevel('');
      }
    } catch {
      setError('Network error saving grading scheme');
    } finally {
      setSaving(false);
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

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            Create Grading Scheme for {schoolName}
          </h2>
        </div>

        <form onSubmit={handleCreateScheme} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Scheme name (e.g. Standard Senior Secondary)"
              className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            />
            <input
              type="text"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value)}
              placeholder="Class level (optional, e.g. SSS 1)"
              className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B645D]">
                Score Components
              </span>
              <button
                type="button"
                onClick={() => setParts((p) => [...p, { name: '', max_score: 10 }])}
                className="text-xs text-[#3F4E40] hover:underline"
              >
                + Add Component
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {parts.map((part, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    required
                    value={part.name}
                    onChange={(e) =>
                      setParts((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                      )
                    }
                    placeholder="Part name"
                    className="flex-1 px-2.5 py-1.5 text-xs border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={part.max_score}
                    onChange={(e) =>
                      setParts((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, max_score: Number(e.target.value) } : p
                        )
                      )
                    }
                    className="w-16 px-2 py-1.5 text-xs border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
                  />
                  {parts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setParts((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B645D] block">
              Grade Boundaries
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {boundaries.map((b, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={b.grade}
                    onChange={(e) =>
                      setBoundaries((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, grade: e.target.value } : item
                        )
                      )
                    }
                    className="w-10 px-2 py-1.5 text-xs border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40] text-center font-semibold"
                  />
                  <input
                    type="number"
                    value={b.min_score}
                    onChange={(e) =>
                      setBoundaries((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, min_score: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="w-14 px-2 py-1.5 text-xs border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
                  />
                  <input
                    type="text"
                    value={b.remark}
                    onChange={(e) =>
                      setBoundaries((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, remark: e.target.value } : item
                        )
                      )
                    }
                    className="flex-1 min-w-0 px-2 py-1.5 text-xs border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Grading Scheme'}
          </button>
        </form>
      </div>

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#2C2825]">
          Existing Grading Schemes ({schemes.length})
        </h2>
        {schemes.length === 0 ? (
          <p className="text-sm text-[#6B645D]">
            No grading schemes configured for {schoolName} yet.
          </p>
        ) : (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {schemes.map((scheme) => (
              <div
                key={scheme.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[#2C2825]">{scheme.name}</span>
                  {scheme.class_level && (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                      {scheme.class_level}
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(scheme.created_at).toLocaleDateString('en-GB', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    timeZone: 'UTC',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
