"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  ScanFace,
  ShieldCheck,
  Sigma,
  UserCheck,
} from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { PhotoInput } from "@/components/capture/PhotoInput";
import { STORAGE_KEYS, sessionGet, sessionSet } from "@/lib/client-utils";
import type { PendingVerification, StoredVerification } from "@/lib/types";

const STEPS = [
  "Detect the face with YuNet",
  "Preprocess and align to 112 × 112",
  "Generate the new 128-D SFace embedding",
  "Retrieve your registered template",
  "Dot product over all 128 dimensions",
  "Vector magnitudes ‖A‖ and ‖B‖",
  "Cosine similarity and threshold comparison",
  "Final verification decision",
];

export default function VerifyPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ userId?: string; photo?: string; general?: string }>({});
  const [lastResult, setLastResult] = useState<StoredVerification | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("userId");
    if (fromQuery) setUserId(fromQuery.trim().toUpperCase());
    const last = sessionGet<StoredVerification>(STORAGE_KEYS.last);
    if (last?.trace?.session?.verificationId) setLastResult(last);
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checking) return;
    const nextErrors: { userId?: string; photo?: string; general?: string } = {};
    const trimmedId = userId.trim().toUpperCase();
    if (!trimmedId) nextErrors.userId = "Enter the User ID you received during registration.";
    else if (trimmedId.length > 32 || !/^[A-Z0-9-]+$/.test(trimmedId)) {
      nextErrors.userId = "Use letters, numbers and hyphens only (for example FM-ABCD-2345).";
    }
    if (!photo) nextErrors.photo = "Capture or upload a new selfie containing exactly one face.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setChecking(true);
    const pending: PendingVerification = {
      userId: trimmedId,
      photoDataUrl: photo as string,
      createdAt: new Date().toISOString(),
    };
    const saved = sessionSet(STORAGE_KEYS.pending, pending);
    if (!saved) {
      setChecking(false);
      setErrors({
        general:
          "This browser session could not hold the photo for the live screen. Check that site storage is enabled and try a smaller photograph.",
      });
      return;
    }
    router.push("/verify/live");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Page 03 · Existing Face Verification"
        title="Verify Your Identity"
        icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        description="Enter your registered User ID and provide a new selfie. Your exact photograph is processed by YuNet and SFace, then every calculation is shown live — with your own numbers."
      />

      <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="panel p-5 sm:p-7">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="verify-user-id" className="mb-1.5 block text-sm font-medium text-slate-200">
                Registered User ID <span className="text-cyan-300">*</span>
              </label>
              <input
                id="verify-user-id"
                name="userId"
                type="text"
                value={userId}
                onChange={(event) => setUserId(event.target.value.toUpperCase())}
                placeholder="FM-XXXX-XXXX"
                autoComplete="off"
                spellCheck={false}
                maxLength={32}
                disabled={checking}
                aria-invalid={Boolean(errors.userId)}
                aria-describedby={errors.userId ? "verify-user-id-error" : "verify-user-id-help"}
                className="input-field mono tracking-[0.12em] uppercase"
              />
              {errors.userId ? (
                <p id="verify-user-id-error" role="alert" className="mt-1.5 text-xs text-rose-300">{errors.userId}</p>
              ) : (
                <p id="verify-user-id-help" className="mt-1.5 text-xs text-slate-500">
                  Use the unique ID shown after registration (it starts with FM-).
                </p>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-200">
                New Selfie <span className="text-cyan-300">*</span>
              </p>
              <PhotoInput value={photo} onChange={setPhoto} disabled={checking} idPrefix="verify" />
              {errors.photo && (
                <p role="alert" className="mt-1.5 text-xs text-rose-300">{errors.photo}</p>
              )}
            </div>

            {(errors.general || Object.keys(errors).length > 0) && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3.5 text-sm text-rose-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">{errors.general || "Please fix the highlighted fields before continuing."}</p>
                </div>
              </div>
            )}

            <button type="submit" disabled={checking} className="btn-primary w-full py-3 text-sm tracking-wide">
              <ScanFace className="h-4 w-4" aria-hidden="true" />
              VERIFY MY FACE
            </button>

            <div className="flex flex-col items-center gap-2 text-xs text-slate-500">
              <p className="text-center">
                The live calculation screen opens with your photograph and real backend outputs. No placeholder numbers are shown.
              </p>
              <p>
                First time here?{" "}
                <Link href="/register" className="text-cyan-300 underline-offset-4 hover:underline">
                  Register your face first
                </Link>
              </p>
            </div>
          </form>

          {lastResult && (
            <div className="mt-5 flex flex-col gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" aria-hidden="true" />
                <span>
                  Previous session in this tab:{" "}
                  <span className="font-medium text-slate-100">{lastResult.trace.decision.status}</span> for{" "}
                  <span className="mono">{lastResult.trace.registered.userId}</span>
                </span>
              </div>
              <Link href="/result" className="btn-ghost shrink-0 border border-cyan-400/15">
                View last result
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </motion.div>

        <motion.aside initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }} className="space-y-5">
          <div className="panel p-6">
            <span className="chip">
              <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
              Live calculation steps
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-50">Eight stages on your selfie</h2>
            <ol className="mt-4 grid gap-2.5">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-center gap-3 text-sm text-slate-300">
                  <span className="mono flex h-6 w-9 shrink-0 items-center justify-center rounded-md border border-cyan-400/15 bg-cyan-400/[0.06] text-[10px] text-cyan-200">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="panel p-6">
            <h2 className="text-base font-semibold text-slate-50">Honest verification rules</h2>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
              <li className="flex gap-2.5">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" aria-hidden="true" />
                <span>Mismatches never reveal another user&apos;s registered name; the screen shows IDENTITY NOT VERIFIED.</span>
              </li>
              <li className="flex gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" aria-hidden="true" />
                <span>Your new photo is never stored. Only a verification record (score, threshold, status, time) is saved.</span>
              </li>
              <li className="flex gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" aria-hidden="true" />
                <span>Cosine similarity measures vector angle; it is not a probability or a guaranteed confidence percentage.</span>
              </li>
              <li className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" aria-hidden="true" />
                <span>The matching threshold is the SFace cosine threshold 0.363, not an invented universal value.</span>
              </li>
            </ul>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
