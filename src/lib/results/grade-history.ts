import type { Prisma } from '@prisma/client';

export interface GradeHistoryEntryInput {
  schoolId: string;
  studentId: string;
  subjectId: string;
  termId: string;
  field: string;
  oldValue: string | number | null | undefined;
  newValue: string | number | null | undefined;
  changedById: string;
  changedByRole: string;
  reason?: string | null;
}

/**
 * Appends GradeHistory rows inside an existing Prisma transaction.
 * Only logs fields whose stringified values actually changed.
 */
export async function recordGradeHistoryTx(
  tx: Prisma.TransactionClient,
  entries: GradeHistoryEntryInput[]
): Promise<void> {
  const rows = entries
    .map((e) => ({
      schoolId: e.schoolId,
      studentId: e.studentId,
      subjectId: e.subjectId,
      termId: e.termId,
      field: e.field,
      oldValue: e.oldValue !== null && e.oldValue !== undefined ? String(e.oldValue) : null,
      newValue: e.newValue !== null && e.newValue !== undefined ? String(e.newValue) : null,
      changedById: e.changedById,
      changedByRole: e.changedByRole,
      reason: e.reason ?? null,
    }))
    .filter((r) => r.oldValue !== r.newValue);

  if (rows.length === 0) return;

  await tx.gradeHistory.createMany({ data: rows });
}
