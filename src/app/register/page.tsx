"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { PhotoInput } from "@/components/capture/PhotoInput";
import { dataUrlToBlob, generateUserIdCandidate } from "@/lib/client-utils";
import type { EngineErrorPayload, RegisterSuccess } from "@/lib/types";

type FieldErrors = {
  name?: string;
  age?: string;
  photo?: string;
  consent?: string;
};

const PIPELINE = [
  "Validate your details and explicit consent",
  "Detect exactly one face with YuNet",
  "Align the face to a canonical 112 × 112 crop",
  "Preprocess the aligned image and extract real pixels",
  "Generate a 128-dimensional SFace embedding",
  "Store the template, name, User ID and timestamp",
];

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [userId, setUserId] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<EngineErrorPayload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RegisterSuccess | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUserId(generateUserIdCandidate());
  }, []);

  const resetForm = () => {
    setName("");
    setAge("");
    setUserId(generateUserIdCandidate());
    setPhoto(null);
    setConsent(false);
    setFieldErrors({});
    setApiError(null);
    setResult(null);
    setCopied(false);
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) errors.name = "Full name is required.";
    else if (trimmedName.length < 2 || trimmedName.length > 80) errors.name = "Full name must be between 2 and 80 characters.";
    if (age.trim()) {
      const parsed = Number(age);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 120) {
        errors.age = "Age must be a whole number between 1 and 120.";
      }
    }
    if (!photo) errors.photo = "Upload or capture a photograph containing exactly one face.";
    if (!consent) errors.consent = "Please provide explicit consent to create your face template.";
    return errors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setApiError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setApiError({
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please fix the highlighted fields before continuing.",
        status: 400,
        recovery: "Check the form and try again.",
      });
      return;
    }
    if (!photo) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("age", age.trim());
      formData.append("userId", userId);
      formData.append("consent", "true");
      formData.append("image", dataUrlToBlob(photo), "registration.jpg");

      const response = await fetch("/api/register", { method: "POST", body: formData });
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new Error("unreadable");
      }
      if (!response.ok || !data || typeof data !== "object" || !("ok" in data) || !(data as { ok: boolean }).ok) {
        const err = data as Partial<EngineErrorPayload>;
        setApiError({
          ok: false,
          code: err.code || "REGISTRATION_FAILED",
          message: err.message || "Registration could not be completed.",
          status: err.status || response.status || 500,
          recovery: err.recovery || "Check your photograph and details, then try again.",
        });
        return;
      }
      setResult(data as RegisterSuccess);
    } catch {
      setApiError({
        ok: false,
        code: "NETWORK_ERROR",
        message: "The registration request could not reach the server.",
        status: 0,
        recovery: "Check your connection and try again. Your photograph is still selected.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyUserId = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.user.userId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Page 02 · New Face Registration"
        title="Register Your Face"
        icon={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
        description="Create your name, auto-generated User ID and real 128-dimensional face template. Registration rejects photographs with no face or more than one face."
      />

      <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="panel p-5 sm:p-7">
          {result ? (
            <div aria-live="polite">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/45 bg-sky-400/13 text-sky-700">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-2xl font-semibold text-stone-950">Registration Successful</h2>
                  <p className="text-sm text-stone-600">Your face template is stored securely on the server.</p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-sky-400/40 bg-gradient-to-br from-sky-400/[0.08] to-orange-500/[0.04] p-5">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-orange-700/70">Your unique User ID</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="mono text-2xl font-semibold tracking-wider text-orange-700 sm:text-3xl">{result.user.userId}</span>
                  <button
                    type="button"
                    onClick={copyUserId}
                    className="btn-ghost border border-sky-400/35"
                    aria-label="Copy User ID"
                  >
                    {copied ? <Check className="h-4 w-4 text-sky-700" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Save this ID. You need it to verify your identity later. It is also shown in your dashboard only for
                  this session — we do not send it by email.
                </p>
              </div>

              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="panel-soft p-4">
                  <dt className="text-xs text-stone-500">Registered name</dt>
                  <dd className="mt-1 text-sm font-medium text-stone-900">{result.user.name}</dd>
                </div>
                <div className="panel-soft p-4">
                  <dt className="text-xs text-stone-500">Registered at</dt>
                  <dd className="mt-1 text-sm text-stone-800">{new Date(result.user.createdAt).toLocaleString()}</dd>
                </div>
                <div className="panel-soft p-4">
                  <dt className="text-xs text-stone-500">Face template</dt>
                  <dd className="mt-1 text-sm text-stone-800">{result.user.embeddingDimension}-dimensional SFace embedding stored</dd>
                </div>
                <div className="panel-soft p-4">
                  <dt className="text-xs text-stone-500">Detection</dt>
                  <dd className="mt-1 text-sm text-stone-800">
                    1 face · YuNet score {result.detection.score.toFixed(4)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex items-start gap-2 rounded-xl border border-sky-400/30 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-orange-700/80">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Only the mathematical face template (embedding) is kept in the local database, and it is never returned
                by the API.
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Link href={`/verify?userId=${encodeURIComponent(result.user.userId)}`} className="btn-primary">
                  Verify My Face
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button type="button" onClick={resetForm} className="btn-secondary">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Register Another
                </button>
                <Link href="/" className="btn-ghost">
                  Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="full-name" className="mb-1.5 block text-sm font-medium text-stone-800">
                    Full Name <span className="text-sky-700">*</span>
                  </label>
                  <input
                    id="full-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Ada Lovelace"
                    maxLength={80}
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "full-name-error" : undefined}
                    className="input-field"
                  />
                  {fieldErrors.name && (
                    <p id="full-name-error" role="alert" className="mt-1.5 text-xs text-rose-600">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="age" className="mb-1.5 block text-sm font-medium text-stone-800">
                    Age <span className="text-xs font-normal text-stone-500">(optional)</span>
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={120}
                    value={age}
                    onChange={(event) => setAge(event.target.value)}
                    placeholder="e.g. 29"
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.age)}
                    aria-describedby={fieldErrors.age ? "age-error" : undefined}
                    className="input-field"
                  />
                  {fieldErrors.age && (
                    <p id="age-error" role="alert" className="mt-1.5 text-xs text-rose-600">{fieldErrors.age}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="user-id" className="mb-1.5 block text-sm font-medium text-stone-800">
                  Unique User ID <span className="text-xs font-normal text-stone-500">(automatically generated)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="user-id"
                    name="userId"
                    type="text"
                    value={userId}
                    readOnly
                    className="input-field mono tracking-wider text-orange-700"
                    aria-describedby="user-id-help"
                  />
                  <button
                    type="button"
                    onClick={() => setUserId(generateUserIdCandidate())}
                    disabled={submitting}
                    className="btn-secondary shrink-0 px-3"
                    aria-label="Generate a new User ID"
                    title="Generate a new User ID"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p id="user-id-help" className="mt-1.5 text-xs text-stone-500">
                  Generated for you. Save it after registration — you will need it on the verification page.
                </p>
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium text-stone-800">
                  Photograph <span className="text-sky-700">*</span>
                </p>
                <PhotoInput value={photo} onChange={setPhoto} disabled={submitting} idPrefix="register" />
                {fieldErrors.photo && (
                  <p role="alert" className="mt-1.5 text-xs text-rose-600">{fieldErrors.photo}</p>
                )}
              </div>

              <div>
                <div
                  role="group"
                  aria-labelledby="consent-message"
                  aria-invalid={Boolean(fieldErrors.consent)}
                  aria-describedby={fieldErrors.consent ? "consent-error" : undefined}
                  className={`rounded-xl border p-3.5 text-sm leading-relaxed text-stone-700 transition ${
                    consent ? "border-orange-400/60 bg-orange-50" : "border-sky-400/30 bg-orange-50/70"
                  }`}
                >
                  <p id="consent-message" className="text-stone-700">
                    I give explicit consent to create a 128-number face template from this photograph for this
                    educational demonstration. I can delete my registration at any time.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConsent(true)}
                      disabled={submitting}
                      aria-pressed={consent}
                      className={consent ? "btn-primary px-3 py-2 text-xs" : "btn-secondary px-3 py-2 text-xs"}
                    >
                      I Agree &amp; Continue
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsent(false)}
                      disabled={submitting}
                      className="btn-ghost px-3 py-2 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                {fieldErrors.consent && (
                  <p id="consent-error" role="alert" className="mt-1.5 text-xs text-rose-600">{fieldErrors.consent}</p>
                )}
              </div>

              {apiError && (
                <div role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/13 p-3.5 text-sm text-rose-800">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-medium">{apiError.message}</p>
                      {apiError.recovery && <p className="mt-1 text-xs leading-relaxed text-rose-700/80">{apiError.recovery}</p>}
                      <p className="mono mt-1.5 text-[10px] uppercase tracking-wider text-rose-600/60">Code: {apiError.code}</p>
                    </div>
                  </div>
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm tracking-wide">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analysing face &amp; building template…
                  </>
                ) : (
                  <>
                    <ScanFace className="h-4 w-4" aria-hidden="true" />
                    REGISTER MY FACE
                  </>
                )}
              </button>
              {submitting && (
                <p className="text-center text-xs text-stone-500">
                  Detecting one face, aligning the crop and generating your SFace embedding. This can take a few seconds.
                </p>
              )}
              <p className="text-center text-xs text-stone-500">
                Already registered?{" "}
                <Link href="/verify" className="text-sky-700 underline-offset-4 hover:underline">
                  Verify your face
                </Link>
              </p>
            </form>
          )}
        </motion.div>

        <motion.aside initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }} className="space-y-5">
          <div className="panel p-6">
            <span className="chip">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Registration workflow
            </span>
            <h2 className="mt-4 text-lg font-semibold text-stone-950">What happens when you submit</h2>
            <ol className="mt-4 space-y-3">
              {PIPELINE.map((item, index) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-stone-700">
                  <span className="mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-400/[0.10] text-[10px] text-orange-700">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {item}
                </li>
              ))}
            </ol>
          </div>

          <div className="panel p-6">
            <h2 className="text-base font-semibold text-stone-950">Photograph checklist</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-stone-700">
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> One face only — multiple faces are rejected.</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Face the camera directly with even lighting.</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Keep your whole face visible without sunglasses or heavy blur.</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Maximum upload size is 8 MB (JPEG, PNG or WebP).</li>
            </ul>
            <p className="mt-4 rounded-lg border border-sky-400/25 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-stone-600">
              This is an educational demonstration. Do not upload photographs of other people without their permission.
            </p>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
