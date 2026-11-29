import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import RosterManager, { type SchoolData } from '@/app/admin/RosterManager';

export const instant = false;

export default async function SchoolRosterPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  await requirePlatformAdminSchool(schoolId);

  const school = await prisma.school.findUniqueOrThrow({
    where: { id: schoolId },
    include: {
      classes: {
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      },
      subjects: {
        select: { id: true, name: true, code: true },
        orderBy: { name: 'asc' },
      },
      users: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      _count: {
        select: {
          classes: true,
          subjects: true,
          students: true,
        },
      },
    },
  });

  const schoolData: SchoolData = {
    id: school.id,
    name: school.name,
    slug: school.slug,
    logo_url: school.logo_url,
    classes: school.classes,
    subjects: school.subjects,
    users: school.users.map((u) => ({ ...u, email: u.email ?? '' })),
    _count: school._count,
    roster_confirmed_at: school.roster_confirmed_at
      ? school.roster_confirmed_at.toISOString()
      : null,
    roster_confirmed_count: school.roster_confirmed_count ?? null,
  };

  return <RosterManager schools={[schoolData]} fixedSchoolId={school.id} />;
}
