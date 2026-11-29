'use client';

import { useState } from 'react';
import { CreditCard, CheckCircle2 } from 'lucide-react';

interface BatchRow {
  id: string;
  students_count: number;
  amount_due: string;
  amount_received: string;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  created_at: string;
  confirmed_at: string | null;
  term: { id: string; session: string; term_number: number };
  confirmer: { name: string; email: string } | null;
}

interface SchoolPaymentsClientProps {
  schoolId: string;
  schoolName: string;
  initialBatches: BatchRow[];
}

export default function SchoolPaymentsClient({
  schoolName,
  initialBatches,
}: SchoolPaymentsClientProps) {
  const [batches, setBatches] = useState<BatchRow[]>(initialBatches);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleConfirm = async (batch: BatchRow) => {
    if (
      !confirm(
        `Confirm payment batch for ${schoolName} (${batch.term.session} Term ${batch.term.term_number}, ${batch.students_count} students)?`
      )
    ) {
      return;
    }
    setConfirmingId(batch.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/payment-batches/${batch.id}/confirm`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to confirm payment batch');
      } else {
        setBatches((prev) =>
          prev.map((b) =>
            b.id === batch.id
              ? { ...b, status: 'CONFIRMED', confirmed_at: new Date().toISOString() }
              : b
          )
        );
        setSuccess(`Payment batch confirmed for ${schoolName}`);
      }
    } catch {
      setError('Network error confirming payment batch');
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <CreditCard className="w-5 h-5 text-[#1E3A5F]" />
        <h2 className="text-base font-semibold text-gray-900">
          Payment Batches for {schoolName}
        </h2>
      </div>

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

      {batches.length === 0 ? (
        <p className="text-sm text-gray-500">
          No payment batches found for {schoolName}.
        </p>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg">
          {batches.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-sm"
            >
              <div>
                <div className="font-medium text-gray-900">
                  {b.term.session} &middot; Term {b.term.term_number} ({b.students_count}{' '}
                  students)
                </div>
                <div className="text-xs text-gray-500">
                  Due: NGN {Number(b.amount_due).toLocaleString()} &middot; Received: NGN{' '}
                  {Number(b.amount_received).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    b.status === 'CONFIRMED'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : b.status === 'REJECTED'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {b.status}
                </span>
                {b.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={confirmingId === b.id}
                    onClick={() => handleConfirm(b)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-lg hover:bg-[#162d4a] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {confirmingId === b.id ? 'Confirming...' : 'Confirm'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
