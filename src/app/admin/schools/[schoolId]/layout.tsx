import { Building2 } from 'lucide-react';

export const instant = false;
import {
  requirePlatformAdminSchool,
  getAdminSchoolList,
} from '@/lib/admin/school-context';
import AdminSchoolSwitcher from '@/components/admin/AdminSchoolSwitcher';

export default async function AdminSchoolLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const currentSchool = await requirePlatformAdminSchool(schoolId);
  const schools = await getAdminSchoolList();

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminSchoolSwitcher currentSchool={currentSchool} schools={schools} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="bg-white border border-gray-200 rounded-xl px-5 py-4 mb-6 flex items-center gap-4 shadow-sm">
          {currentSchool.logo_url ? (
            <img
              src={currentSchool.logo_url}
              alt={currentSchool.name}
              className="w-12 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-[#1E3A5F]" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900 truncate">
              {currentSchool.name}
            </h1>
            <p className="text-xs text-gray-500 truncate">
              Slug: {currentSchool.slug} &middot; Card: NGN{' '}
              {currentSchool.card_price.toLocaleString()} &middot; Share: NGN{' '}
              {currentSchool.platform_share.toLocaleString()}
            </p>
          </div>
        </div>

        <main key={currentSchool.id} className="pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
