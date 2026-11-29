import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import DepartmentsClient from './DepartmentsClient';

export const instant = false;

export default async function SchoolDepartmentsPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const departments = await prisma.department.findMany({
    where: { school_id: schoolId },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          students: true,
          teacherAssignments: true,
        },
      },
    },
  });

  return (
    <DepartmentsClient
      schoolId={school.id}
      schoolName={school.name}
      initialDepartments={departments}
    />
  );
}
