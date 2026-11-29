"use client";

import { useState } from "react";
import { Calendar, Save, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { saveNextTermBeginsAction } from "@/lib/results/comments-actions";

interface NextTermBeginsCardProps {
  termId: string;
  termLabel: string;
  initialDate: string | null; // YYYY-MM-DD
}

export default function NextTermBeginsCard({
  termId,
  termLabel,
  initialDate,
}: NextTermBeginsCardProps) {
  const [dateValue, setDateValue] = useState(initialDate || "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);

    try {
      const res = await saveNextTermBeginsAction({
        termId,
        nextTermBegins: dateValue || null,
      });
      if (!res.success) {
        setError(res.message || "Failed to save date.");
      } else {
        setSuccess(res.message || "Next term begins date updated.");
      }
    } catch {
      setError("Unexpected error saving date.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E4D9] rounded-sm p-6 sm:p-8 shadow-xs max-w-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded bg-[#3F4E40]/10 text-[#3F4E40] flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-lg font-serif font-bold text-[#2C2825] leading-tight">
            Next Term Begins
          </h2>
          <p className="text-xs text-[#6B645D]">
            Resumption date displayed on report cards for {termLabel}.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-[#F6EBEB] border border-[#F0D5D5] rounded-sm flex items-center gap-2 text-xs text-[#671B24]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-[#E5EDE5] border border-[#D3DDD3] rounded-sm flex items-center gap-2 text-xs text-[#3F4E40]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label
            htmlFor="nextTermBegins"
            className="block text-xs font-mono uppercase text-[#47423D] mb-1"
          >
            Resumption Date
          </label>
          <input
            id="nextTermBegins"
            type="date"
            value={dateValue}
            onChange={(e) => setDateValue(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#D1CCC2] rounded-sm focus:outline-none focus:border-[#3F4E40]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F4E40] text-white text-xs font-mono uppercase tracking-wider rounded-sm hover:bg-[#334034] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          Save Date
        </button>
      </form>
    </div>
  );
}
