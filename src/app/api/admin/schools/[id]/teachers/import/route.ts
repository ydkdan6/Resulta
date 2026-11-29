import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function splitList(val: string | undefined): string[] {
  if (!val) return [];
  return val
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function GET(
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
      select: { id: true, slug: true },
    });
    if (!school) {
      return NextResponse.json({ error: 'School not found.' }, { status: 404 });
    }

    const csv = [
      'name,email,classes,departments,subjects',
      'Jane Doe,jane.doe@school.com,"JSS 1; JSS 2","Science; Arts","Mathematics; English"',
    ].join('\n');

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${school.slug}-teachers-template.csv"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate template.' }, { status: 500 });
  }
}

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
      select: { id: true, name: true },
    });
    if (!school) {
      return NextResponse.json({ error: 'School not found.' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'CSV file is required.' }, { status: 400 });
    }

    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return NextResponse.json(
        { error: 'CSV must include a header row and at least one teacher row.' },
        { status: 400 }
      );
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idxName = headers.indexOf('name');
    const idxEmail = headers.indexOf('email');
    const idxClasses = headers.indexOf('classes');
    const idxDepartments = headers.indexOf('departments');
    const idxSubjects = headers.indexOf('subjects');

    if (idxName === -1 || idxEmail === -1) {
      return NextResponse.json(
        { error: 'CSV must include "name" and "email" columns.' },
        { status: 400 }
      );
    }

    const [schoolClasses, schoolSubjects, schoolDepts] = await Promise.all([
      prisma.class.findMany({ where: { school_id: schoolId }, select: { id: true, name: true } }),
      prisma.subject.findMany({ where: { school_id: schoolId }, select: { id: true, name: true } }),
      prisma.department.findMany({ where: { school_id: schoolId }, select: { id: true, name: true } }),
    ]);

    const classMap = new Map(schoolClasses.map((c) => [c.name.toLowerCase(), c.id]));
    const subjectMap = new Map(schoolSubjects.map((s) => [s.name.toLowerCase(), s.id]));
    const deptMap = new Map(schoolDepts.map((d) => [d.name.toLowerCase(), d.id]));

    let importedTeachers = 0;
    let createdAssignments = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const name = cols[idxName]?.trim();
      const email = cols[idxEmail]?.trim().toLowerCase();
      const password = 'TempPass123!';
      const classNames = idxClasses !== -1 ? splitList(cols[idxClasses]) : [];
      const deptNames = idxDepartments !== -1 ? splitList(cols[idxDepartments]) : [];
      const subjectNames = idxSubjects !== -1 ? splitList(cols[idxSubjects]) : [];

      if (!name || !email) {
        errors.push(`Row ${i + 1}: missing name or email.`);
        continue;
      }

      let teacher = await prisma.user.findFirst({
        where: { email, school_id: schoolId },
        select: { id: true, role: true },
      });

      if (!teacher) {
        const password_hash = await hashPassword(password);
        teacher = await prisma.user.create({
          data: {
            school_id: schoolId,
            name,
            email,
            password_hash,
            role: 'teacher',
            must_change_password: true,
          },
          select: { id: true, role: true },
        });
        importedTeachers++;
      }

      const resolvedClassIds = classNames
        .map((n) => classMap.get(n.toLowerCase()))
        .filter((id): id is string => Boolean(id));
      const resolvedSubjectIds = subjectNames
        .map((n) => subjectMap.get(n.toLowerCase()))
        .filter((id): id is string => Boolean(id));
      const resolvedDeptIds: (string | null)[] =
        deptNames.length > 0
          ? deptNames
              .map((n) => deptMap.get(n.toLowerCase()))
              .filter((id): id is string => Boolean(id))
          : [null];

      for (const classId of resolvedClassIds) {
        for (const subjectId of resolvedSubjectIds) {
          for (const deptId of resolvedDeptIds) {
            const exists = await prisma.teacherAssignment.findFirst({
              where: {
                school_id: schoolId,
                teacher_id: teacher.id,
                class_id: classId,
                subject_id: subjectId,
                department_id: deptId,
              },
              select: { id: true },
            });
            if (!exists) {
              await prisma.teacherAssignment.create({
                data: {
                  school_id: schoolId,
                  teacher_id: teacher.id,
                  class_id: classId,
                  subject_id: subjectId,
                  department_id: deptId,
                },
              });
              createdAssignments++;
            }
          }
        }
      }
    }

    await prisma.auditLog.create({
      data: {
        school_id: schoolId,
        user_id: session.id,
        action: 'BULK_IMPORT_TEACHERS',
        entity: 'User',
        entity_id: schoolId,
        new_values: { importedTeachers, createdAssignments },
      },
    });

    return NextResponse.json({
      success: true,
      imported_teachers: importedTeachers,
      created_assignments: createdAssignments,
      errors,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to import teachers.' }, { status: 500 });
  }
}
