import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { getTeacherAssignedClasses } from '@/lib/auth/scope';
import { prisma } from '@/lib/prisma';
import TeacherMyClassesClient from './TeacherMyClassesClient';
import StaffHeader from '@/components/staff/StaffHeader';

export const instant = false;

export default async function TeacherMyClassesPage() {
  const session = await getSession();

  if (!session) {
    redirect('/staff/login');
  }

  if (session.role !== 'teacher' && session.role !== 'school_admin' && session.role !== 'platform_admin') {
    redirect('/staff/login');
  }

  if (session.must_change_password) {
    redirect('/staff/my-classes/settings');
  }

  const [assignedClasses, school] = session.school_id
    ? await Promise.all([
        getTeacherAssignedClasses(session.id, session.school_id),
        prisma.school.findUnique({
          where: { id: session.school_id },
          select: { logo_url: true },
        }),
      ])
    : [[], null];

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#2C2825] flex flex-col justify-between overflow-x-hidden">
      <StaffHeader
        schoolName={session.school_name || 'School Staff Portal'}
        schoolLogo={school?.logo_url}
        fallbackInitial="T"
        roleLabel="Teacher"
        userName={session.name}
        userEmail={session.email}
        maxWidthClass="max-w-5xl"
        navItems={[
          { href: '/staff/my-classes', label: 'My Classes' },
          { href: '/staff/my-classes/settings', label: 'Settings' },
        ]}
      />

      {/* Main Workspace */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 w-full flex-1">
        {session.must_change_password && (
          <div className="mb-6 p-4 bg-[#F6EBEB] border border-[#F0D5D5] rounded-sm flex items-center justify-between text-xs text-[#671B24]">
            <div>
              <span className="font-semibold block mb-0.5 font-mono uppercase">Security Advisory</span>
              <p>You are using a temporary password provided by the platform administrator. Please update your password to secure your account.</p>
            </div>
            <a
              href="/staff/change-password"
              className="ml-4 px-3 py-1.5 bg-[#671B24] text-white rounded-sm font-mono text-xs hover:bg-[#52151D] transition-colors shrink-0"
            >
              Update Password
            </a>
          </div>
        )}

        {/* Main Workspace */}
        <TeacherMyClassesClient
          assignedClasses={assignedClasses}
          schoolName={session.school_name || undefined}
          userName={session.name}
          userRole={session.role}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E9E4D9] bg-[#FFFFFF] py-4 text-xs text-[#6B645D]">
        <div className="max-w-5xl mx-auto px-6 flex items-center justify-between">
          <span>{session.school_name || 'Resulta'} Staff Portal</span>
          <span className="font-mono text-[11px]">Teacher Access Only</span>
        </div>
      </footer>
    </div>
  );
}
