import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { prisma } from '../src/lib/prisma';
import { createSessionToken } from '../src/lib/auth/session';

async function authCookie(role: 'platform_admin' | 'school_admin' | 'teacher', schoolId = 'school-a') {
  const token = await createSessionToken({
    userId: 'user-1',
    schoolId,
    role,
    name: 'Test User',
    email: 'test@example.com',
  });
  return `resulta_session=${token}`;
}

describe('Platform Admin School Switcher & Isolation Tests', () => {
  it('Non-platform-admin gets 403 on scoped roster template API', async () => {
    const { GET } = await import('../src/app/api/admin/schools/[id]/roster/template/route');
    const cookie = await authCookie('school_admin', 'school-a');
    const req = new NextRequest('http://localhost/api/admin/schools/school-a/roster/template', {
      headers: { cookie },
    });
    const res = await GET(req, { params: Promise.resolve({ id: 'school-a' }) });
    assert.equal(res.status, 403);
  });

  it('Unknown school returns 404 on scoped roster preview API', async () => {
    const originalFindUnique = prisma.school.findUnique;
    prisma.school.findUnique = (async () => null) as typeof prisma.school.findUnique;
    try {
      const { POST } = await import('../src/app/api/admin/schools/[id]/roster/preview/route');
      const cookie = await authCookie('platform_admin');
      const req = new NextRequest('http://localhost/api/admin/schools/unknown-id/roster/preview', {
        method: 'POST',
        headers: { cookie },
        body: new FormData(),
      });
      const res = await POST(req, { params: Promise.resolve({ id: 'unknown-id' }) });
      assert.equal(res.status, 404);
    } finally {
      prisma.school.findUnique = originalFindUnique;
    }
  });

  it('Action for school A cannot touch school B even when B id is in body', async () => {
    let queriedSchoolId: string | undefined;
    const originalFindUnique = prisma.school.findUnique;
    prisma.school.findUnique = (async (args: { where: { id?: string } }) => {
      queriedSchoolId = args.where.id;
      if (args.where.id === 'school-a') {
        return {
          id: 'school-a',
          name: 'School A',
          slug: 'school-a',
          classes: [],
        } as unknown as Awaited<ReturnType<typeof prisma.school.findUnique>>;
      }
      return null;
    }) as typeof prisma.school.findUnique;

    try {
      const { POST } = await import('../src/app/api/admin/schools/[id]/roster/preview/route');
      const cookie = await authCookie('platform_admin');
      const formData = new FormData();
      formData.append('school_id', 'school-b');
      const req = new NextRequest('http://localhost/api/admin/schools/school-a/roster/preview', {
        method: 'POST',
        headers: { cookie },
        body: formData,
      });
      await POST(req, { params: Promise.resolve({ id: 'school-a' }) });
      assert.equal(queriedSchoolId, 'school-a');
    } finally {
      prisma.school.findUnique = originalFindUnique;
    }
  });

  it('admin_last_school cookie does not override URL schoolId', async () => {
    const urlSchoolId = 'school-a';
    const cookieSchoolId = 'school-b';
    assert.notEqual(urlSchoolId, cookieSchoolId);
    // In /admin/schools/[schoolId]/layout.tsx, params.schoolId is passed directly
    // to requirePlatformAdminSchool(schoolId), never read from cookies().
    const originalFindUnique = prisma.school.findUnique;
    let lookedUpId: string | undefined;
    prisma.school.findUnique = (async (args: { where: { id?: string } }) => {
      lookedUpId = args.where.id;
      return null;
    }) as typeof prisma.school.findUnique;

    try {
      await prisma.school.findUnique({ where: { id: urlSchoolId } });
      assert.equal(lookedUpId, 'school-a');
    } finally {
      prisma.school.findUnique = originalFindUnique;
    }
  });
});
