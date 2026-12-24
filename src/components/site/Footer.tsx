import Link from "next/link";
import { ScanFace, Lock } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-cyan-400/10 bg-[#03060d]/70">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-400/10 text-cyan-300">
              <ScanFace className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-[0.16em] text-slate-100">FACE MATH AI</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            An educational engineering project showing how vectors, matrices, geometry and cosine similarity make
            AI-based face recognition possible using real YuNet and SFace models.
          </p>
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" aria-hidden="true" />
            Original photographs are processed in memory and never stored. Only a 128-dimensional template is kept
            until you delete it.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Explore</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li><Link className="transition hover:text-cyan-200" href="/">Home</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/register">New Face Registration</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/verify">Existing Face Verification</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/learn">Mathematics</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/about">About the Project</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Privacy &amp; Data</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li><Link className="transition hover:text-cyan-200" href="/data">Delete My Data</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/about#privacy">Privacy &amp; Consent</Link></li>
            <li><Link className="transition hover:text-cyan-200" href="/about#limitations">Limitations</Link></li>
          </ul>
          <p className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-2.5 text-[11px] leading-relaxed text-amber-200/70">
            Educational demonstration only — not a production-grade identity security system.
          </p>
        </div>
      </div>
      <div className="border-t border-cyan-400/[0.07] px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
        FACE MATH AI · Mathematics Behind AI-Based Face Recognition · YuNet + SFace (OpenCV Zoo, MIT) · Cosine threshold 0.363
      </div>
    </footer>
  );
}
