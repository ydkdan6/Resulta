import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import GradeHistoryClient from '@/components/admin/GradeHistoryClient';

export const instant = false;

export default async function PlatformAdminGradeHistoryPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  await requirePlatformAdminSchool(schoolId);

  const [students, classes, subjects, teachers] = await Promise.all([
    prisma.student.findMany({
      where: { school_id: schoolId },
      select: { id: true, full_name: true, admission_number: true },
      orderBy: { full_name: 'asc' },
    }),
    prisma.class.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.subject.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <GradeHistoryClient
      schoolId={schoolId}
      students={students.map((s) => ({
        id: s.id,
        label: `${s.full_name} (${s.admission_number})`,
      }))}
      classes={classes.map((c) => ({ id: c.id, label: c.name }))}
      subjects={subjects.map((s) => ({ id: s.id, label: s.name }))}
      teachers={teachers.map((t) => ({ id: t.id, label: t.name }))}
    />
  );
}
