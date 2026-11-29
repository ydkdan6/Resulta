import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import TeachersClient from './TeachersClient';

export const instant = false;

export default async function SchoolTeachersPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const [teachers, classes, subjects, departments] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'teacher', school_id: schoolId },
      select: {
        id: true,
        name: true,
        email: true,
        must_change_password: true,
        teacherAssignments: {
          include: {
            class: { select: { id: true, name: true } },
            subject: { select: { id: true, name: true, code: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.class.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.subject.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    }),
    prisma.department.findMany({
      where: { school_id: schoolId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <TeachersClient
      schoolId={school.id}
      schoolName={school.name}
      initialTeachers={teachers.map((t) => ({ ...t, email: t.email ?? '' }))}
      classes={classes}
      subjects={subjects}
      departments={departments}
    />
  );
}
