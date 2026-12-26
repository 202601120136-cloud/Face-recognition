"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Camera,
  Cpu,
  Database,
  Fingerprint,
  SquareFunction,
  Grid3x3,
  Layers,
  Lightbulb,
  Lock,
  ScanFace,
  ShieldCheck,
  Sigma,
  Sparkles,
  Target,
} from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";

const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45, ease: "easeOut" as const },
};

const CONCEPTS = [
  {
    title: "Linear Algebra",
    body: "Images are matrices; embeddings are vectors. Dot products and magnitudes feed the similarity score.",
    href: "/learn#linear-algebra",
    icon: Grid3x3,
  },
  {
    title: "Geometry",
    body: "Face boxes, 5 landmark points, distances and affine alignment place every face into a common coordinate frame.",
    href: "/learn#geometry",
    icon: ScanFace,
  },
  {
    title: "Statistics",
    body: "Score distributions, false acceptance rate (FAR), false rejection rate (FRR) and threshold selection evaluate models.",
    href: "/learn#statistics",
    icon: Sigma,
  },
  {
    title: "Probability",
    body: "Useful for calibrated decisions and error rates, but cosine similarity itself is not a probability.",
    href: "/learn#probability",
    icon: Target,
  },
  {
    title: "Calculus",
    body: "Derivatives, gradients and optimisation train neural network weights. Verification only runs a forward pass.",
    href: "/learn#calculus",
    icon: SquareFunction,
  },
  {
    title: "Similarity Metrics",
    body: "Cosine similarity compares vector direction. Euclidean distance compares geometric separation.",
    href: "/learn#similarity",
    icon: Layers,
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Page 06 · About the Project"
        title="About FACE MATH AI"
        icon={<Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />}
        description="Project topic: Mathematics Behind AI-Based Face Recognition. An educational engineering project that makes the real mathematics of face recognition visible, measurable and interactive."
      />

      <motion.section {...reveal} className="panel p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <span className="chip">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              What is face recognition?
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-stone-950">
              Turning a face into numbers a computer can compare
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-700">
              Face recognition is a computer vision task where an image is searched for a human face, the face is aligned,
              and a numerical representation called an <span className="text-orange-700">embedding</span> is extracted. Two
              embeddings can then be compared mathematically to estimate whether they belong to the same person.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              FACE MATH AI demonstrates this with real open models: <span className="text-stone-800">YuNet</span> for
              detection and <span className="text-stone-800">SFace</span> for recognition. Every number shown on the live
              calculation screen comes from the photograph you submit and the model&apos;s actual output.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Detector", value: "YuNet 2023mar" },
              { label: "Recognizer", value: "SFace 2021dec" },
              { label: "Embedding", value: "128 numbers" },
              { label: "Threshold", value: "0.363 cosine" },
            ].map((item) => (
              <div key={item.label} className="panel-soft p-4">
                <p className="text-[10px] uppercase tracking-wider text-stone-500">{item.label}</p>
                <p className="mono mt-1 text-sm font-semibold text-orange-700">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      <section id="how-it-works" className="mt-8 scroll-mt-24">
        <motion.div {...reveal}>
          <span className="chip">
            <BrainCircuit className="h-3.5 w-3.5" aria-hidden="true" />
            How does it work?
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950">From selfie to decision</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-stone-600">
            Registration and verification share the same front half of the pipeline. Verification adds the comparison
            mathematics and a threshold decision.
          </p>
        </motion.div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { n: "01", title: "Detect", text: "YuNet returns a face box, 5 landmarks and a detection score. Zero faces or multiple faces are rejected." },
            { n: "02", title: "Align & preprocess", text: "The face is warped to a canonical 112 × 112 crop using landmark geometry." },
            { n: "03", title: "Embed", text: "SFace maps the aligned crop to a 128-dimensional vector of real numbers." },
            { n: "04", title: "Compare", text: "NumPy computes A·B, ‖A‖, ‖B‖ and cosine similarity using all 128 dimensions, then applies threshold 0.363." },
          ].map((step, index) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="panel p-5"
            >
              <span className="mono text-[11px] tracking-widest text-sky-700/70">{step.n}</span>
              <h3 className="mt-2 text-base font-semibold text-stone-950">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{step.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <motion.div {...reveal} className="panel p-6 sm:p-8">
          <span className="chip">
            <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
            Why is mathematics important?
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-stone-950">
            AI is applied mathematics with learned parameters
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="panel-soft p-4">
              <h3 className="text-sm font-semibold text-orange-700">Representation</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Matrices store pixels and neural network weights. Vectors represent faces in a high-dimensional space where
                geometric relationships become meaningful.
              </p>
            </div>
            <div className="panel-soft p-4">
              <h3 className="text-sm font-semibold text-orange-700">Comparison</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                The dot product, magnitudes and cosine similarity turn two lists of 128 numbers into one interpretable
                similarity score in [-1, 1].
              </p>
            </div>
            <div className="panel-soft p-4">
              <h3 className="text-sm font-semibold text-orange-700">Decision-making</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Statistics and probability quantify error rates, choose thresholds and explain the trade-off between false
                accepts and false rejects.
              </p>
            </div>
          </div>
          <Link href="/learn" className="btn-secondary mt-5">
            Study the mathematics with animated examples
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-2">
        <motion.div {...reveal} id="applications" className="panel scroll-mt-24 p-6 sm:p-7">
          <span className="chip">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Real-life applications
          </span>
          <h2 className="mt-4 text-xl font-semibold text-stone-950">Where face recognition is used</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-700">
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Unlocking phones, laptops and secure devices.</li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Attendance systems and workplace access control.</li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Banking identity checks and remote onboarding (usually combined with liveness and other factors).</li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Photo libraries that group faces of people you know.</li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Assistive identification and locating missing persons, under strict consent and oversight.</li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-sky-300" /> Airport and border verification where regulated and legally authorised.</li>
          </ul>
          <p className="mt-4 rounded-lg border border-rose-400/30 bg-rose-400/[0.07] p-3 text-xs leading-relaxed text-rose-800/75">
            Face recognition is sensitive biometric technology. Real deployments need consent, data protection, liveness
            checks, human oversight and legal compliance. FACE MATH AI is only an educational demonstration.
          </p>
        </motion.div>

        <motion.div {...reveal} id="limitations" className="panel scroll-mt-24 p-6 sm:p-7">
          <span className="chip border-rose-400/40 bg-rose-400/[0.09] text-rose-800/90">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Limitations
          </span>
          <h2 className="mt-4 text-xl font-semibold text-stone-950">What this system cannot do</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-700">
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">No liveness detection.</strong> A printed photo or screen image could be accepted; this is not anti-spoofing.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Only registered users.</strong> It cannot identify arbitrary people and never reveals a name on a mismatch.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Sensitive to image quality.</strong> Poor lighting, strong pose, occlusion, blur or very small faces can prevent detection or lower similarity.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Age and appearance changes.</strong> A template reflects one moment in time; appearance changes can cause false rejects.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Threshold trade-off.</strong> The 0.363 SFace cosine threshold balances false accepts and false rejects for that model; no threshold is universally perfect.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Bias and fairness.</strong> Model accuracy can vary across demographics; published benchmarks do not guarantee fairness for every group.</span></li>
            <li className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-rose-400/83" /> <span><strong className="font-medium text-stone-900">Similarity is not probability.</strong> A cosine score is not a confidence percentage and must not be presented as one.</span></li>
          </ul>
        </motion.div>
      </section>

      <section id="concepts" className="mt-8 scroll-mt-24">
        <motion.div {...reveal}>
          <span className="chip">
            <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
            Mathematical concepts involved
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-stone-950">The mathematics behind the demo</h2>
        </motion.div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPTS.map((concept, index) => {
            const Icon = concept.icon;
            return (
              <motion.div
                key={concept.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: (index % 3) * 0.05 }}
                className="panel flex flex-col p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/[0.11] text-sky-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-base font-semibold text-stone-950">{concept.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-stone-600">{concept.body}</p>
                <Link href={concept.href} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-700 transition hover:text-orange-700">
                  Explore topic
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section id="technologies" className="mt-8 scroll-mt-24">
        <motion.div {...reveal} className="panel p-6 sm:p-8">
          <span className="chip">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            Technologies used
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-stone-950">Real models, real calculations</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="panel-soft p-4">
              <h3 className="text-sm font-semibold text-orange-700">Interface &amp; visualisation</h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-stone-600">
                <li>• React 19 + TypeScript</li>
                <li>• Next.js 16 App Router (server route handlers + client pages)</li>
                <li>• Tailwind CSS 4 for the white / orange / light blue / light pink interface</li>
                <li>• Framer Motion for animated transitions and live step playback</li>
                <li>• Recharts for statistical and optimisation charts</li>
                <li>• KaTeX for rendered mathematical formulas</li>
              </ul>
            </div>
            <div className="panel-soft p-4">
              <h3 className="text-sm font-semibold text-orange-700">Recognition engine &amp; data</h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-stone-600">
                <li>• Python 3 with OpenCV (opencv-contrib-python)</li>
                <li>• OpenCV YuNet 2023mar — face detection + 5 landmarks</li>
                <li>• OpenCV SFace 2021dec — alignment + 128-D embeddings</li>
                <li>• NumPy — dot product, magnitudes and cosine similarity</li>
                <li>• SQLite — users, templates and verification records</li>
                <li>• Next.js API routes invoke the Python engine server-side</li>
              </ul>
            </div>
          </div>
          <p className="mt-4 rounded-xl border border-sky-400/27 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-stone-600">
            <span className="font-medium text-orange-700/90">Architecture note:</span> this sandbox provides a single Next.js
            runtime, so the modular Python recognition engine (<span className="mono">backend/face_engine.py</span>) is
            called by server-side Next.js route handlers instead of a separate FastAPI process. Detection, alignment,
            embeddings, NumPy mathematics and SQLite persistence are all genuinely executed by Python and OpenCV.
          </p>
        </motion.div>
      </section>

      <section id="privacy" className="mt-8 scroll-mt-24">
        <motion.div {...reveal} className="panel p-6 sm:p-8">
          <span className="chip">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Privacy, consent &amp; security
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-stone-950">Biometric data is sensitive personal data</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <ul className="space-y-3 text-sm leading-relaxed text-stone-700">
              <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Explicit consent is required before registration.</li>
              <li className="flex gap-2.5"><Database className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Your 128-number face template is stored; photographs are kept private and never exposed publicly.</li>
              <li className="flex gap-2.5"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Stored embeddings are never returned by any API. Only derived values needed for the live trace are sent back.</li>
              <li className="flex gap-2.5"><Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Uploaded files are validated by size, type and actual image decoding; SQL uses parameterised queries.</li>
            </ul>
            <ul className="space-y-3 text-sm leading-relaxed text-stone-700">
              <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Sensitive biometric payloads are not logged by the API routes.</li>
              <li className="flex gap-2.5"><ScanFace className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Mismatches never reveal another user&apos;s name.</li>
              <li className="flex gap-2.5"><Database className="mt-0.5 h-4 w-4 shrink-0 text-sky-700/80" aria-hidden="true" /> Delete My Data removes the template and all verification records for a User ID.</li>
              <li className="flex gap-2.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600/80" aria-hidden="true" /> This is an educational project, not a production identity security system. A real deployment would require HTTPS, authentication, encryption at rest, liveness detection and legal compliance.</li>
            </ul>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/data" className="btn-secondary">Delete My Data</Link>
            <Link href="/register" className="btn-ghost border border-sky-400/30">Try Registration</Link>
            <Link href="/verify" className="btn-ghost border border-sky-400/30">Try Verification</Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
