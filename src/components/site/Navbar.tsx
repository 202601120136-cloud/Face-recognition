"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ScanFace, X } from "lucide-react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/register", label: "Register" },
  { href: "/verify", label: "Verify" },
  { href: "/learn", label: "Mathematics" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="mx-auto w-full max-w-7xl">
        <div className="glass flex h-16 items-center justify-between gap-4 rounded-2xl border border-stone-200/80 px-3 shadow-[0_20px_50px_-30px_rgba(120,80,50,0.38)] sm:px-4">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="FACE MATH AI home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-300/60 bg-gradient-to-br from-orange-500/25 to-pink-500/15 text-orange-700 transition group-hover:border-orange-400/80">
              <ScanFace className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-[0.16em] text-stone-950">FACE MATH AI</span>
              <span className="mt-1 text-[10px] tracking-[0.12em] text-stone-600">MATHEMATICS × VISION</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive(link.href)
                    ? "border border-orange-400/50 bg-orange-500/15 text-orange-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                    : "text-stone-700 hover:bg-orange-500/10 hover:text-stone-950"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-pink-400/50 bg-pink-50 px-2.5 py-1 text-[10px] font-medium tracking-[0.1em] text-pink-700 lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-pink-400" />
              REAL MODEL · NO MOCK DATA
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="btn-ghost h-10 w-10 p-0 md:hidden"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {open && (
          <div id="mobile-navigation" className="glass mt-2 rounded-2xl border border-stone-200/80 px-3 pb-3 pt-2 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive(link.href)
                      ? "border border-orange-400/50 bg-orange-500/15 text-orange-700"
                      : "text-stone-700 hover:bg-orange-500/10 hover:text-stone-950"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/data"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-orange-500/10 hover:text-stone-800"
              >
                Delete My Data
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
