import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import GradingClient from './GradingClient';

export const instant = false;

export default async function SchoolGradingPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const schemes = await prisma.gradingScheme.findMany({
    where: { school_id: schoolId },
    orderBy: { created_at: 'desc' },
    select: {
      id: true,
      name: true,
      class_level: true,
      created_at: true,
    },
  });

  return (
    <GradingClient
      schoolId={school.id}
      schoolName={school.name}
      initialSchemes={schemes.map((s) => ({
        ...s,
        created_at: s.created_at.toISOString(),
      }))}
    />
  );
}
