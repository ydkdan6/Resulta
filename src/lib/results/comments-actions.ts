'use server';

import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';
import { generateComment, CommentRole } from '@/lib/comments';
import { CommentSource } from '@prisma/client';

export interface ActionResult {
  success: boolean;
  message?: string;
}

export async function saveStudentCommentAction(input: {
  studentId: string;
  termId: string;
  role: CommentRole;
  comment: string;
  source: 'AUTO' | 'MANUAL';
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.school_id) {
    return { success: false, message: 'Unauthorized.' };
  }

  if (input.role === 'principal') {
    if (session.role !== 'school_admin' && session.role !== 'platform_admin') {
      return { success: false, message: 'Only school administrators can set principal comments.' };
    }
  } else {
    if (
      session.role !== 'teacher' &&
      session.role !== 'school_admin' &&
      session.role !== 'platform_admin'
    ) {
      return { success: false, message: 'Unauthorized role.' };
    }
  }

  const student = await prisma.student.findFirst({
    where: { id: input.studentId, school_id: session.school_id },
    select: { id: true, class_id: true },
  });

  if (!student) {
    return { success: false, message: 'Student not found in your school.' };
  }

  if (session.role === 'teacher') {
    const assignment = await prisma.teacherAssignment.findFirst({
      where: {
        teacher_id: session.id,
        school_id: session.school_id,
        class_id: student.class_id,
      },
      select: { id: true },
    });
    if (!assignment) {
      return { success: false, message: 'You can only comment on students in your assigned classes.' };
    }
  }

  const trimmed = input.comment.trim();
  const sourceValue = input.source === 'AUTO' ? CommentSource.AUTO : CommentSource.MANUAL;

  await prisma.studentTermStatus.upsert({
    where: {
      student_id_term_id: {
        student_id: input.studentId,
        term_id: input.termId,
      },
    },
    create: {
      school_id: session.school_id,
      student_id: input.studentId,
      term_id: input.termId,
      ...(input.role === 'teacher'
        ? { teacherComment: trimmed || null, teacherCommentSource: sourceValue }
        : { principalComment: trimmed || null, principalCommentSource: sourceValue }),
    },
    update:
      input.role === 'teacher'
        ? { teacherComment: trimmed || null, teacherCommentSource: sourceValue }
        : { principalComment: trimmed || null, principalCommentSource: sourceValue },
  });

  return { success: true, message: 'Comment saved.' };
}

export async function bulkAutoGenerateCommentsAction(input: {
  classId: string;
  termId: string;
  role: CommentRole;
  overwriteManual?: boolean;
}): Promise<ActionResult & { updatedCount?: number; skippedManualCount?: number }> {
  const session = await getSession();
  if (!session || !session.school_id) {
    return { success: false, message: 'Unauthorized.' };
  }

  if (input.role === 'principal') {
    if (session.role !== 'school_admin' && session.role !== 'platform_admin') {
      return { success: false, message: 'Only school administrators can generate principal comments.' };
    }
  } else {
    if (
      session.role !== 'teacher' &&
      session.role !== 'school_admin' &&
      session.role !== 'platform_admin'
    ) {
      return { success: false, message: 'Unauthorized role.' };
    }
    if (session.role === 'teacher') {
      const assignment = await prisma.teacherAssignment.findFirst({
        where: {
          teacher_id: session.id,
          school_id: session.school_id,
          class_id: input.classId,
        },
        select: { id: true },
      });
      if (!assignment) {
        return { success: false, message: 'You can only generate comments for your assigned classes.' };
      }
    }
  }

  const students = await prisma.student.findMany({
    where: { school_id: session.school_id, class_id: input.classId },
    select: {
      id: true,
      full_name: true,
      results: {
        where: { term_id: input.termId },
        select: {
          total: true,
          subject: { select: { name: true } },
        },
      },
      termStatuses: {
        where: { term_id: input.termId },
        select: {
          teacherCommentSource: true,
          principalCommentSource: true,
        },
      },
    },
  });

  let updatedCount = 0;
  let skippedManualCount = 0;

  for (const student of students) {
    const existingStatus = student.termStatuses[0];
    const existingSource =
      input.role === 'teacher'
        ? existingStatus?.teacherCommentSource
        : existingStatus?.principalCommentSource;

    if (existingSource === CommentSource.MANUAL && !input.overwriteManual) {
      skippedManualCount++;
      continue;
    }

    const numericTotals = student.results
      .map((r) => ({
        score: r.total !== null ? Number(r.total) : null,
        name: r.subject.name,
      }))
      .filter((r): r is { score: number; name: string } => r.score !== null);

    if (numericTotals.length === 0) continue;

    const average =
      numericTotals.reduce((sum, r) => sum + r.score, 0) / numericTotals.length;

    const weakest = numericTotals.reduce((min, cur) =>
      cur.score < min.score ? cur : min
    );

    const comment = generateComment(input.role, average, student.full_name, {
      studentId: student.id,
      weakestSubject: weakest,
    });

    await prisma.studentTermStatus.upsert({
      where: {
        student_id_term_id: {
          student_id: student.id,
          term_id: input.termId,
        },
      },
      create: {
        school_id: session.school_id,
        student_id: student.id,
        term_id: input.termId,
        ...(input.role === 'teacher'
          ? { teacherComment: comment, teacherCommentSource: CommentSource.AUTO }
          : { principalComment: comment, principalCommentSource: CommentSource.AUTO }),
      },
      update:
        input.role === 'teacher'
          ? { teacherComment: comment, teacherCommentSource: CommentSource.AUTO }
          : { principalComment: comment, principalCommentSource: CommentSource.AUTO },
    });

    updatedCount++;
  }

  return {
    success: true,
    updatedCount,
    skippedManualCount,
    message: `Generated ${updatedCount} comment(s)${
      skippedManualCount > 0 ? ` (${skippedManualCount} manual kept)` : ''
    }.`,
  };
}

export async function saveNextTermBeginsAction(input: {
  termId: string;
  nextTermBegins: string | null;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !session.school_id) {
    return { success: false, message: 'Unauthorized.' };
  }

  if (session.role !== 'school_admin' && session.role !== 'platform_admin') {
    return { success: false, message: 'Only school administrators can set the next term date.' };
  }

  const parsedDate = input.nextTermBegins ? new Date(input.nextTermBegins) : null;
  if (parsedDate && Number.isNaN(parsedDate.getTime())) {
    return { success: false, message: 'Invalid date format.' };
  }

  const updated = await prisma.term.updateMany({
    where: { id: input.termId, school_id: session.school_id },
    data: { nextTermBegins: parsedDate },
  });

  if (updated.count === 0) {
    return { success: false, message: 'Term not found in your school.' };
  }

  return { success: true, message: 'Next term begins date updated.' };
}
