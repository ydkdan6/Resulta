import { redirect, notFound } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';

export const ADMIN_LAST_SCHOOL_COOKIE = 'admin_last_school';

export interface AdminSchoolSummary {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
}

export interface AdminScopedSchool extends AdminSchoolSummary {
  card_price: number;
  platform_share: number;
  roster_confirmed_at: string | null;
  roster_confirmed_count: number | null;
}

export async function requirePlatformAdminSchool(schoolId: string): Promise<AdminScopedSchool> {
  const session = await getSession();
  if (!session || session.role !== 'platform_admin') {
    redirect('/admin/login');
  }

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: {
      id: true,
      name: true,
      slug: true,
      logo_url: true,
      card_price: true,
      platform_share: true,
      roster_confirmed_at: true,
      roster_confirmed_count: true,
    },
  });

  if (!school) {
    notFound();
  }

  return {
    id: school.id,
    name: school.name,
    slug: school.slug,
    logo_url: school.logo_url,
    card_price: Number(school.card_price),
    platform_share: Number(school.platform_share),
    roster_confirmed_at: school.roster_confirmed_at ? school.roster_confirmed_at.toISOString() : null,
    roster_confirmed_count: school.roster_confirmed_count ?? null,
  };
}

export async function getAdminSchoolList(): Promise<AdminSchoolSummary[]> {
  return prisma.school.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      logo_url: true,
    },
  });
}
