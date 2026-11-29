import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, LogOut, Settings } from 'lucide-react';
import ChangePasswordForm from '@/components/staff/ChangePasswordForm';
import NextTermBeginsCard from '@/components/staff/NextTermBeginsCard';

export const instant = false;

export default async function SchoolAdminSettingsPage() {
  const session = await getSession();

  if (!session) {
    redirect('/staff/login');
  }

  if (session.role === 'teacher') {
    redirect('/staff/my-classes/settings');
  }

  if (session.role !== 'school_admin' && session.role !== 'platform_admin') {
    redirect('/staff/login');
  }

  const [school, currentTerm] = session.school_id
    ? await Promise.all([
        prisma.school.findUnique({
          where: { id: session.school_id },
          select: { name: true, logo_url: true },
        }),
        prisma.term.findFirst({
          where: { school_id: session.school_id },
          orderBy: [{ session: 'desc' }, { term_number: 'desc' }],
          select: { id: true, session: true, term_number: true, nextTermBegins: true },
        }),
      ])
    : [null, null];

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#2C2825] flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-[#E9E4D9] bg-[#FFFFFF]">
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
                {school?.name || session.school_name || 'School Admin Portal'}
              </span>
              <span className="text-[11px] font-mono text-[#6B645D]">
                School Admin: {session.name} ({session.email})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/staff"
              className="inline-flex items-center gap-1.5 text-xs text-[#6B645D] hover:text-[#2C2825] font-mono transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </Link>

            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-xs text-[#6B645D] hover:text-[#671B24] font-mono transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8 w-full flex-1">
        <div className="mb-6 flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#6B645D]">
          <Settings className="w-3.5 h-3.5" />
          <span>Account Settings</span>
        </div>

        <div className="space-y-6">
          <ChangePasswordForm mustChangePassword={Boolean(session.must_change_password)} />

          {currentTerm && (
            <NextTermBeginsCard
              termId={currentTerm.id}
              termLabel={`Term ${currentTerm.term_number} (${currentTerm.session})`}
              initialDate={
                currentTerm.nextTermBegins
                  ? currentTerm.nextTermBegins.toISOString().slice(0, 10)
                  : null
              }
            />
          )}
        </div>
      </main>
    </div>
  );
}
