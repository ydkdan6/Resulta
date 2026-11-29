"use client";

import { useState, useEffect, useCallback } from "react";
import { History, Download, Printer, Search, Loader2 } from "lucide-react";
import {
  getStudentAcademicRecordAction,
  getGradeChangeLogAction,
  exportStudentAcademicRecordCsvAction,
} from "@/lib/results/grade-history-actions";

interface OptionItem {
  id: string;
  label: string;
}

interface GradeHistoryClientProps {
  schoolId: string;
  students: OptionItem[];
  classes: OptionItem[];
  subjects: OptionItem[];
  teachers: OptionItem[];
}

export default function GradeHistoryClient({
  schoolId,
  students,
  classes,
  subjects,
  teachers,
}: GradeHistoryClientProps) {
  const [activeTab, setActiveTab] = useState<"student" | "changes">("student");

  // Student Record Tab
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || "");
  const filteredStudents = students.filter((s) =>
    s.label.toLowerCase().includes(studentSearch.trim().toLowerCase())
  );
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordData, setRecordData] = useState<
    Awaited<ReturnType<typeof getStudentAcademicRecordAction>> | null
  >(null);

  // Changes Tab
  const [filterStudentId, setFilterStudentId] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [filterTeacherId, setFilterTeacherId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [changesLoading, setChangesLoading] = useState(false);
  const [changesData, setChangesData] = useState<
    Awaited<ReturnType<typeof getGradeChangeLogAction>> | null
  >(null);

  useEffect(() => {
    if (!selectedStudentId) return;
    let active = true;
    setRecordLoading(true);
    getStudentAcademicRecordAction({ schoolId, studentId: selectedStudentId })
      .then((res) => {
        if (active) setRecordData(res);
      })
      .finally(() => {
        if (active) setRecordLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schoolId, selectedStudentId]);

  const loadChanges = useCallback(async () => {
    setChangesLoading(true);
    try {
      const res = await getGradeChangeLogAction({
        schoolId,
        studentId: filterStudentId || undefined,
        classId: filterClassId || undefined,
        subjectId: filterSubjectId || undefined,
        changedById: filterTeacherId || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        pageSize: 25,
      });
      setChangesData(res);
    } finally {
      setChangesLoading(false);
    }
  }, [
    schoolId,
    filterStudentId,
    filterClassId,
    filterSubjectId,
    filterTeacherId,
    fromDate,
    toDate,
    page,
  ]);

  useEffect(() => {
    if (activeTab === "changes") {
      loadChanges();
    }
  }, [activeTab, loadChanges]);

  const handleExportCsv = async () => {
    if (!selectedStudentId) return;
    const res = await exportStudentAcademicRecordCsvAction({
      schoolId,
      studentId: selectedStudentId,
    });
    if (!res.success) return;
    const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-lg font-serif font-bold text-[#2C2825]">
            Grade History
          </h2>
        </div>

        <div className="flex border border-[#D1CCC2] rounded-sm overflow-hidden bg-white text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab("student")}
            className={`px-4 py-2 cursor-pointer ${
              activeTab === "student"
                ? "bg-[#3F4E40] text-white"
                : "text-[#6B645D] hover:bg-[#FAF8F3]"
            }`}
          >
            Student Record
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("changes")}
            className={`px-4 py-2 cursor-pointer ${
              activeTab === "changes"
                ? "bg-[#3F4E40] text-white"
                : "text-[#6B645D] hover:bg-[#FAF8F3]"
            }`}
          >
            Changes
          </button>
        </div>
      </div>

      {activeTab === "student" && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E9E4D9] rounded-sm p-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="block text-[11px] font-mono uppercase text-[#6B645D] mb-1">
                Search Student
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B645D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => {
                    const q = e.target.value;
                    setStudentSearch(q);
                    const firstMatch = students.find((s) =>
                      s.label.toLowerCase().includes(q.trim().toLowerCase())
                    );
                    if (firstMatch) {
                      setSelectedStudentId(firstMatch.id);
                    }
                  }}
                  placeholder="Type name or admission number..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs focus:outline-none focus:border-[#3F4E40]"
                />
              </div>
            </div>

            <div className="min-w-[240px] flex-1">
              <label className="block text-[11px] font-mono uppercase text-[#6B645D] mb-1">
                Select Student ({filteredStudents.length})
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
              >
                {filteredStudents.length === 0 ? (
                  <option value="">No matching students</option>
                ) : (
                  filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!selectedStudentId}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-[#D1CCC2] bg-white text-[#2C2825] rounded-xs hover:bg-[#FAF8F3] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!selectedStudentId}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono bg-[#3F4E40] text-white rounded-xs hover:bg-[#334034] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
          </div>

          {recordLoading ? (
            <div className="p-8 text-center text-xs font-mono text-[#6B645D] bg-white border border-[#E9E4D9] rounded-sm">
              <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
              Loading academic record...
            </div>
          ) : recordData?.success ? (
            recordData.terms.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-[#6B645D] bg-white border border-[#E9E4D9] rounded-sm">
                No term results recorded for {recordData.student.full_name}.
              </div>
            ) : (
              <div className="space-y-4">
                {recordData.terms.map((term) => (
                  <div
                    key={term.termId}
                    className="bg-white border border-[#E9E4D9] rounded-sm overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-[#FAF8F3] border-b border-[#E9E4D9] flex items-center justify-between">
                      <span className="text-xs font-serif font-bold text-[#2C2825]">
                        Term {term.termNumber} &middot; {term.session}
                      </span>
                      <span className="text-[11px] font-mono text-[#6B645D]">
                        {term.subjects.length} subject(s)
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF8F3]/60 border-b border-[#E9E4D9] text-[#6B645D] font-mono">
                          <tr>
                            <th className="py-2 px-3">Subject</th>
                            <th className="py-2 px-3 text-center">CA</th>
                            <th className="py-2 px-3 text-center">Exam</th>
                            <th className="py-2 px-3 text-center">Total</th>
                            <th className="py-2 px-3 text-center">Grade</th>
                            <th className="py-2 px-3">Remark</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F4F0E6]">
                          {term.subjects.map((s, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-medium text-[#2C2825]">{s.subject}</td>
                              <td className="py-2 px-3 text-center">{s.caScore ?? "-"}</td>
                              <td className="py-2 px-3 text-center">{s.examScore ?? "-"}</td>
                              <td className="py-2 px-3 text-center font-bold">{s.total ?? "-"}</td>
                              <td className="py-2 px-3 text-center font-bold text-[#3F4E40]">{s.grade ?? "-"}</td>
                              <td className="py-2 px-3 text-[#6B645D]">{s.remark ?? "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {(term.teacherComment || term.principalComment) && (
                      <div className="p-3 bg-[#FAF8F3] border-t border-[#E9E4D9] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {term.teacherComment && (
                          <div>
                            <span className="font-mono text-[10px] uppercase text-[#6B645D] block">
                              Teacher&apos;s Comment
                            </span>
                            <span className="text-[#2C2825]">{term.teacherComment}</span>
                          </div>
                        )}
                        {term.principalComment && (
                          <div>
                            <span className="font-mono text-[10px] uppercase text-[#6B645D] block">
                              Principal&apos;s Comment
                            </span>
                            <span className="text-[#2C2825]">{term.principalComment}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : null}
        </div>
      )}

      {activeTab === "changes" && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E9E4D9] rounded-sm p-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <select
              value={filterStudentId}
              onChange={(e) => {
                setFilterStudentId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            >
              <option value="">All Students</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={filterClassId}
              onChange={(e) => {
                setFilterClassId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={filterSubjectId}
              onChange={(e) => {
                setFilterSubjectId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={filterTeacherId}
              onChange={(e) => {
                setFilterTeacherId(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            >
              <option value="">All Staff</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            />

            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            />
          </div>

          <div className="bg-white border border-[#E9E4D9] rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] border-b border-[#E9E4D9] text-[#6B645D] font-mono">
                  <tr>
                    <th className="py-2.5 px-3">When</th>
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Term</th>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-3">Field</th>
                    <th className="py-2.5 px-3">Old</th>
                    <th className="py-2.5 px-3">New</th>
                    <th className="py-2.5 px-3">Changed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F0E6]">
                  {changesLoading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center font-mono text-[#6B645D]">
                        Loading change log...
                      </td>
                    </tr>
                  ) : !changesData?.success || changesData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center font-mono text-[#6B645D]">
                        No grade changes recorded matching these filters.
                      </td>
                    </tr>
                  ) : (
                    changesData.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 px-3 font-mono text-[#6B645D] whitespace-nowrap">
                          {new Date(r.changedAt).toLocaleString()}
                        </td>
                        <td className="py-2 px-3 font-medium text-[#2C2825]">
                          {r.studentName}
                        </td>
                        <td className="py-2 px-3 text-[#6B645D]">{r.termLabel}</td>
                        <td className="py-2 px-3">{r.subjectName}</td>
                        <td className="py-2 px-3 font-mono">{r.field}</td>
                        <td className="py-2 px-3 font-mono text-[#671B24]">
                          {r.oldValue ?? "-"}
                        </td>
                        <td className="py-2 px-3 font-mono text-[#3F4E40] font-semibold">
                          {r.newValue ?? "-"}
                        </td>
                        <td className="py-2 px-3 text-[#6B645D]">
                          {r.changedByName} ({r.changedByRole})
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {changesData?.success && changesData.total > 25 && (
              <div className="px-4 py-3 bg-[#FAF8F3] border-t border-[#E9E4D9] flex items-center justify-between text-xs font-mono">
                <span>
                  Page {changesData.page} of{" "}
                  {Math.max(1, Math.ceil(changesData.total / changesData.pageSize))}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 border border-[#D1CCC2] bg-white rounded-xs disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page * 25 >= changesData.total}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-2.5 py-1 border border-[#D1CCC2] bg-white rounded-xs disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
