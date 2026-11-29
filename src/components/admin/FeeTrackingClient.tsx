"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  Search,
  Download,
  Printer,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import {
  getFeeTrackingDataAction,
  markStudentsPaidAction,
  undoStudentPaidAction,
  exportFeesCsvAction,
} from "@/lib/results/fee-tracking-actions";

interface OptionItem {
  id: string;
  label: string;
}

interface FeeTrackingClientProps {
  schoolId?: string;
  terms: OptionItem[];
  defaultTermId: string;
  classes: OptionItem[];
}

export default function FeeTrackingClient({
  schoolId,
  terms,
  defaultTermId,
  classes,
}: FeeTrackingClientProps) {
  const [termId, setTermId] = useState(defaultTermId);
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState<"ALL" | "PAID" | "UNPAID">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<
    Awaited<ReturnType<typeof getFeeTrackingDataAction>> | null
  >(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [markModalIds, setMarkModalIds] = useState<string[] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("Transfer");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [undoTarget, setUndoTarget] = useState<{ id: string; name: string } | null>(
    null
  );

  const loadData = useCallback(async () => {
    if (!termId) return;
    setLoading(true);
    try {
      const res = await getFeeTrackingDataAction({
        schoolId,
        termId,
        classId: classId || undefined,
        status,
        search: search || undefined,
        page,
        pageSize: 25,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [termId, classId, status, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkPaidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markModalIds || markModalIds.length === 0) return;
    setSubmitting(true);
    try {
      const res = await markStudentsPaidAction({
        schoolId,
        termId,
        studentIds: markModalIds,
        paymentMethod,
        reference,
        note,
      });
      if (res.success) {
        setMarkModalIds(null);
        setSelectedIds([]);
        setReference("");
        setNote("");
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndoConfirm = async () => {
    if (!undoTarget) return;
    setSubmitting(true);
    try {
      const res = await undoStudentPaidAction({
        schoolId,
        termId,
        studentId: undoTarget.id,
      });
      if (res.success) {
        setUndoTarget(null);
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    const res = await exportFeesCsvAction({
      schoolId,
      termId,
      classId: classId || undefined,
      status,
      search: search || undefined,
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

  const rows = data?.success ? data.rows : [];
  const summary = data?.success
    ? data.summary
    : { totalStudents: 0, paidCount: 0, unpaidCount: 0, percentagePaid: 0 };

  return (
    <div className="space-y-6">
      {/* Header & Term Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-lg font-serif font-bold text-[#2C2825]">
            Fee Tracking
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select
            value={termId}
            onChange={(e) => {
              setTermId(e.target.value);
              setPage(1);
              setSelectedIds([]);
            }}
            className="px-3 py-1.5 text-xs bg-white border border-[#D1CCC2] rounded-xs font-mono"
          >
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-[#D1CCC2] bg-white rounded-xs hover:bg-[#FAF8F3] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-[#3F4E40] text-white rounded-xs hover:bg-[#334034] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E9E4D9] rounded-sm p-4">
          <span className="text-[11px] font-mono uppercase text-[#6B645D] block">
            Total Students
          </span>
          <span className="text-2xl font-serif font-bold text-[#2C2825]">
            {summary.totalStudents}
          </span>
        </div>
        <div className="bg-white border border-[#E9E4D9] rounded-sm p-4">
          <span className="text-[11px] font-mono uppercase text-[#6B645D] block">
            Paid
          </span>
          <span className="text-2xl font-serif font-bold text-[#3F4E40]">
            {summary.paidCount}
          </span>
        </div>
        <div className="bg-white border border-[#E9E4D9] rounded-sm p-4">
          <span className="text-[11px] font-mono uppercase text-[#6B645D] block">
            Unpaid
          </span>
          <span className="text-2xl font-serif font-bold text-[#671B24]">
            {summary.unpaidCount}
          </span>
        </div>
        <div className="bg-white border border-[#E9E4D9] rounded-sm p-4">
          <span className="text-[11px] font-mono uppercase text-[#6B645D] block">
            Completion
          </span>
          <span className="text-2xl font-serif font-bold text-[#2C2825]">
            {summary.percentagePaid}%
          </span>
        </div>
      </div>

      {/* Filters & Bulk Action */}
      <div className="bg-white border border-[#E9E4D9] rounded-sm p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] flex-1">
            <Search className="w-3.5 h-3.5 text-[#6B645D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or admission no..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
            />
          </div>

          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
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
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "ALL" | "PAID" | "UNPAID");
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="PAID">Paid</option>
            <option value="UNPAID">Unpaid</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setMarkModalIds(selectedIds)}
            className="px-3 py-1.5 text-xs font-mono bg-[#3F4E40] text-white rounded-xs hover:bg-[#334034] cursor-pointer"
          >
            Mark selected as paid ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E9E4D9] rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F3] border-b border-[#E9E4D9] text-[#6B645D] font-mono">
              <tr>
                <th className="py-2.5 px-3 w-8 print:hidden">
                  <input
                    type="checkbox"
                    checked={
                      rows.length > 0 &&
                      rows.every((r: any) => selectedIds.includes(r.studentId))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(rows.map((r: any) => r.studentId));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                  />
                </th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Admission No</th>
                <th className="py-2.5 px-3">Class</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Date Paid</th>
                <th className="py-2.5 px-3">Marked By</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3 text-right print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F0E6]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center font-mono text-[#6B645D]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Loading fee records...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center font-mono text-[#6B645D]">
                    No students found.
                  </td>
                </tr>
              ) : (
                rows.map((r: any) => (
                  <tr key={r.studentId}>
                    <td className="py-2 px-3 print:hidden">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r.studentId)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIds((prev) => [...prev, r.studentId]);
                          } else {
                            setSelectedIds((prev) =>
                              prev.filter((id) => id !== r.studentId)
                            );
                          }
                        }}
                      />
                    </td>
                    <td className="py-2 px-3 font-medium text-[#2C2825]">{r.fullName}</td>
                    <td className="py-2 px-3 font-mono text-[#6B645D]">
                      {r.admissionNumber}
                    </td>
                    <td className="py-2 px-3">{r.className}</td>
                    <td className="py-2 px-3">
                      {r.paid ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#E5EDE5] text-[#3F4E40] font-mono text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          PAID
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#F6EBEB] text-[#671B24] font-mono text-[10px]">
                          <XCircle className="w-3 h-3" />
                          UNPAID
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#6B645D]">
                      {r.paidAt ? new Date(r.paidAt).toLocaleDateString() : "-"}
                    </td>
                    <td className="py-2 px-3 text-[#6B645D]">{r.markedByName || "-"}</td>
                    <td className="py-2 px-3 font-mono text-[#6B645D]">
                      {r.paymentMethod || "-"}
                    </td>
                    <td className="py-2 px-3 text-right print:hidden">
                      {r.paid ? (
                        <button
                          type="button"
                          onClick={() =>
                            setUndoTarget({ id: r.studentId, name: r.fullName })
                          }
                          className="text-[11px] font-mono text-[#671B24] hover:underline cursor-pointer"
                        >
                          Undo
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setMarkModalIds([r.studentId])}
                          className="text-[11px] font-mono text-[#3F4E40] hover:underline cursor-pointer"
                        >
                          Mark as paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data?.success && data.total > 25 && (
          <div className="px-4 py-3 bg-[#FAF8F3] border-t border-[#E9E4D9] flex items-center justify-between text-xs font-mono print:hidden">
            <span>
              Page {data.page} of {Math.max(1, Math.ceil(data.total / data.pageSize))}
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
                disabled={page * 25 >= data.total}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 border border-[#D1CCC2] bg-white rounded-xs disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mark as Paid Modal */}
      {markModalIds && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setMarkModalIds(null)}
        >
          <form
            onSubmit={handleMarkPaidSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4 shadow-lg"
          >
            <h3 className="text-base font-serif font-bold text-[#2C2825]">
              Mark {markModalIds.length} Student(s) as Paid
            </h3>

            <div>
              <label className="block text-xs font-mono uppercase text-[#47423D] mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
              >
                <option value="Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="POS">POS</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#47423D] mb-1">
                Reference (Optional)
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Receipt or transfer ref"
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[#47423D] mb-1">
                Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note"
                className="w-full px-3 py-2 text-xs bg-[#FAF8F3] border border-[#D1CCC2] rounded-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMarkModalIds(null)}
                className="px-3 py-1.5 text-xs font-mono border border-[#D1CCC2] rounded-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 text-xs font-mono bg-[#3F4E40] text-white rounded-xs hover:bg-[#334034] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Saving..." : "Confirm Paid"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Undo Confirm Modal */}
      {undoTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setUndoTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4 shadow-lg"
          >
            <h3 className="text-base font-serif font-bold text-[#2C2825]">
              Undo Payment?
            </h3>
            <p className="text-xs text-[#6B645D]">
              This will mark <strong>{undoTarget.name}</strong> as UNPAID for this term.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUndoTarget(null)}
                className="px-3 py-1.5 text-xs font-mono border border-[#D1CCC2] rounded-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleUndoConfirm}
                className="px-4 py-1.5 text-xs font-mono bg-[#671B24] text-white rounded-xs disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Undoing..." : "Yes, Undo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
