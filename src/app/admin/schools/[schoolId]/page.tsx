import { redirect } from 'next/navigation';

export const instant = false;

export default async function AdminSchoolIndexPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  redirect(`/admin/schools/${schoolId}/roster`);
}
