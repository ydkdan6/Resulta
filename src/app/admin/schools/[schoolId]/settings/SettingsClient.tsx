'use client';

import { useState } from 'react';
import { Settings, ShieldCheck, Plus } from 'lucide-react';
import type { AdminScopedSchool } from '@/lib/admin/school-context';

interface SchoolAdminRow {
  id: string;
  name: string;
  email: string;
  must_change_password: boolean;
}

interface SettingsClientProps {
  school: AdminScopedSchool;
  initialAdmins: SchoolAdminRow[];
}

export default function SettingsClient({
  school,
  initialAdmins,
}: SettingsClientProps) {
  const [admins, setAdmins] = useState<SchoolAdminRow[]>(initialAdmins);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/schools/${school.id}/admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create school admin');
      } else {
        setSuccess(`School admin created for ${school.name}`);
        setAdmins((prev) => [
          ...prev,
          {
            id: data.user?.id ?? data.id ?? String(Date.now()),
            name: name.trim(),
            email: email.trim(),
            must_change_password: true,
          },
        ]);
        setName('');
        setEmail('');
        setPassword('');
      }
    } catch {
      setError('Network error creating school admin');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            School Details &mdash; {school.name}
          </h2>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-[#6B645D]">Slug</dt>
            <dd className="font-mono text-[#2C2825]">{school.slug}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B645D]">Card Price</dt>
            <dd className="font-medium text-[#2C2825]">
              NGN {school.card_price.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B645D]">Platform Share</dt>
            <dd className="font-medium text-[#2C2825]">
              NGN {school.platform_share.toLocaleString()}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-white border border-[#E9E4D9] rounded-sm p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#3F4E40]" />
          <h2 className="text-base font-semibold text-[#2C2825]">
            School Admin Accounts ({admins.length})
          </h2>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Admin name"
            className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin email"
            className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Temporary password"
            className="px-3 py-2 text-sm border border-[#D5CFC4] rounded-sm bg-[#FAF8F3] text-[#2C2825] focus:outline-none focus:border-[#3F4E40]"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#3F4E40] rounded-sm hover:bg-[#323e33] disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {creating ? 'Creating...' : 'Add Admin'}
          </button>
        </form>

        {admins.length > 0 && (
          <div className="divide-y divide-[#E9E4D9] border border-[#E9E4D9] rounded-sm">
            {admins.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <div className="font-medium text-[#2C2825]">{a.name}</div>
                  <div className="text-xs text-[#6B645D]">{a.email}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
