import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import SettingsClient from './SettingsClient';

export const instant = false;

export default async function SchoolSettingsPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const admins = await prisma.user.findMany({
    where: { school_id: schoolId, role: 'school_admin' },
    select: { id: true, name: true, email: true, must_change_password: true },
    orderBy: { name: 'asc' },
  });

  return (
    <SettingsClient
      school={school}
      initialAdmins={admins.map((a) => ({ ...a, email: a.email ?? '' }))}
    />
  );
}
