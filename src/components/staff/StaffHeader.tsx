"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut } from "lucide-react";

export interface StaffNavItem {
  href: string;
  label: string;
}

interface StaffHeaderProps {
  schoolName: string;
  schoolLogo?: string | null;
  fallbackInitial: string;
  roleLabel: string;
  userName: string;
  userEmail?: string;
  navItems: StaffNavItem[];
  maxWidthClass?: string;
}

export default function StaffHeader({
  schoolName,
  schoolLogo,
  fallbackInitial,
  roleLabel,
  userName,
  userEmail,
  navItems,
  maxWidthClass = "max-w-6xl",
}: StaffHeaderProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Lock body scroll & handle Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <header className="border-b border-[#E9E4D9] bg-[#FFFFFF] print:hidden">
      <div
        className={`${maxWidthClass} mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3`}
      >
        {/* Left: School logo + name (truncated, never wraps) */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {schoolLogo ? (
            <img
              src={schoolLogo}
              alt={`${schoolName} logo`}
              className="w-8 h-8 rounded object-cover border border-[#E9E4D9] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded bg-[#3F4E40] text-white flex items-center justify-center font-serif font-bold text-sm shrink-0">
              {fallbackInitial}
            </div>
          )}
          <div className="min-w-0">
            <span className="font-semibold text-sm sm:text-base text-[#2C2825] block leading-tight truncate">
              {schoolName}
            </span>
            <span className="text-[11px] font-mono text-[#6B645D] block truncate">
              {roleLabel}: {userName}
              {userEmail ? ` (${userEmail})` : ""}
            </span>
          </div>
        </div>

        {/* Desktop inline nav (md and up) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-4 shrink-0"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-mono transition-colors ${
                  isActive
                    ? "text-[#3F4E40] font-semibold underline underline-offset-4"
                    : "text-[#6B645D] hover:text-[#2C2825]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-xs text-[#6B645D] hover:text-[#671B24] font-mono transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </form>
        </nav>

        {/* Mobile hamburger button (below md) */}
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={drawerOpen}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-sm border border-[#E9E4D9] text-[#2C2825] hover:bg-[#FAF8F3] shrink-0 cursor-pointer"
        >
          {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile slide-in drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex justify-end bg-black/40"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-white border-l border-[#E9E4D9] flex flex-col justify-between shadow-xl"
          >
            <div>
              <div className="px-4 py-3.5 border-b border-[#E9E4D9] flex items-center justify-between">
                <span className="text-sm font-serif font-bold text-[#2C2825] truncate">
                  {schoolName}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-sm text-[#6B645D] hover:bg-[#FAF8F3] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="p-3 space-y-1">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center min-h-[44px] px-3 rounded-sm text-sm font-mono transition-colors ${
                        isActive
                          ? "bg-[#3F4E40] text-white font-semibold"
                          : "text-[#2C2825] hover:bg-[#FAF8F3]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-4 border-t border-[#E9E4D9] bg-[#FAF8F3] space-y-3">
              <div className="text-xs text-[#6B645D] truncate">
                <span className="font-semibold text-[#2C2825] block truncate">
                  {userName}
                </span>
                <span className="font-mono text-[11px]">{roleLabel}</span>
              </div>

              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 bg-white border border-[#D1CCC2] text-sm font-mono text-[#671B24] rounded-sm hover:bg-[#F6EBEB] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
