"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Home,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  ScanFace,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { LiveMath } from "@/components/verify/LiveMath";
import {
  STORAGE_KEYS,
  dataUrlToBlob,
  sessionGet,
  sessionRemove,
  sessionSet,
} from "@/lib/client-utils";
import type {
  EngineErrorPayload,
  PendingVerification,
  StoredVerification,
  VerifyTrace,
} from "@/lib/types";

type Phase = "loading" | "processing" | "playing" | "error" | "empty";

const PROCESSING_STAGES = [
  { label: "Secure upload to the API", detail: "Compressed photograph in memory", doneAfter: true },
  { label: "YuNet face detection", detail: "Box + 5 landmarks · exactly one face required", doneAfter: false },
  { label: "Alignment & SFace embedding", detail: "112 × 112 aligned crop → 128-D vector", doneAfter: false },
  { label: "NumPy similarity mathematics", detail: "Dot product, magnitudes, cosine similarity, threshold", doneAfter: false },
];

function ProcessingPhoto({ photo }: { photo: string | null }) {
  return (
    <div className="panel p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="chip">
          <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
          Your photograph
        </span>
        <span className="mono text-[11px] text-slate-500">processing in memory</span>
      </div>
      <div className="relative mx-auto flex min-h-[300px] w-full items-center justify-center overflow-hidden rounded-xl border border-cyan-400/10 bg-black/70 p-2">
        {photo ? (
          <div className="relative inline-block max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="Actual photograph submitted for live verification" className="block max-h-[500px] max-w-full rounded-lg object-contain" />
            <div className="pointer-events-none absolute inset-0">
              <span className="absolute left-2 top-2 h-6 w-6 border-l-2 border-t-2 border-cyan-300/70" />
              <span className="absolute right-2 top-2 h-6 w-6 border-r-2 border-t-2 border-cyan-300/70" />
              <span className="absolute bottom-2 left-2 h-6 w-6 border-b-2 border-l-2 border-cyan-300/70" />
              <span className="absolute bottom-2 right-2 h-6 w-6 border-b-2 border-r-2 border-cyan-300/70" />
            </div>
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
              <div className="animate-scan absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" />
            </div>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-cyan-300/25 bg-[#04070f]/85 px-3 py-1 text-[10px] tracking-wider text-cyan-100 backdrop-blur">
              DETECTING FACE · ALIGNING · EXTRACTING EMBEDDING
            </span>
          </div>
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-cyan-300" aria-hidden="true" />
        )}
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" aria-hidden="true" />
        Your photograph stays in this browser session and server memory. The original image is never written to the
        database.
      </p>
    </div>
  );
}

export default function VerifyLivePage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [trace, setTrace] = useState<VerifyTrace | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingVerification | null>(null);
  const [error, setError] = useState<EngineErrorPayload | null>(null);
  const [isReplay, setIsReplay] = useState(false);
  const [lastAvailable, setLastAvailable] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedRef = useRef(false);

  const runVerification = useCallback(async (data: PendingVerification) => {
    setPhase("processing");
    setError(null);
    setElapsed(0);
    try {
      const formData = new FormData();
      formData.append("userId", data.userId);
      let blob: Blob;
      try {
        blob = dataUrlToBlob(data.photoDataUrl);
      } catch {
        throw new Error("invalid-image");
      }
      formData.append("image", blob, "selfie.jpg");

      const response = await fetch("/api/verify", { method: "POST", body: formData });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (
        !response.ok ||
        !payload ||
        typeof payload !== "object" ||
        !("ok" in payload) ||
        !(payload as { ok: boolean }).ok
      ) {
        const err = (payload && typeof payload === "object" ? payload : {}) as Partial<EngineErrorPayload>;
        setError({
          ok: false,
          code: err.code || "VERIFICATION_FAILED",
          message: err.message || "Verification could not be completed.",
          status: err.status || response.status || 500,
          recovery: err.recovery || "Try again with a clear, front-facing photograph containing exactly one face.",
        });
        setPhase("error");
        sessionRemove(STORAGE_KEYS.pending);
        return;
      }

      const traceData = payload as VerifyTrace;
      let stored: StoredVerification = {
        trace: traceData,
        photoDataUrl: data.photoDataUrl,
        savedAt: new Date().toISOString(),
      };
      if (!sessionSet(STORAGE_KEYS.last, stored)) {
        stored = { ...stored, photoDataUrl: null };
        sessionSet(STORAGE_KEYS.last, stored);
      }
      sessionRemove(STORAGE_KEYS.pending);
      setTrace(traceData);
      setPhoto(data.photoDataUrl);
      setPending(null);
      setIsReplay(false);
      setLastAvailable(true);
      setPhase("playing");
    } catch {
      sessionRemove(STORAGE_KEYS.pending);
      setError({
        ok: false,
        code: "NETWORK_ERROR",
        message: "The verification request could not reach the server or the photograph was unreadable.",
        status: 0,
        recovery: "Check your connection and retry. Your photograph is still available in this tab.",
      });
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const replay = params.get("replay") === "1";
    const last = sessionGet<StoredVerification>(STORAGE_KEYS.last);
    setLastAvailable(Boolean(last?.trace));

    if (replay) {
      if (last?.trace) {
        setTrace(last.trace);
        setPhoto(last.photoDataUrl || last.trace.preprocessing.alignedImage);
        setIsReplay(true);
        setError(null);
        setPhase("playing");
      } else {
        setPhase("empty");
      }
      return;
    }

    const savedPending = sessionGet<PendingVerification>(STORAGE_KEYS.pending);
    if (!savedPending?.userId || !savedPending?.photoDataUrl) {
      setPhase("empty");
      return;
    }
    if (startedRef.current) return;
    startedRef.current = true;
    setPending(savedPending);
    setPhoto(savedPending.photoDataUrl);
    setIsReplay(false);
    void runVerification(savedPending);
  }, [runVerification]);

  useEffect(() => {
    if (phase !== "processing") return;
    const started = performance.now();
    const timer = window.setInterval(() => {
      setElapsed((performance.now() - started) / 1000);
    }, 200);
    return () => window.clearInterval(timer);
  }, [phase]);

  const retry = () => {
    if (pending) {
      sessionSet(STORAGE_KEYS.pending, pending);
      void runVerification(pending);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={isReplay ? "Page 04 · Saved Calculation Replay" : "Page 04 · Live Mathematical Calculation"}
        title={isReplay ? "Replay Your Calculations" : "Calculating on Your Photograph"}
        icon={<ScanFace className="h-3.5 w-3.5" aria-hidden="true" />}
        description={
          isReplay
            ? "This replay uses the exact values saved from your previous verification session. No new calculations or random values are generated."
            : "Your exact selfie stays visible on the left while the real model output and NumPy calculations are revealed step by step on the right."
        }
      />

      {phase === "loading" && (
        <div className="panel flex min-h-[320px] items-center justify-center gap-2 p-8 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-300" aria-hidden="true" />
          Loading verification session…
        </div>
      )}

      {phase === "processing" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <ProcessingPhoto photo={photo} />
          <div className="panel p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="chip">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Backend processing
              </span>
              <span className="mono text-[11px] text-slate-500">
                {pending?.userId} · {elapsed.toFixed(1)} s
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-50">Waiting for real model output</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              YuNet is locating your face and SFace is generating your embedding. Numerical values will appear only when
              the backend returns real calculations — no placeholder numbers are invented while waiting.
            </p>
            <ol className="mt-5 space-y-2.5">
              {PROCESSING_STAGES.map((stage, index) => {
                const activeIndex = 1;
                const isDone = stage.doneAfter || index < activeIndex - 1;
                const isActive = index === activeIndex;
                return (
                  <li
                    key={stage.label}
                    className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                      isActive
                        ? "border-cyan-300/30 bg-cyan-400/[0.06]"
                        : isDone
                          ? "border-emerald-400/15 bg-emerald-400/[0.03]"
                          : "border-white/[0.05] bg-white/[0.02]"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                    ) : isActive ? (
                      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-cyan-300" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                    )}
                    <div>
                      <p className={`text-sm font-medium ${isActive ? "text-cyan-50" : isDone ? "text-slate-200" : "text-slate-500"}`}>
                        {stage.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{stage.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" />
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/70" aria-hidden="true" />
              Typical processing time is a few seconds. If it fails, a clear error with a recovery action appears here —
              never an infinite loading screen.
            </p>
          </div>
        </div>
      )}

      {phase === "playing" && trace && (
        <LiveMath trace={trace} photoDataUrl={photo} isReplay={isReplay} />
      )}

      {phase === "error" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {photo ? (
            <div className="panel p-3 sm:p-4">
              <div className="mb-3 flex items-center gap-2">
                <span className="chip border-rose-400/25 bg-rose-500/10 text-rose-200">Processing stopped</span>
              </div>
              <div className="flex justify-center overflow-hidden rounded-xl border border-rose-400/15 bg-black/70 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Photograph that could not be verified" className="block max-h-[480px] max-w-full rounded-lg object-contain opacity-75" />
              </div>
            </div>
          ) : null}

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel border-rose-400/25 p-5 sm:p-7" role="alert">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-slate-50">Verification could not be completed</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{error?.message || "An unexpected error occurred."}</p>
              </div>
            </div>
            {error?.recovery && (
              <p className="mt-4 rounded-xl border border-rose-400/15 bg-rose-500/[0.06] p-3 text-sm leading-relaxed text-rose-100/85">
                <span className="font-medium">What to do:</span> {error.recovery}
              </p>
            )}
            <p className="mono mt-3 text-[10px] uppercase tracking-wider text-rose-300/60">
              Error code: {error?.code || "UNKNOWN"} · HTTP status {error?.status ?? "unknown"}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              No successful result was produced and no calculation values are shown when processing fails.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {pending && (
                <button type="button" onClick={retry} className="btn-primary">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry with This Photo
                </button>
              )}
              <Link href="/verify" className="btn-secondary">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Choose Another Photo
              </Link>
              <Link href="/" className="btn-ghost">
                <Home className="h-4 w-4" aria-hidden="true" />
                Return to Home
              </Link>
            </div>
          </motion.div>
        </div>
      )}

      {phase === "empty" && (
        <div className="panel mx-auto max-w-2xl p-7 text-center sm:p-9">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-300">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-slate-50">No verification session in progress</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
            Start a verification with your User ID and a new selfie. Your photograph will open here for the live
            mathematical calculation.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
            <Link href="/verify" className="btn-primary">
              Verify My Face
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {lastAvailable && (
              <>
                <Link href="/verify/live?replay=1" className="btn-secondary">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Replay Last Calculation
                </Link>
                <Link href="/result" className="btn-ghost">
                  View Last Result
                </Link>
              </>
            )}
            <Link href="/" className="btn-ghost">
              Return to Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
