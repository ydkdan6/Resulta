'use server';

import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { getSession, createSessionToken } from '@/lib/auth/session';
import { verifyPassword, hashPassword } from '@/lib/auth/password';
import { ChangePasswordSchema } from '@/lib/validation/password';

export interface ChangePasswordResult {
  success: boolean;
  message?: string;
  fieldErrors?: {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  };
}

// Simple in-memory rate limiter for failed password change attempts
const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export async function changeStaffPasswordAction(
  input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }
): Promise<ChangePasswordResult> {
  const session = await getSession();
  if (!session) {
    return { success: false, message: 'You must be signed in to change your password.' };
  }

  if (
    session.role !== 'school_admin' &&
    session.role !== 'teacher' &&
    session.role !== 'platform_admin'
  ) {
    return { success: false, message: 'Unauthorized role.' };
  }

  // Check rate limit
  const now = Date.now();
  const record = failedAttempts.get(session.id);
  if (record && record.lockedUntil > now) {
    const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      success: false,
      message: `Too many failed attempts. Please try again in ${remainingSec} seconds.`,
    };
  }

  // Validate with Zod
  const parsed = ChangePasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: ChangePasswordResult['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof NonNullable<ChangePasswordResult['fieldErrors']>;
      if (field && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return {
      success: false,
      message: 'Please fix the validation errors below.',
      fieldErrors,
    };
  }

  const { currentPassword, newPassword } = parsed.data;

  // Scope lookup to the user's own record (and school for multi-tenant safety)
  const user = await prisma.user.findFirst({
    where: {
      id: session.id,
      ...(session.school_id ? { school_id: session.school_id } : {}),
    },
    select: {
      id: true,
      password_hash: true,
      school_id: true,
    },
  });

  if (!user) {
    return { success: false, message: 'Account not found.' };
  }

  const isValid = await verifyPassword(currentPassword, user.password_hash);
  if (!isValid) {
    // Short delay + track failed attempts
    await new Promise((resolve) => setTimeout(resolve, 400));
    const current = failedAttempts.get(session.id) || { count: 0, lockedUntil: 0 };
    const nextCount = current.count + 1;
    failedAttempts.set(session.id, {
      count: nextCount,
      lockedUntil: nextCount >= MAX_ATTEMPTS ? Date.now() + LOCK_WINDOW_MS : 0,
    });

    return {
      success: false,
      message: 'Current password is incorrect.',
      fieldErrors: { currentPassword: 'Current password is incorrect.' },
    };
  }

  // Clear failed attempts on success
  failedAttempts.delete(session.id);

  const newHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      password_hash: newHash,
      must_change_password: false,
    },
  });

  // Refresh the session cookie with must_change_password: false
  const updatedToken = await createSessionToken({
    ...session,
    must_change_password: false,
  });

  const cookieStore = await cookies();
  cookieStore.set('resulta_session', updatedToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return {
    success: true,
    message: 'Password updated successfully.',
  };
}
