import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';
import SchoolPaymentsClient from './SchoolPaymentsClient';
import SharesTabClient from '@/app/admin/SharesTabClient';

export const instant = false;

export default async function SchoolPaymentsPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const batches = await prisma.paymentBatch.findMany({
    where: { school_id: schoolId },
    orderBy: { created_at: 'desc' },
    include: {
      term: { select: { id: true, session: true, term_number: true } },
      confirmer: { select: { name: true, email: true } },
    },
  });

  return (
    <div className="space-y-8">
      <SchoolPaymentsClient
        schoolId={school.id}
        schoolName={school.name}
        initialBatches={batches.map((b) => ({
          id: b.id,
          students_count: b.students_count,
          amount_due: b.amount_due ? b.amount_due.toString() : '0',
          amount_received: b.amount_received ? b.amount_received.toString() : '0',
          status: b.status as 'PENDING' | 'CONFIRMED' | 'REJECTED',
          created_at: b.created_at.toISOString(),
          confirmed_at: b.confirmed_at ? b.confirmed_at.toISOString() : null,
          term: b.term,
          confirmer: b.confirmer
            ? { name: b.confirmer.name, email: b.confirmer.email ?? '' }
            : null,
        }))}
      />
      <SharesTabClient
        schools={[{ id: school.id, name: school.name, slug: school.slug }]}
        fixedSchoolId={school.id}
      />
    </div>
  );
}
