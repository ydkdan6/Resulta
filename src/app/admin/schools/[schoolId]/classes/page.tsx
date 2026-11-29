import { BookOpen } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';

export const instant = false;

export default async function SchoolClassesPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const [classes, subjects] = await Promise.all([
    prisma.class.findMany({
      where: { school_id: schoolId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        _count: { select: { students: true } },
      },
    }),
    prisma.subject.findMany({
      where: { school_id: schoolId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        code: true,
      },
    }),
  ]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            Classes in {school.name} ({classes.length})
          </h2>
        </div>
        {classes.length === 0 ? (
          <p className="text-sm text-[#6B645D]">No classes found.</p>
        ) : (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {classes.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-medium text-[#2C2825]">{c.name}</span>
                <span className="text-xs text-[#6B645D]">{c._count.students} students</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            Subjects in {school.name} ({subjects.length})
          </h2>
        </div>
        {subjects.length === 0 ? (
          <p className="text-sm text-[#6B645D]">No subjects found.</p>
        ) : (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {subjects.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-medium text-[#2C2825]">{s.name}</span>
                {s.code && <span className="text-xs font-mono text-[#6B645D]">{s.code}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
