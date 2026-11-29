import { ShieldCheck } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requirePlatformAdminSchool } from '@/lib/admin/school-context';

export const instant = false;

export default async function SchoolAuditLogsPage({
  params,
}: {
  params: Promise<{ schoolId: string }>;
}) {
  const { schoolId } = await params;
  const school = await requirePlatformAdminSchool(schoolId);

  const logs = await prisma.auditLog.findMany({
    where: { school_id: schoolId },
    orderBy: { timestamp: 'desc' },
    take: 100,
    include: {
      user: { select: { name: true, email: true, role: true } },
    },
  });

  return (
    <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-[#3F4E40]" />
        <h2 className="text-base font-semibold text-[#2C2825]">
          Audit Logs for {school.name} (latest 100)
        </h2>
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-[#6B645D]">No audit log entries recorded for {school.name} yet.</p>
      ) : (
        <div className="overflow-x-auto border border-[#E9E4D9] rounded-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F3] border-b border-[#E9E4D9] text-[#6B645D] font-mono uppercase">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E4D9] text-[#2C2825]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF8F3]/60">
                  <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[#6B645D]">
                    {log.timestamp.toISOString().replace('T', ' ').slice(0, 19)} UTC
                  </td>
                  <td className="px-4 py-2.5">
                    {log.user ? `${log.user.name} (${log.user.role})` : 'System'}
                  </td>
                  <td className="px-4 py-2.5 font-mono">{log.action}</td>
                  <td className="px-4 py-2.5 text-[#6B645D]">
                    {log.entity} {log.entity_id ? `(${log.entity_id})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
