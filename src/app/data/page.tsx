"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Database, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { STORAGE_KEYS, sessionGet, sessionRemove } from "@/lib/client-utils";
import type { EngineErrorPayload, StoredVerification } from "@/lib/types";

export default function DeleteDataPage() {
  const [userId, setUserId] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<EngineErrorPayload | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deletedId, setDeletedId] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (deleting) return;
    setError(null);
    setApiError(null);
    setDeletedId(null);
    const trimmed = userId.trim().toUpperCase();
    if (!trimmed) {
      setError("Enter the registered User ID you want to delete.");
      return;
    }
    if (!/^[A-Z0-9-]+$/.test(trimmed) || trimmed.length > 32) {
      setError("Use letters, numbers and hyphens only (for example FM-ABCD-2345).");
      return;
    }
    if (!confirm) {
      setError("Tick the confirmation box to permanently delete the registration and verification records.");
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch("/api/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: trimmed }),
      });
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new Error("unreadable");
      }
      if (!response.ok || !data || typeof data !== "object" || !("ok" in data) || !(data as { ok: boolean }).ok) {
        const err = (data && typeof data === "object" ? data : {}) as Partial<EngineErrorPayload>;
        setApiError({
          ok: false,
          code: err.code || "DELETE_FAILED",
          message: err.message || "Your data could not be deleted.",
          status: err.status || response.status || 500,
          recovery: err.recovery || "Check the User ID and try again.",
        });
        return;
      }

      const stored = sessionGet<StoredVerification>(STORAGE_KEYS.last);
      if (stored?.trace?.registered?.userId?.toUpperCase() === trimmed) {
        sessionRemove(STORAGE_KEYS.last);
      }
      sessionRemove(STORAGE_KEYS.pending);
      setDeletedId(trimmed);
      setUserId("");
      setConfirm(false);
    } catch {
      setApiError({
        ok: false,
        code: "NETWORK_ERROR",
        message: "The delete request could not reach the server.",
        status: 0,
        recovery: "Check your connection and try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Privacy & Data Control"
        title="Delete My Data"
        icon={<Database className="h-3.5 w-3.5" aria-hidden="true" />}
        description="Permanently remove your stored face template and verification records from the local SQLite database. Original photographs were never stored in the first place."
      />

      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel p-5 sm:p-7">
          {deletedId ? (
            <div aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/30 bg-emerald-400/10 text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-xl font-semibold text-slate-50">Data deleted</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">
                    The face template and all verification records for{" "}
                    <span className="mono text-cyan-200">{deletedId}</span> were permanently removed. You can register
                    again at any time.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href="/register" className="btn-primary">Register Again</Link>
                <Link href="/" className="btn-secondary">Return to Home</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor="delete-user-id" className="mb-1.5 block text-sm font-medium text-slate-200">
                  Registered User ID <span className="text-cyan-300">*</span>
                </label>
                <input
                  id="delete-user-id"
                  type="text"
                  value={userId}
                  onChange={(event) => setUserId(event.target.value.toUpperCase())}
                  placeholder="FM-XXXX-XXXX"
                  spellCheck={false}
                  autoComplete="off"
                  maxLength={32}
                  disabled={deleting}
                  className="input-field mono tracking-[0.12em] uppercase"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  This is the ID you received when registering your face.
                </p>
              </div>

              <label htmlFor="delete-confirm" className="flex cursor-pointer items-start gap-3 rounded-xl border border-rose-400/15 bg-rose-500/[0.04] p-3.5 text-sm leading-relaxed text-slate-300">
                <input
                  id="delete-confirm"
                  type="checkbox"
                  checked={confirm}
                  onChange={(event) => setConfirm(event.target.checked)}
                  disabled={deleting}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-rose-400"
                />
                <span>
                  I understand this permanently deletes my face template and verification records. This action cannot be
                  undone.
                </span>
              </label>

              {(error || apiError) && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3.5 text-sm text-rose-100">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{apiError?.message || error}</p>
                    {apiError?.recovery && <p className="mt-1 text-xs leading-relaxed text-rose-200/80">{apiError.recovery}</p>}
                    {apiError && <p className="mono mt-1.5 text-[10px] uppercase tracking-wider text-rose-300/60">Code: {apiError.code}</p>}
                  </div>
                </div>
              )}

              <button type="submit" disabled={deleting} className="btn-primary w-full bg-gradient-to-r from-rose-300 to-rose-400 text-rose-950">
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Deleting your records…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete My Data
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>

        <motion.aside initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="panel p-6">
          <span className="chip">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            What is stored
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-50">Data inventory</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
            <li>
              <span className="font-medium text-slate-100">Stored:</span> name, optional age, User ID, 128-number face
              template, consent flag and registration timestamp.
            </li>
            <li>
              <span className="font-medium text-slate-100">Stored per verification:</span> verification ID, User ID,
              cosine similarity, threshold, status, model name and timestamp.
            </li>
            <li>
              <span className="font-medium text-slate-100">Never stored:</span> original photographs, aligned crops,
              grayscale previews, raw pixel matrices or session calculation traces on the server.
            </li>
            <li>
              <span className="font-medium text-slate-100">Deletion:</span> removes your user row and every verification
              record associated with your User ID, and clears cached session results in this browser tab.
            </li>
          </ul>
          <Link href="/about#privacy" className="btn-ghost mt-4 border border-cyan-400/15">
            Read the privacy section
          </Link>
        </motion.aside>
      </div>
    </div>
  );
}
