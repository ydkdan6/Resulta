'use server';

import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';

function resolveFeeSchoolId(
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

export async function getFeeTrackingDataAction(input: {
  schoolId?: string;
  termId: string;
  classId?: string;
  status?: 'ALL' | 'PAID' | 'UNPAID';
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const session = await getSession();
  if (!session) {
    return { success: false as const, message: 'Unauthorized.' };
  }
  const schoolId = resolveFeeSchoolId(session, input.schoolId);
  if (!schoolId) {
    return { success: false as const, message: 'School administrator privileges required.' };
  }
  const page = Math.max(1, input.page || 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize || 25));

  const studentWhere: Record<string, unknown> = {
    school_id: schoolId,
    deletedAt: null,
  };
  if (input.classId) {
    studentWhere.class_id = input.classId;
  }
  if (input.search?.trim()) {
    const q = input.search.trim();
    studentWhere.OR = [
      { full_name: { contains: q, mode: 'insensitive' } },
      { admission_number: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (input.status === 'PAID') {
    studentWhere.termStatuses = {
      some: { term_id: input.termId, fees_paid: true },
    };
  } else if (input.status === 'UNPAID') {
    studentWhere.termStatuses = {
      none: { term_id: input.termId, fees_paid: true },
    };
  }

  const [totalSchoolStudents, paidSchoolStudents, filteredTotal, students] =
    await Promise.all([
      prisma.student.count({ where: { school_id: schoolId, deletedAt: null } }),
      prisma.studentTermStatus.count({
        where: { school_id: schoolId, term_id: input.termId, fees_paid: true },
      }),
      prisma.student.count({ where: studentWhere }),
      prisma.student.findMany({
        where: studentWhere,
        orderBy: [{ class: { name: 'asc' } }, { full_name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          class: { select: { id: true, name: true } },
          termStatuses: {
            where: { term_id: input.termId },
            select: {
              fees_paid: true,
              paidAt: true,
              markedById: true,
              paymentMethod: true,
              reference: true,
              note: true,
            },
          },
        },
      }),
    ]);

  const markerIds = Array.from(
    new Set(
      students
        .map((s) => s.termStatuses[0]?.markedById)
        .filter((id): id is string => Boolean(id))
    )
  );
  const markers = markerIds.length
    ? await prisma.user.findMany({
        where: { id: { in: markerIds } },
        select: { id: true, name: true },
      })
    : [];
  const markerMap = new Map(markers.map((m) => [m.id, m.name]));

  const unpaidSchoolStudents = Math.max(0, totalSchoolStudents - paidSchoolStudents);
  const percentagePaid =
    totalSchoolStudents > 0
      ? Math.round((paidSchoolStudents / totalSchoolStudents) * 100)
      : 0;

  return {
    success: true as const,
    summary: {
      totalStudents: totalSchoolStudents,
      paidCount: paidSchoolStudents,
      unpaidCount: unpaidSchoolStudents,
      percentagePaid,
    },
    rows: students.map((s) => {
      const st = s.termStatuses[0];
      return {
        studentId: s.id,
        fullName: s.full_name,
        admissionNumber: s.admission_number,
        className: s.class.name,
        paid: Boolean(st?.fees_paid),
        paidAt: st?.paidAt ? st.paidAt.toISOString() : null,
        markedByName: st?.markedById ? markerMap.get(st.markedById) || 'Admin' : null,
        paymentMethod: st?.paymentMethod || null,
        reference: st?.reference || null,
        note: st?.note || null,
      };
    }),
    total: filteredTotal,
    page,
    pageSize,
  };
}

export async function markStudentsPaidAction(input: {
  schoolId?: string;
  termId: string;
  studentIds: string[];
  paymentMethod: string;
  reference?: string;
  note?: string;
}) {
  const session = await getSession();
  if (!session) {
    return { success: false as const, message: 'Unauthorized.' };
  }
  const schoolId = resolveFeeSchoolId(session, input.schoolId);
  if (!schoolId) {
    return { success: false as const, message: 'Only School Admins can mark payments.' };
  }
  if (!input.studentIds.length) {
    return { success: false as const, message: 'No students selected.' };
  }
  const [term, students] = await Promise.all([
    prisma.term.findFirst({
      where: { id: input.termId, school_id: schoolId },
      select: { id: true, session: true, term_number: true },
    }),
    prisma.student.findMany({
      where: { id: { in: input.studentIds }, school_id: schoolId },
      select: { id: true, full_name: true, admission_number: true },
    }),
  ]);

  if (!term) {
    return { success: false as const, message: 'Term not found.' };
  }
  if (students.length === 0) {
    return { success: false as const, message: 'No valid students found.' };
  }

  const now = new Date();
  await prisma.$transaction(
    students.map((s) =>
      prisma.studentTermStatus.upsert({
        where: {
          student_id_term_id: { student_id: s.id, term_id: term.id },
        },
        create: {
          school_id: schoolId,
          student_id: s.id,
          term_id: term.id,
          fees_paid: true,
          paidAt: now,
          markedById: session.id,
          paymentMethod: input.paymentMethod,
          reference: input.reference?.trim() || null,
          note: input.note?.trim() || null,
        },
        update: {
          fees_paid: true,
          paidAt: now,
          markedById: session.id,
          paymentMethod: input.paymentMethod,
          reference: input.reference?.trim() || null,
          note: input.note?.trim() || null,
        },
      })
    )
  );

  const studentSummary =
    students.length === 1
      ? `${students[0].full_name} (${students[0].admission_number})`
      : `${students.length} students`;

  await prisma.auditLog.create({
    data: {
      school_id: schoolId,
      user_id: session.id,
      action: 'FEE_MARKED_PAID',
      entity: 'StudentTermStatus',
      entity_id: students.length === 1 ? students[0].id : term.id,
      reason: `Marked ${studentSummary} as PAID for Term ${term.term_number} (${term.session}) via ${input.paymentMethod}`,
    },
  });

  return {
    success: true as const,
    message: `Marked ${students.length} student(s) as paid.`,
  };
}

export async function undoStudentPaidAction(input: {
  schoolId?: string;
  termId: string;
  studentId: string;
}) {
  const session = await getSession();
  if (!session) {
    return { success: false as const, message: 'Unauthorized.' };
  }
  const schoolId = resolveFeeSchoolId(session, input.schoolId);
  if (!schoolId) {
    return { success: false as const, message: 'Only School Admins can undo payments.' };
  }
  const [term, student] = await Promise.all([
    prisma.term.findFirst({
      where: { id: input.termId, school_id: schoolId },
      select: { id: true, session: true, term_number: true },
    }),
    prisma.student.findFirst({
      where: { id: input.studentId, school_id: schoolId },
      select: { id: true, full_name: true, admission_number: true },
    }),
  ]);

  if (!term || !student) {
    return { success: false as const, message: 'Record not found.' };
  }

  await prisma.studentTermStatus.updateMany({
    where: {
      school_id: schoolId,
      student_id: student.id,
      term_id: term.id,
    },
    data: {
      fees_paid: false,
      paidAt: null,
      markedById: null,
      paymentMethod: null,
      reference: null,
      note: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      school_id: schoolId,
      user_id: session.id,
      action: 'FEE_PAYMENT_UNDONE',
      entity: 'StudentTermStatus',
      entity_id: student.id,
      reason: `Undid fee payment for ${student.full_name} (${student.admission_number}) for Term ${term.term_number} (${term.session})`,
    },
  });

  return { success: true as const, message: `Payment undone for ${student.full_name}.` };
}

export async function exportFeesCsvAction(input: {
  schoolId?: string;
  termId: string;
  classId?: string;
  status?: 'ALL' | 'PAID' | 'UNPAID';
  search?: string;
}) {
  const data = await getFeeTrackingDataAction({
    ...input,
    page: 1,
    pageSize: 5000,
  });
  if (!data.success) return data;

  const lines = [
    'Student Name,Admission Number,Class,Status,Date Paid,Marked By,Method,Reference',
  ];
  for (const r of data.rows) {
    lines.push(
      [
        `"${r.fullName.replace(/"/g, '""')}"`,
        r.admissionNumber,
        `"${r.className.replace(/"/g, '""')}"`,
        r.paid ? 'PAID' : 'UNPAID',
        r.paidAt ? new Date(r.paidAt).toLocaleDateString() : '',
        `"${(r.markedByName || '').replace(/"/g, '""')}"`,
        r.paymentMethod || '',
        `"${(r.reference || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
  }

  return {
    success: true as const,
    filename: 'fee-tracking.csv',
    csv: lines.join('\n'),
  };
}
