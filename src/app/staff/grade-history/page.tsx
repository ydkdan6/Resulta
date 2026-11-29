import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, LogOut } from 'lucide-react';
import GradeHistoryClient from '@/components/admin/GradeHistoryClient';

export const instant = false;

export default async function SchoolAdminGradeHistoryPage() {
  const session = await getSession();
  if (!session) redirect('/staff/login');
  if (session.role === 'teacher') redirect('/staff/my-classes');
  if (session.role !== 'school_admin' && session.role !== 'platform_admin') {
    redirect('/staff/login');
  }
  if (!session.school_id) redirect('/staff');

  const [school, students, classes, subjects, teachers] = await Promise.all([
    prisma.school.findUnique({
      where: { id: session.school_id },
      select: { name: true, logo_url: true },
    }),
    prisma.student.findMany({
      where: { school_id: session.school_id },
      select: { id: true, full_name: true, admission_number: true },
      orderBy: { full_name: 'asc' },
    }),
    prisma.class.findMany({
      where: { school_id: session.school_id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.subject.findMany({
      where: { school_id: session.school_id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { school_id: session.school_id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#2C2825] flex flex-col">
      <header className="border-b border-[#E9E4D9] bg-[#FFFFFF] print:hidden">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {school?.logo_url ? (
              <img
                src={school.logo_url}
                alt={`${school.name} logo`}
                className="w-8 h-8 rounded object-cover border border-[#E9E4D9] shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded bg-[#3F4E40] text-white flex items-center justify-center font-serif font-bold text-sm shrink-0">
                S
              </div>
            )}
            <div>
              <span className="font-semibold text-base text-[#2C2825] block leading-tight">
                {school?.name || 'School Admin Portal'}
              </span>
              <span className="text-[11px] font-mono text-[#6B645D]">
                School Admin: {session.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-xs text-[#6B645D] hover:text-[#2C2825] font-mono"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-xs text-[#6B645D] hover:text-[#671B24] font-mono cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 w-full flex-1">
        <GradeHistoryClient
          schoolId={session.school_id}
          students={students.map((s) => ({
            id: s.id,
            label: `${s.full_name} (${s.admission_number})`,
          }))}
          classes={classes.map((c) => ({ id: c.id, label: c.name }))}
          subjects={subjects.map((s) => ({ id: s.id, label: s.name }))}
          teachers={teachers.map((t) => ({ id: t.id, label: t.name }))}
        />
      </main>
    </div>
  );
}
