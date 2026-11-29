import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (session.role !== 'platform_admin') {
      return NextResponse.json({ error: 'Platform admin privileges required.' }, { status: 403 });
    }

    const { id: schoolId } = await params;
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: { id: true },
    });
    if (!school) {
      return NextResponse.json({ error: 'School not found.' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const code = typeof body?.code === 'string' ? body.code.trim() || null : null;

    if (!name) {
      return NextResponse.json({ error: 'Subject name is required.' }, { status: 400 });
    }

    const existing = await prisma.subject.findFirst({
      where: { school_id: schoolId, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: 'Subject already exists in this school.' }, { status: 409 });
    }

    const subject = await prisma.subject.create({
      data: {
        school_id: schoolId,
        name,
        code,
      },
      select: { id: true, name: true, code: true },
    });

    await prisma.auditLog.create({
      data: {
        school_id: schoolId,
        user_id: session.id,
        action: 'CREATE_SUBJECT',
        entity: 'Subject',
        entity_id: subject.id,
        new_values: { name: subject.name, code: subject.code },
      },
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create subject.' }, { status: 500 });
  }
}
