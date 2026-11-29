"use client";

import { useState } from "react";
import { Sparkles, Save, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { generateComment, CommentRole } from "@/lib/comments";
import {
  saveStudentCommentAction,
  bulkAutoGenerateCommentsAction,
} from "@/lib/results/comments-actions";

export interface StudentCommentRow {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  average: number | null;
  weakestSubject?: { name: string; score: number } | null;
  comment: string;
  source: "AUTO" | "MANUAL" | null;
}

interface ClassCommentsPanelProps {
  classId: string;
  termId: string;
  role: CommentRole;
  students: StudentCommentRow[];
}

export default function ClassCommentsPanel({
  classId,
  termId,
  role,
  students: initialStudents,
}: ClassCommentsPanelProps) {
  const [rows, setRows] = useState<StudentCommentRow[]>(initialStudents);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTextChange = (studentId: string, value: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === studentId ? { ...r, comment: value, source: "MANUAL" } : r
      )
    );
  };

  const handleSaveOne = async (row: StudentCommentRow) => {
    setSavingId(row.studentId);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await saveStudentCommentAction({
        studentId: row.studentId,
        termId,
        role,
        comment: row.comment,
        source: row.source || "MANUAL",
      });
      if (!res.success) {
        setErrorMsg(res.message || "Failed to save comment.");
      } else {
        setStatusMsg(`Saved ${role} comment for ${row.studentName}.`);
      }
    } catch {
      setErrorMsg("Unexpected error saving comment.");
    } finally {
      setSavingId(null);
    }
  };

  const handleAutoOne = async (row: StudentCommentRow) => {
    if (row.source === "MANUAL" && row.comment.trim()) {
      const confirmed = window.confirm(
        `${row.studentName} has a manually edited comment. Overwrite it with an auto-generated comment?`
      );
      if (!confirmed) return;
    }

    const avg = row.average ?? 0;
    const generated = generateComment(role, avg, row.studentName, {
      studentId: row.studentId,
      weakestSubject: row.weakestSubject,
    });

    setSavingId(row.studentId);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await saveStudentCommentAction({
        studentId: row.studentId,
        termId,
        role,
        comment: generated,
        source: "AUTO",
      });
      if (!res.success) {
        setErrorMsg(res.message || "Failed to auto-generate comment.");
      } else {
        setRows((prev) =>
          prev.map((r) =>
            r.studentId === row.studentId
              ? { ...r, comment: generated, source: "AUTO" }
              : r
          )
        );
        setStatusMsg(`Auto-generated ${role} comment for ${row.studentName}.`);
      }
    } catch {
      setErrorMsg("Unexpected error generating comment.");
    } finally {
      setSavingId(null);
    }
  };

  const handleBulkAuto = async () => {
    const hasManual = rows.some((r) => r.source === "MANUAL" && r.comment.trim());
    let overwriteManual = false;
    if (hasManual) {
      overwriteManual = window.confirm(
        "Some students have manually edited comments. Click OK to overwrite them, or Cancel to only fill empty/auto comments."
      );
    }

    setBulkLoading(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await bulkAutoGenerateCommentsAction({
        classId,
        termId,
        role,
        overwriteManual,
      });
      if (!res.success) {
        setErrorMsg(res.message || "Bulk auto-generation failed.");
      } else {
        setRows((prev) =>
          prev.map((r) => {
            if (r.source === "MANUAL" && r.comment.trim() && !overwriteManual) {
              return r;
            }
            if (r.average === null) return r;
            const generated = generateComment(role, r.average, r.studentName, {
              studentId: r.studentId,
              weakestSubject: r.weakestSubject,
            });
            return { ...r, comment: generated, source: "AUTO" };
          })
        );
        setStatusMsg(res.message || "Bulk comments generated.");
      }
    } catch {
      setErrorMsg("Unexpected error during bulk generation.");
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div className="bg-white border border-[#E9E4D9] rounded-sm p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E4D9] pb-3">
        <div>
          <h3 className="text-sm font-serif font-bold text-[#2C2825] capitalize">
            {role} Comments
          </h3>
          <p className="text-xs text-[#6B645D]">
            Auto-generate or customize {role} remarks for each student.
          </p>
        </div>

        <button
          type="button"
          onClick={handleBulkAuto}
          disabled={bulkLoading || rows.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3F4E40] text-white text-xs font-mono rounded-sm hover:bg-[#334034] disabled:opacity-50 cursor-pointer"
        >
          {bulkLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          Auto-generate for all students
        </button>
      </div>

      {statusMsg && (
        <div className="p-2.5 bg-[#E5EDE5] border border-[#D3DDD3] rounded-sm flex items-center gap-2 text-xs text-[#3F4E40]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 bg-[#F6EBEB] border border-[#F0D5D5] rounded-sm flex items-center gap-2 text-xs text-[#671B24]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="text-xs text-[#6B645D]">No students found in this class.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div
              key={row.studentId}
              className="p-3 bg-[#FAF8F3] border border-[#E9E4D9] rounded-sm space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#2C2825]">
                    {row.studentName}
                  </span>
                  <span className="text-[11px] font-mono text-[#6B645D]">
                    ({row.admissionNumber})
                  </span>
                  {row.average !== null && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono bg-[#E9E4D9] text-[#2C2825] rounded-xs">
                      Avg: {row.average.toFixed(1)}%
                    </span>
                  )}
                  {row.source && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono bg-white border border-[#D1CCC2] text-[#6B645D] rounded-xs">
                      {row.source}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAutoOne(row)}
                    disabled={savingId === row.studentId}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-[#D1CCC2] bg-white text-[#2C2825] rounded-xs hover:bg-[#FAF8F3] cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Auto-generate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveOne(row)}
                    disabled={savingId === row.studentId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-[#3F4E40] text-white rounded-xs hover:bg-[#334034] disabled:opacity-50 cursor-pointer"
                  >
                    {savingId === row.studentId ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Save className="w-3 h-3" />
                    )}
                    Save
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={row.comment}
                onChange={(e) => handleTextChange(row.studentId, e.target.value)}
                placeholder={`Enter ${role} comment...`}
                className="w-full px-3 py-1.5 text-xs bg-white border border-[#D1CCC2] rounded-xs focus:outline-none focus:border-[#3F4E40]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
