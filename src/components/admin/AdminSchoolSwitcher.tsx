'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  ChevronDown,
  Search,
  Globe,
  Users,
  Layers,
  GraduationCap,
  BookOpen,
  Award,
  CreditCard,
  Settings,
  ShieldCheck,
  LogOut,
  Wallet,
  History,
} from 'lucide-react';
import type { AdminSchoolSummary, AdminScopedSchool } from '@/lib/admin/school-context';

interface AdminSchoolSwitcherProps {
  currentSchool: AdminScopedSchool | null;
  schools: AdminSchoolSummary[];
}

const SECTIONS = [
  { slug: 'roster', label: 'Roster', icon: Users },
  { slug: 'departments', label: 'Departments', icon: Layers },
  { slug: 'teachers', label: 'Teachers', icon: GraduationCap },
  { slug: 'classes', label: 'Classes & Subjects', icon: BookOpen },
  { slug: 'grading', label: 'Grading', icon: Award },
  { slug: 'payments', label: 'Payments & Shares', icon: CreditCard },
  { slug: 'fees', label: 'Fees', icon: Wallet },
  { slug: 'grade-history', label: 'Grade History', icon: History },
  { slug: 'audit-logs', label: 'Audit Logs', icon: ShieldCheck },
  { slug: 'settings', label: 'Settings', icon: Settings },
] as const;

export default function AdminSchoolSwitcher({
  currentSchool,
  schools,
}: AdminSchoolSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Persist current school in cookie for next visit
  useEffect(() => {
    if (currentSchool) {
      document.cookie = `admin_last_school=${encodeURIComponent(currentSchool.id)}; path=/; max-age=2592000; SameSite=Lax`;
    }
  }, [currentSchool]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine current section slug from pathname: /admin/schools/[schoolId]/[section]
  const segments = pathname.split('/').filter(Boolean);
  const currentSection = segments[0] === 'admin' && segments[1] === 'schools' ? (segments[3] || 'roster') : 'roster';

  const filteredSchools = schools.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.slug.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelectSchool = (schoolId: string) => {
    setOpen(false);
    setSearch('');
    const validSection = SECTIONS.some((sec) => sec.slug === currentSection)
      ? currentSection
      : 'roster';
    router.push(`/admin/schools/${schoolId}/${validSection}`);
  };

  const handleAllSchools = () => {
    setOpen(false);
    setSearch('');
    router.push('/admin?all=1');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin?all=1"
              className="text-base font-bold tracking-tight text-[#1E3A5F] whitespace-nowrap"
            >
              Resulta Admin
            </Link>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-sm font-medium text-gray-900 transition-colors max-w-xs"
                aria-expanded={open}
                aria-haspopup="listbox"
              >
                {currentSchool ? (
                  currentSchool.logo_url ? (
                    <img
                      src={currentSchool.logo_url}
                      alt={currentSchool.name}
                      className="w-5 h-5 rounded object-cover shrink-0"
                    />
                  ) : (
                    <Building2 className="w-4 h-4 text-[#1E3A5F] shrink-0" />
                  )
                ) : (
                  <Globe className="w-4 h-4 text-[#1E3A5F] shrink-0" />
                )}
                <span className="truncate">{currentSchool ? currentSchool.name : 'All schools'}</span>
                <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
              </button>

              {open && (
                <div className="absolute left-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-3 pb-2 border-b border-gray-100">
                    <div className="relative">
                      <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search schools..."
                        autoFocus
                        className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
                      />
                    </div>
                  </div>

                  <div className="py-1 border-b border-gray-100">
                    <button
                      type="button"
                      onClick={handleAllSchools}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 text-left"
                    >
                      <Globe className="w-4 h-4 text-[#1E3A5F] shrink-0" />
                      <div>
                        <div className="font-medium text-gray-900">All schools</div>
                        <div className="text-xs text-gray-500">
                          Cross-school dashboard, payments &amp; audit logs
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="max-h-64 overflow-y-auto py-1" role="listbox">
                    {filteredSchools.length === 0 ? (
                      <div className="px-3 py-4 text-xs text-gray-500 text-center">
                        No schools match &ldquo;{search}&rdquo;
                      </div>
                    ) : (
                      filteredSchools.map((s) => {
                        const isSelected = currentSchool?.id === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSelectSchool(s.id)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors ${
                              isSelected
                                ? 'bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {s.logo_url ? (
                              <img
                                src={s.logo_url}
                                alt={s.name}
                                className="w-5 h-5 rounded object-cover shrink-0"
                              />
                            ) : (
                              <Building2 className="w-4 h-4 text-gray-400 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate">{s.name}</div>
                              <div className="text-xs text-gray-400 truncate">{s.slug}</div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>

        {currentSchool && (
          <nav className="flex items-center gap-1 overflow-x-auto pb-0 -mb-px">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = currentSection === sec.slug;
              return (
                <Link
                  key={sec.slug}
                  href={`/admin/schools/${currentSchool.id}/${sec.slug}`}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[#1E3A5F] text-[#1E3A5F]'
                      : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {sec.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
