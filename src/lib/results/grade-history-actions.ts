'use server';

import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';

function resolveAuthorizedSchoolId(
  session: { role: string; school_id: string | null },
  requestedSchoolId?: string | null
): string | null {
  if (session.role === 'platform_admin') {
    return requestedSchoolId || session.school_id || null;
  }
  if (session.role === 'school_admin') {
    return session.school_id;
  }
  return null;
}

export async function getStudentAcademicRecordAction(input: {
  schoolId?: string | null;
  studentId: string;
}) {
  const session = await getSession();
  if (!session) {
    return { success: false as const, message: 'Unauthorized.' };
  }

  const schoolId = resolveAuthorizedSchoolId(session, input.schoolId);
  if (!schoolId) {
    return { success: false as const, message: 'Forbidden: Admin privileges required.' };
  }

  const student = await prisma.student.findFirst({
    where: { id: input.studentId, school_id: schoolId },
    select: {
      id: true,
      full_name: true,
      admission_number: true,
      status: true,
      deletedAt: true,
      class: { select: { id: true, name: true } },
    },
  });

  if (!student) {
    return { success: false as const, message: 'Student not found.' };
  }

  const [results, statuses] = await Promise.all([
    prisma.result.findMany({
      where: { school_id: schoolId, student_id: student.id },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        term: { select: { id: true, session: true, term_number: true } },
      },
      orderBy: [
        { term: { session: 'desc' } },
        { term: { term_number: 'desc' } },
        { subject: { name: 'asc' } },
      ],
    }),
    prisma.studentTermStatus.findMany({
      where: { school_id: schoolId, student_id: student.id },
      select: {
        term_id: true,
        teacherComment: true,
        principalComment: true,
      },
    }),
  ]);

  const statusMap = new Map(statuses.map((s) => [s.term_id, s]));
  const termMap = new Map<
    string,
    {
      termId: string;
      session: string;
      termNumber: number;
      teacherComment: string | null;
      principalComment: string | null;
      subjects: Array<{
        subject: string;
        caScore: number | null;
        examScore: number | null;
        total: number | null;
        grade: string | null;
        remark: string | null;
      }>;
    }
  >();

  for (const r of results) {
    let group = termMap.get(r.term_id);
    if (!group) {
      const st = statusMap.get(r.term_id);
      group = {
        termId: r.term_id,
        session: r.term.session,
        termNumber: r.term.term_number,
        teacherComment: st?.teacherComment ?? null,
        principalComment: st?.principalComment ?? null,
        subjects: [],
      };
      termMap.set(r.term_id, group);
    }
    group.subjects.push({
      subject: r.subject.name,
      caScore: r.ca_score !== null ? Number(r.ca_score) : null,
      examScore: r.exam_score !== null ? Number(r.exam_score) : null,
      total: r.total !== null ? Number(r.total) : null,
      grade: r.grade,
      remark: r.remark,
    });
  }

  return {
    success: true as const,
    student,
    terms: Array.from(termMap.values()),
  };
}

export async function getGradeChangeLogAction(input: {
  schoolId?: string | null;
  studentId?: string;
  classId?: string;
  subjectId?: string;
  changedById?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}) {
  const session = await getSession();
  if (!session) {
    return { success: false as const, message: 'Unauthorized.' };
  }

  const schoolId = resolveAuthorizedSchoolId(session, input.schoolId);
  if (!schoolId) {
    return { success: false as const, message: 'Forbidden: Admin privileges required.' };
  }

  const page = Math.max(1, input.page || 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize || 25));

  const where: Record<string, unknown> = { schoolId };
  if (input.studentId) where.studentId = input.studentId;
  if (input.subjectId) where.subjectId = input.subjectId;
  if (input.changedById) where.changedById = input.changedById;
  if (input.classId) {
    where.student = { class_id: input.classId };
  }
  if (input.fromDate || input.toDate) {
    const changedAt: Record<string, Date> = {};
    if (input.fromDate) changedAt.gte = new Date(input.fromDate);
    if (input.toDate) {
      const end = new Date(input.toDate);
      end.setHours(23, 59, 59, 999);
      changedAt.lte = end;
    }
    where.changedAt = changedAt;
  }

  const [rows, total] = await Promise.all([
    prisma.gradeHistory.findMany({
      where,
      orderBy: { changedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        student: { select: { full_name: true, admission_number: true } },
      },
    }),
    prisma.gradeHistory.count({ where }),
  ]);

  const subjectIds = Array.from(new Set(rows.map((r) => r.subjectId)));
  const termIds = Array.from(new Set(rows.map((r) => r.termId)));
  const userIds = Array.from(new Set(rows.map((r) => r.changedById)));

  const [subjects, terms, users] = await Promise.all([
    subjectIds.length
      ? prisma.subject.findMany({
          where: { id: { in: subjectIds } },
          select: { id: true, name: true },
        })
      : [],
    termIds.length
      ? prisma.term.findMany({
          where: { id: { in: termIds } },
          select: { id: true, session: true, term_number: true },
        })
      : [],
    userIds.length
      ? prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true },
        })
      : [],
  ]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
  const termMap = new Map(
    terms.map((t) => [t.id, `Term ${t.term_number} (${t.session})`])
  );
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  return {
    success: true as const,
    rows: rows.map((r) => ({
      id: r.id,
      studentName: r.student.full_name,
      admissionNumber: r.student.admission_number,
      subjectName: subjectMap.get(r.subjectId) || r.subjectId,
      termLabel: termMap.get(r.termId) || r.termId,
      field: r.field,
      oldValue: r.oldValue,
      newValue: r.newValue,
      changedByName: userMap.get(r.changedById) || r.changedById,
      changedByRole: r.changedByRole,
      changedAt: r.changedAt.toISOString(),
      reason: r.reason,
    })),
    total,
    page,
    pageSize,
  };
}

export async function exportStudentAcademicRecordCsvAction(input: {
  schoolId?: string | null;
  studentId: string;
}) {
  const record = await getStudentAcademicRecordAction(input);
  if (!record.success) {
    return record;
  }

  const lines: string[] = [
    'Session,Term,Subject,CA Score,Exam Score,Total,Grade,Remark',
  ];

  for (const term of record.terms) {
    for (const s of term.subjects) {
      const cols = [
        term.session,
        `Term ${term.termNumber}`,
        `"${s.subject.replace(/"/g, '""')}"`,
        s.caScore ?? '',
        s.examScore ?? '',
        s.total ?? '',
        s.grade ?? '',
        `"${(s.remark || '').replace(/"/g, '""')}"`,
      ];
      lines.push(cols.join(','));
    }
  }

  return {
    success: true as const,
    filename: `${record.student.admission_number}-academic-record.csv`,
    csv: lines.join('\n'),
  };
}
