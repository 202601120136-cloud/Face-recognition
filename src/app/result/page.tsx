"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Download,
  Fingerprint,
  Home,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sigma,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import {
  STORAGE_KEYS,
  downloadVerificationReport,
  formatDateTime,
  formatFixed,
  sessionGet,
} from "@/lib/client-utils";
import type { StoredVerification } from "@/lib/types";

export default function ResultPage() {
  const [stored, setStored] = useState<StoredVerification | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const data = sessionGet<StoredVerification>(STORAGE_KEYS.last);
    if (data?.trace?.session?.verificationId) setStored(data);
    setLoaded(true);
  }, []);

  if (!loaded) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
        <div className="panel min-h-[280px] animate-pulse p-8" aria-label="Loading verification result" />
      </div>
    );
  }

  if (!stored) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
        <PageHeader
          eyebrow="Page 05 · Final Result"
          title="No Verification Result Yet"
          icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
          description="Verification results live only in this browser session. Complete a verification to see your final result."
        />
        <div className="panel mx-auto max-w-2xl p-7 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-300">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Register once, then verify with a new selfie to generate a real result and downloadable report.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/verify" className="btn-primary">
              Verify My Face
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/register" className="btn-secondary">
              Register My Face
            </Link>
            <Link href="/" className="btn-ghost">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { trace, photoDataUrl } = stored;
  const matched = trace.decision.matched;
  const similarity = trace.similarity.value;
  const threshold = trace.threshold.value;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Page 05 · Final Result"
        title={matched ? "Identity Matched" : "Identity Not Verified"}
        icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        description="This result comes directly from the backend verification response. Cosine similarity is a similarity measure, not a probability."
      />

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="space-y-5">
        <div
          className={`panel relative overflow-hidden p-6 sm:p-8 ${
            matched ? "border-emerald-400/30" : "border-rose-400/30"
          }`}
        >
          <div
            className={`pointer-events-none absolute inset-0 ${
              matched
                ? "bg-[radial-gradient(ellipse_at_top_left,rgba(52,211,153,0.12),transparent_60%)]"
                : "bg-[radial-gradient(ellipse_at_top_left,rgba(251,113,133,0.12),transparent_60%)]"
            }`}
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <span
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${
                  matched
                    ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                    : "border-rose-400/35 bg-rose-500/10 text-rose-300"
                }`}
              >
                {matched ? <CheckCircle2 className="h-8 w-8" aria-hidden="true" /> : <XCircle className="h-8 w-8" aria-hidden="true" />}
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Verification status</p>
                <h2 className={`mt-1 text-3xl font-semibold tracking-tight sm:text-4xl ${matched ? "text-emerald-100" : "text-rose-100"}`}>
                  {trace.decision.status}
                </h2>
                <p className="mono mt-2 text-sm text-slate-300">
                  User ID: <span className="text-cyan-200">{trace.registered.userId}</span>
                </p>
                {matched ? (
                  <div className="mt-3 inline-flex flex-col rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-3.5 py-2">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-emerald-200/70">Previously registered name</span>
                    <span className="text-lg font-medium text-slate-50">{trace.registered.name}</span>
                  </div>
                ) : (
                  <p className="mt-3 max-w-md rounded-xl border border-rose-400/20 bg-rose-500/[0.06] px-3.5 py-2 text-xs leading-relaxed text-rose-100/85">
                    The new face did not satisfy the matching condition. No registered name is displayed for a mismatch.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:w-[330px]">
              <div className="panel-soft p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Cosine similarity</p>
                <p className="mono mt-1 text-2xl font-semibold text-cyan-100">{formatFixed(similarity, 6)}</p>
              </div>
              <div className="panel-soft p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Threshold</p>
                <p className="mono mt-1 text-2xl font-semibold text-slate-100">{formatFixed(threshold, 3)}</p>
              </div>
              <div className="panel-soft col-span-2 p-3.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">Comparison</p>
                <p className="mono mt-1 text-sm text-slate-200">
                  {formatFixed(similarity, 6)} {trace.threshold.operator} {formatFixed(threshold, 3)} →{" "}
                  <span className={matched ? "text-emerald-300" : "text-rose-300"}>{matched ? "TRUE" : "FALSE"}</span>
                </p>
              </div>
            </div>
          </div>

          {photoDataUrl && (
            <div className="relative mt-6 flex flex-col gap-4 rounded-2xl border border-white/[0.06] bg-black/30 p-3 sm:flex-row sm:items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoDataUrl} alt="Selfie used for this verification" className="max-h-40 w-auto rounded-xl object-contain" />
              <div className="text-xs leading-relaxed text-slate-400">
                <p className="font-medium text-slate-200">Actual photograph used in this session</p>
                <p className="mt-1">
                  This preview stays in your browser tab only. The backend processed it in memory and did not store the
                  original image.
                </p>
                <p className="mono mt-2 text-[11px] text-slate-500">{trace.session.verificationId}</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="panel-soft p-4">
            <CalendarClock className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">Verified at</p>
            <p className="mt-1 text-sm text-slate-200">{formatDateTime(trace.session.timestamp)}</p>
            <p className="mono mt-0.5 text-[10px] text-slate-500">{trace.session.timestamp}</p>
          </div>
          <div className="panel-soft p-4">
            <Sigma className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">Dot product A · B</p>
            <p className="mono mt-1 text-sm text-slate-200">{formatFixed(trace.dotProduct.total, 6)}</p>
          </div>
          <div className="panel-soft p-4">
            <Fingerprint className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">Embedding dimension</p>
            <p className="mono mt-1 text-sm text-slate-200">{trace.embedding.dimension} values</p>
          </div>
          <div className="panel-soft p-4">
            <Lock className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">Original photo stored</p>
            <p className="mt-1 text-sm text-slate-200">No</p>
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-50">Next actions</h3>
              <p className="mt-1 text-xs text-slate-500">
                Replay the exact calculations from this session or download a report built from the real backend values.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/verify/live?replay=1" className="btn-primary">
                View My Calculations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button type="button" onClick={() => downloadVerificationReport(trace)} className="btn-secondary">
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Verification Report
              </button>
              <Link href="/" className="btn-ghost">
                <Home className="h-4 w-4" aria-hidden="true" />
                Return to Home
              </Link>
              <Link href="/verify" className="btn-ghost">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Verify Again
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <h3 className="text-sm font-semibold text-slate-100">Model &amp; threshold</h3>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Recognizer</dt>
                <dd className="text-right text-slate-200">{trace.model.recognizer}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Detector</dt>
                <dd className="text-right text-slate-200">{trace.detection.detector}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Threshold source</dt>
                <dd className="max-w-[70%] text-right leading-relaxed text-slate-300">{trace.threshold.source}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Processing time</dt>
                <dd className="mono text-right text-slate-200">{formatFixed(trace.session.processingMs, 2)} ms</dd>
              </div>
            </dl>
          </div>

          <div className={`panel p-5 ${matched ? "border-emerald-400/20" : "border-amber-400/20"}`}>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              {matched ? (
                <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
              )}
              Reading this result honestly
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
              <li>
                • Cosine similarity ({formatFixed(similarity, 6)}) measures the angle between two 128-dimensional
                embeddings; it is <span className="text-slate-200">not</span> a probability or confidence percentage.
              </li>
              <li>
                • A match means the score satisfied the configured SFace condition (≥ {formatFixed(threshold, 3)}).
                It is an educational demonstration, not a production identity guarantee.
              </li>
              <li>
                • Mismatches never reveal a registered name. No other user&apos;s name or template is ever shown.
              </li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
