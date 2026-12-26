import Link from "next/link";
import { ScanFace, Lock } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 px-3 pb-6 sm:px-5">
      <div className="glass mx-auto w-full max-w-7xl rounded-3xl border border-stone-200/80 px-4 py-9 sm:px-7">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-orange-300/60 bg-orange-500/15 text-orange-700">
                <ScanFace className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold tracking-[0.16em] text-stone-900">FACE MATH AI</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone-600">
              An educational engineering project showing how vectors, matrices, geometry and cosine similarity make
              AI-based face recognition possible using real YuNet and SFace models.
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-stone-500">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600/80" aria-hidden="true" />
              Original photographs are processed in memory and never exposed publicly. Only a 128-dimensional template
              is kept until you delete it.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Explore</p>
            <ul className="mt-3 space-y-2 text-sm text-stone-700">
              <li><Link className="transition hover:text-orange-700" href="/">Home</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/register">New Face Registration</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/verify">Existing Face Verification</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/learn">Mathematics</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/about">About the Project</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Privacy &amp; Data</p>
            <ul className="mt-3 space-y-2 text-sm text-stone-700">
              <li><Link className="transition hover:text-orange-700" href="/data">Delete My Data</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/about#privacy">Privacy &amp; Consent</Link></li>
              <li><Link className="transition hover:text-orange-700" href="/about#limitations">Limitations</Link></li>
            </ul>
            <p className="mt-4 rounded-lg border border-rose-400/35 bg-rose-500/[0.11] p-2.5 text-[11px] leading-relaxed text-rose-700/80">
              Educational demonstration only — not a production-grade identity security system.
            </p>
          </div>
        </div>
        <div className="mt-8 border-t border-stone-200/80 pt-4 text-center text-xs text-stone-500">
          FACE MATH AI · Mathematics Behind AI-Based Face Recognition · YuNet + SFace (OpenCV Zoo, MIT) · Cosine threshold 0.363
        </div>
      </div>
    </footer>
  );
}
