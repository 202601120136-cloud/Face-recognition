"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Binary,
  Boxes,
  Camera,
  Database,
  Fingerprint,
  Grid3x3,
  Lock,
  ScanFace,
  ShieldCheck,
  Sigma,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { DigitalFace } from "@/components/site/DigitalFace";

const STEPS = [
  { n: "01", title: "Face detection", text: "YuNet locates the face box and 5 landmarks.", icon: ScanFace },
  { n: "02", title: "Pixel matrices", text: "Pixels become numeric matrix values.", icon: Grid3x3 },
  { n: "03", title: "Feature extraction", text: "SFace reads the aligned 112×112 face crop.", icon: Fingerprint },
  { n: "04", title: "Vector generation", text: "A real 128-dimensional embedding is produced.", icon: Boxes },
  { n: "05", title: "Dot product", text: "A · B = Σ AᵢBᵢ over all 128 dimensions.", icon: Sigma },
  { n: "06", title: "Magnitudes", text: "‖A‖ and ‖B‖ from sums of squares.", icon: Binary },
  { n: "07", title: "Cosine similarity", text: "(A · B) / (‖A‖ × ‖B‖) — not a probability.", icon: Sparkles },
  { n: "08", title: "Matching decision", text: "Compare against the configured SFace threshold.", icon: ShieldCheck },
];

const FACTS = [
  { value: "128", label: "embedding dimensions", detail: "SFace output vector length" },
  { value: "5", label: "facial landmarks", detail: "eyes, nose, mouth corners" },
  { value: "0.363", label: "cosine threshold", detail: "configured for SFace (LFW)" },
  { value: "0", label: "public face photos", detail: "private records stay restricted" },
];

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, ease: "easeOut" as const },
};

export default function HomePage() {
  return (
    <div className="grid-lines relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.14),transparent_65%)]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
            <div className="chip">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Educational AI &amp; Computer Vision Lab
            </div>
            <h1 className="text-gradient mt-5 text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
              FACE MATH AI
            </h1>
            <p className="mt-4 text-lg font-medium text-orange-700/90 sm:text-xl">
              Mathematics Behind AI-Based Face Recognition
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-stone-700 sm:text-base">
              Discover how mathematics, linear algebra, vectors, matrices, geometry, and similarity calculations make
              AI-based face recognition possible.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600">
              Register your face, then return with a new selfie and watch the real model output drive every number on
              screen — live, step by step, on your own photograph.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="btn-primary">
                Register My Face
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/verify" className="btn-secondary">
                Verify My Face
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> Real YuNet + SFace models
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> NumPy calculations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> No mock values or random matching
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="relative"
          >
            <DigitalFace />
          </motion.div>
        </section>

        <section className="mt-16 grid gap-5 md:grid-cols-2" aria-label="Choose a face workflow">
          <motion.div {...fadeUp} className="panel interactive-lift group relative overflow-hidden p-6 transition hover:border-sky-400/45 sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-sky-400/13 blur-2xl transition group-hover:bg-sky-400/18" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="chip">Card 01</span>
                <h2 className="mt-4 text-xl font-semibold tracking-wide text-stone-950">NEW FACE REGISTRATION</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  Register your face for the first time. We detect one face, align it, and store only a 128-number
                  mathematical template — the photograph is never shown publicly.
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-400/13 text-sky-700">
                <UserPlus className="h-6 w-6" aria-hidden="true" />
              </span>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Full name, auto-generated User ID, optional age</li>
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Upload a photo or capture with your camera</li>
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Real face detection and template extraction</li>
            </ul>
            <Link href="/register" className="btn-primary mt-6 w-full sm:w-auto">
              Register My Face
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>

          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="panel interactive-lift group relative overflow-hidden p-6 transition hover:border-sky-400/45 sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-orange-500/13 blur-2xl transition group-hover:bg-orange-500/18" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="chip">Card 02</span>
                <h2 className="mt-4 text-xl font-semibold tracking-wide text-stone-950">EXISTING FACE VERIFICATION</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  Verify your identity using your previously registered face. Watch detection, vector generation, dot
                  product, magnitudes, cosine similarity and the final decision unfold live.
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-400/40 bg-sky-400/13 text-sky-700">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Enter your registered User ID</li>
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Capture or upload a new selfie</li>
              <li className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-sky-300" /> Live math animation with pause, step and replay controls</li>
            </ul>
            <Link href="/verify" className="btn-secondary mt-6 w-full sm:w-auto">
              Verify My Face
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </section>

        <section className="mt-16" aria-label="How your selfie becomes mathematics">
          <motion.div {...fadeUp} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="chip">Live pipeline</span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">
                What happens to your selfie
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                Eight real stages, each driven by the submitted photograph and the face-recognition model. No random
                numbers, no prerecorded results, no another user&apos;s photo.
              </p>
            </div>
            <Link href="/learn" className="btn-ghost self-start sm:self-auto">
              Explore the mathematics
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.n}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: (index % 4) * 0.05 }}
                  className="panel-soft relative p-4 transition hover:border-sky-400/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono text-[11px] tracking-widest text-sky-700/70">{step.n}</span>
                    <Icon className="h-4 w-4 text-sky-700/70" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-stone-900">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">{step.text}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section className="mt-16 grid gap-5 lg:grid-cols-[1fr_0.9fr]" aria-label="Real model facts and privacy">
          <motion.div {...fadeUp} className="panel p-6 sm:p-7">
            <span className="chip">Built with real mathematics</span>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {FACTS.map((fact) => (
                <div key={fact.label} className="panel-soft p-4">
                  <p className="mono text-2xl font-semibold text-orange-700">{fact.value}</p>
                  <p className="mt-1 text-xs font-medium text-stone-800">{fact.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-stone-500">{fact.detail}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-stone-600">
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">YuNet 2023mar</span>
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">SFace 2021dec</span>
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">OpenCV Zoo · MIT</span>
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">Python + NumPy</span>
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">SQLite</span>
              <span className="rounded-full border border-stone-300/70 px-2.5 py-1">Aligned 112 × 112 input</span>
            </div>
          </motion.div>

          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.08 }} className="panel relative overflow-hidden p-6 sm:p-7">
            <span className="chip">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Privacy by design
            </span>
            <h2 className="mt-4 text-xl font-semibold text-stone-950">Your face stays yours</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-700">
              <li className="flex gap-2.5">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" />
                <span>Only a 128-dimensional face template is stored in local SQLite — photographs are never shown publicly.</span>
              </li>
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" />
                <span>Stored templates are never returned by the API. Mismatches never reveal a registered name.</span>
              </li>
              <li className="flex gap-2.5">
                <Camera className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" />
                <span>You can delete your registration and verification records at any time.</span>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/about#privacy" className="btn-secondary">
                Privacy details
              </Link>
              <Link href="/data" className="btn-ghost">
                Delete My Data
              </Link>
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
