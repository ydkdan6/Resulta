"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { ChangePasswordSchema } from "@/lib/validation/password";
import { changeStaffPasswordAction } from "@/lib/auth/change-password-action";

interface ChangePasswordFormProps {
  mustChangePassword?: boolean;
}

export default function ChangePasswordForm({ mustChangePassword = false }: ChangePasswordFormProps) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});
    setSuccessToast(null);

    // Client-side Zod validation
    const parsed = ChangePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      const errors: typeof fieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof typeof fieldErrors;
        if (field && !errors[field]) {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const result = await changeStaffPasswordAction(parsed.data);

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setGeneralError(result.message || "Failed to update password.");
        return;
      }

      setSuccessToast(result.message || "Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch {
      setGeneralError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E4D9] rounded-sm p-6 sm:p-8 shadow-xs max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded bg-[#3F4E40]/10 text-[#3F4E40] flex items-center justify-center shrink-0">
          <KeyRound className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-lg font-serif font-bold text-[#2C2825] leading-tight">
            Change Password
          </h2>
          <p className="text-xs text-[#6B645D]">
            Update your account password. Must be at least 8 characters with a letter and a number.
          </p>
        </div>
      </div>

      {mustChangePassword && !successToast && (
        <div className="mb-6 p-3.5 bg-[#F6EBEB] border border-[#F0D5D5] rounded-sm flex items-start gap-2.5 text-xs text-[#671B24]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            You are currently using a temporary password. Please set a permanent password to continue.
          </span>
        </div>
      )}

      {generalError && (
        <div className="mb-6 p-3.5 bg-[#F6EBEB] border border-[#F0D5D5] rounded-sm flex items-start gap-2.5 text-xs text-[#671B24]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{generalError}</span>
        </div>
      )}

      {successToast && (
        <div
          role="status"
          className="mb-6 p-3.5 bg-[#E5EDE5] border border-[#D3DDD3] rounded-sm flex items-start gap-2.5 text-xs text-[#3F4E40]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successToast}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Current Password */}
        <div>
          <label
            htmlFor="currentPassword"
            className="block text-xs font-mono uppercase text-[#47423D] mb-1"
          >
            Current Password
          </label>
          <div className="relative">
            <input
              id="currentPassword"
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full px-3 py-2 pr-10 text-sm bg-[#FAF8F3] border border-[#D1CCC2] rounded-sm focus:outline-none focus:border-[#3F4E40]"
              placeholder="Enter current password"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
              className="absolute inset-y-0 right-0 px-3 flex items-center text-[#6B645D] hover:text-[#2C2825] cursor-pointer"
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.currentPassword && (
            <p className="mt-1 text-xs text-[#671B24]">{fieldErrors.currentPassword}</p>
          )}
        </div>

        {/* New Password */}
        <div>
          <label
            htmlFor="newPassword"
            className="block text-xs font-mono uppercase text-[#47423D] mb-1"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="newPassword"
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full px-3 py-2 pr-10 text-sm bg-[#FAF8F3] border border-[#D1CCC2] rounded-sm focus:outline-none focus:border-[#3F4E40]"
              placeholder="Min 8 chars, at least 1 letter & 1 number"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? "Hide new password" : "Show new password"}
              className="absolute inset-y-0 right-0 px-3 flex items-center text-[#6B645D] hover:text-[#2C2825] cursor-pointer"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.newPassword && (
            <p className="mt-1 text-xs text-[#671B24]">{fieldErrors.newPassword}</p>
          )}
        </div>

        {/* Confirm New Password */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-mono uppercase text-[#47423D] mb-1"
          >
            Confirm New Password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full px-3 py-2 pr-10 text-sm bg-[#FAF8F3] border border-[#D1CCC2] rounded-sm focus:outline-none focus:border-[#3F4E40]"
              placeholder="Re-enter new password"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              className="absolute inset-y-0 right-0 px-3 flex items-center text-[#6B645D] hover:text-[#2C2825] cursor-pointer"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-[#671B24]">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#3F4E40] text-white text-xs font-mono uppercase tracking-wider rounded-sm hover:bg-[#334034] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {loading ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
