import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import FeeTrackingClient from '@/components/admin/FeeTrackingClient';

export const instant = false;

export default async function PlatformAdminFeesPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  await requirePlatformAdminSchool(schoolId);

  const [terms, classes] = await Promise.all([
    prisma.term.findMany({
      where: { school_id: schoolId },
      orderBy: [{ session: 'desc' }, { term_number: 'desc' }],
      select: { id: true, session: true, term_number: true },
    }),
    prisma.class.findMany({
      where: { school_id: schoolId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <FeeTrackingClient
      schoolId={schoolId}
      terms={terms.map((t) => ({
        id: t.id,
        label: `Term ${t.term_number} (${t.session})`,
      }))}
      defaultTermId={terms[0]?.id || ''}
      classes={classes.map((c) => ({ id: c.id, label: c.name }))}
    />
  );
}
