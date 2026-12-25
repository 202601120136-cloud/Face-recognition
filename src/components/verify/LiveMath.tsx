"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  Grid3x3,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  Sigma,
  SkipBack,
  SkipForward,
  XCircle,
} from "lucide-react";
import { KatexFormula } from "@/components/math/KatexFormula";
import { formatFixed, formatSigned } from "@/lib/client-utils";
import type { VerifyTrace } from "@/lib/types";

type LiveMathProps = {
  trace: VerifyTrace;
  photoDataUrl: string | null;
  isReplay: boolean;
};

const STEP_DURATIONS = [3400, 4000, 3400, 4400, 5400, 4000, 4200, 3200];

const STEPS = [
  {
    key: "detection",
    title: "Face Detection",
    concept: "Coordinate Geometry & Image Processing",
    explanation:
      "Face detection identifies the location and boundaries of a face within an image.",
    icon: ScanFace,
  },
  {
    key: "matrices",
    title: "Image Processing & Matrices",
    concept: "Matrices & Linear Algebra",
    explanation:
      "The aligned face is made of pixels. Each pixel becomes a number in a matrix; matrices let us process images algebraically.",
    icon: Grid3x3,
  },
  {
    key: "features",
    title: "Feature Extraction",
    concept: "Neural Network Forward Pass",
    explanation:
      "Feature extraction converts important image information into numerical representations that help distinguish faces.",
    icon: Cpu,
  },
  {
    key: "vector",
    title: "Vector Generation",
    concept: "Vectors in ℝ¹²⁸",
    explanation:
      "The SFace model outputs a 128-dimensional face embedding — a vector of real numbers that represents this face.",
    icon: Layers,
  },
  {
    key: "dot",
    title: "Dot Product",
    concept: "Vector Multiplication & Summation",
    explanation:
      "The dot product multiplies corresponding components of the registered template A and your new embedding B, then sums all 128 products.",
    icon: Sigma,
  },
  {
    key: "magnitude",
    title: "Vector Magnitude",
    concept: "Euclidean Norm & Square Roots",
    explanation:
      "The magnitude (length) of each vector comes from the square root of the sum of its squared components.",
    icon: Sigma,
  },
  {
    key: "cosine",
    title: "Cosine Similarity",
    concept: "Angle Between Vectors",
    explanation:
      "Cosine similarity measures the angle between two embeddings. It is a similarity measure in [-1, 1], not a probability.",
    icon: ShieldCheck,
  },
  {
    key: "decision",
    title: "Final Matching Decision",
    concept: "Threshold Comparison & Classification",
    explanation:
      "The actual cosine similarity is compared with the configured SFace threshold to produce the backend's verification decision.",
    icon: CheckCircle2,
  },
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function StepHeader({ stepIndex }: { stepIndex: number }) {
  const step = STEPS[stepIndex];
  const Icon = step.icon;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip">
          Step {String(stepIndex + 1).padStart(2, "0")} / 08
        </span>
        <span className="chip border-sky-400/35 bg-sky-400/[0.09] text-orange-700/90">{step.concept}</span>
      </div>
      <div className="mt-3 flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-400/13 text-sky-700">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-semibold text-stone-950 sm:text-2xl">{step.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">{step.explanation}</p>
        </div>
      </div>
    </div>
  );
}

function FormulaBox({ formula, label }: { formula: string; label?: string }) {
  return (
    <div className="panel-soft px-4 py-3">
      {label && <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em] text-stone-500">{label}</p>}
      <div className="mono overflow-x-auto text-[13px] text-orange-700/95">
        <KatexFormula formula={formula} display />
      </div>
    </div>
  );
}

function ValuePill({ label, value, reveal = true, tone = "cyan" }: { label: string; value: string; reveal?: boolean; tone?: "cyan" | "blue" | "emerald" | "rose" }) {
  const toneClass =
    tone === "emerald"
      ? "text-orange-700"
      : tone === "rose"
        ? "text-rose-700"
        : tone === "blue"
          ? "text-orange-700"
          : "text-orange-700";
  return (
    <div className="panel-soft p-3">
      <p className="text-[11px] uppercase tracking-[0.12em] text-stone-500">{label}</p>
      {reveal ? (
        <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={`mono mt-1 text-sm font-semibold ${toneClass}`}>
          {value}
        </motion.p>
      ) : (
        <p className="mono mt-1 text-sm text-stone-400">waiting…</p>
      )}
    </div>
  );
}

function PhotoStage({
  trace,
  photoDataUrl,
  stepIndex,
  progress,
  isReplay,
}: {
  trace: VerifyTrace;
  photoDataUrl: string | null;
  stepIndex: number;
  progress: number;
  isReplay: boolean;
}) {
  const { box } = trace.detection;
  const landmarks = trace.detection.landmarks;
  const w = trace.detection.originalWidth;
  const h = trace.detection.originalHeight;
  const clampProgress = clamp01(progress);
  const isDetectionStep = stepIndex === 0;
  const isFeatureStep = stepIndex === 3;
  const strokeWidth = Math.max(2, Math.min(w, h) * 0.006);
  const pointRadius = Math.max(3.5, Math.min(w, h) * 0.009);
  const labelSize = Math.max(11, Math.min(w, h) * 0.021);
  const boxPerimeter = 2 * (box.width + box.height);
  const boxDashOffset = isDetectionStep ? boxPerimeter * (1 - clampProgress) : 0;

  const p0 = landmarks[0];
  const p1 = landmarks[1];
  const interocular = p0 && p1 ? Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) : 0;

  const source = photoDataUrl || trace.preprocessing.alignedImage;

  return (
    <div className="panel p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="chip">
            <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
            Your photograph
          </span>
          {isReplay && <span className="chip border-sky-400/35 bg-sky-400/[0.09] text-orange-700/90">Replay of saved results</span>}
        </div>
        <span className="mono text-[11px] text-stone-500">{w} × {h} px</span>
      </div>

      <div className="relative flex justify-center overflow-hidden rounded-xl border border-sky-400/25 bg-black/70 p-2">
        <div className="relative inline-block max-w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={source}
            alt="Actual photograph submitted for this verification"
            className="block max-h-[520px] max-w-full rounded-lg object-contain"
          />
          <svg
            viewBox={`0 0 ${w} ${h}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <filter id="landmarkGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g opacity={isDetectionStep ? 1 : 0.55}>
              <rect
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                rx={Math.max(4, box.width * 0.04)}
                fill="rgba(251,146,60,0.14)"
                stroke={isDetectionStep ? "#fb923c" : "rgba(253,186,116,0.9)"}
                strokeWidth={strokeWidth}
                strokeDasharray={boxPerimeter}
                strokeDashoffset={boxDashOffset}
                strokeLinecap="round"
              />
              <rect
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                rx={Math.max(4, box.width * 0.04)}
                fill="none"
                stroke="rgba(253,186,116,0.55)"
                strokeWidth={Math.max(1, strokeWidth * 0.35)}
                strokeDasharray={`${Math.max(4, box.width * 0.06)} ${Math.max(4, box.width * 0.05)}`}
              />
              <text
                x={box.x}
                y={Math.max(labelSize, box.y - labelSize * 0.45)}
                fill="#fff7ed"
                stroke="rgba(36,31,28,0.75)"
                strokeWidth={Math.max(1, labelSize * 0.08)}
                paintOrder="stroke"
                fontSize={labelSize}
                fontFamily="monospace"
              >
                face [{box.x.toFixed(0)}, {box.y.toFixed(0)}, {box.width.toFixed(0)}×{box.height.toFixed(0)}]
              </text>

              <line
                x1={p0?.[0]}
                y1={p0?.[1]}
                x2={p1?.[0]}
                y2={p1?.[1]}
                stroke="rgba(125,211,252,0.9)"
                strokeWidth={Math.max(1, strokeWidth * 0.5)}
                strokeDasharray={`${Math.max(3, labelSize * 0.4)} ${Math.max(3, labelSize * 0.3)}`}
              />
              {landmarks.map(([lx, ly], index) => {
                const appearAt = 0.25 + index * 0.11;
                const visible = !isDetectionStep || clampProgress >= appearAt;
                return (
                  <g key={`${lx}-${ly}-${index}`} opacity={visible ? 1 : 0}>
                    {isDetectionStep && (
                      <circle
                        cx={lx}
                        cy={ly}
                        r={pointRadius * 2}
                        fill="none"
                        stroke="rgba(125,211,252,0.85)"
                        strokeWidth={Math.max(1, strokeWidth * 0.4)}
                      >
                        <animate attributeName="r" values={`${pointRadius};${pointRadius * 3.2}`} dur="2.2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.6;0" dur="2.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={lx}
                      cy={ly}
                      r={pointRadius}
                      fill="#38bdf8"
                      stroke="#241f1c"
                      strokeWidth={Math.max(1, strokeWidth * 0.35)}
                      filter={isDetectionStep ? "url(#landmarkGlow)" : undefined}
                    />
                    <text
                      x={lx + pointRadius * 1.8}
                      y={ly - pointRadius * 1.5}
                      fill="#ffffff"
                      stroke="rgba(36,31,28,0.75)"
                      strokeWidth={Math.max(1, labelSize * 0.07)}
                      paintOrder="stroke"
                      fontSize={labelSize * 0.82}
                      fontFamily="monospace"
                    >
                      L{index + 1}
                    </text>
                  </g>
                );
              })}
            </g>

            {isFeatureStep && (
              <g opacity={0.55 + 0.35 * Math.sin(clampProgress * Math.PI * 6) ** 2}>
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.width}
                  height={box.height}
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(5, box.width * 0.04)} ${Math.max(4, box.width * 0.03)}`}
                  className="animate-dash"
                />
              </g>
            )}
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
            <div className="animate-scan absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-orange-300/85 to-transparent" />
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className={`panel-soft overflow-hidden p-2 transition ${stepIndex === 0 || stepIndex >= 4 ? "border-sky-400/50" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={source} alt="Original submitted photograph thumbnail" className="mx-auto h-16 w-full rounded object-cover" />
          <p className="mt-1.5 text-center text-[10px] uppercase tracking-wider text-stone-600">Original</p>
        </div>
        <div className={`panel-soft overflow-hidden p-2 transition ${stepIndex >= 1 && stepIndex <= 3 ? "border-sky-400/55" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={trace.preprocessing.alignedImage} alt="Actual 112 by 112 aligned face crop" className="mx-auto h-16 w-full rounded object-contain" />
          <p className="mt-1.5 text-center text-[10px] uppercase tracking-wider text-stone-600">Aligned 112×112</p>
        </div>
        <div className={`panel-soft overflow-hidden p-2 transition ${stepIndex === 1 ? "border-sky-400/55" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={trace.preprocessing.grayscaleImage} alt="Actual grayscale aligned face crop" className="mx-auto h-16 w-full rounded object-contain" />
          <p className="mt-1.5 text-center text-[10px] uppercase tracking-wider text-stone-600">Grayscale</p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="panel-soft p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">Detected face box</p>
          <p className="mono mt-1 text-[11px] text-orange-700">
            x={box.x.toFixed(1)} y={box.y.toFixed(1)}
          </p>
          <p className="mono text-[11px] text-stone-600">
            w={box.width.toFixed(1)} h={box.height.toFixed(1)}
          </p>
        </div>
        <div className="panel-soft p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">Inter-ocular distance</p>
          <p className="mono mt-1 text-[11px] text-orange-700">{interocular.toFixed(2)} px</p>
          <p className="text-[10px] text-stone-500">from actual landmarks</p>
        </div>
        <div className="panel-soft p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">Detection score</p>
          <p className="mono mt-1 text-[11px] text-orange-700">{trace.detection.score.toFixed(4)}</p>
          <p className="text-[10px] text-stone-500">threshold ≥ {trace.detection.scoreThreshold}</p>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-stone-500">
        The original photograph stays visible throughout. The aligned crop and grayscale previews are real outputs generated
        from this photograph during processing.
      </p>
    </div>
  );
}

function DetectionStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const d = trace.detection;
  const p = clamp01(progress);
  const landmarksRevealed = p >= 0.72 ? 5 : Math.min(5, Math.floor((p / 0.72) * 5));
  const interocular = d.landmarks[0] && d.landmarks[1] ? Math.hypot(d.landmarks[1][0] - d.landmarks[0][0], d.landmarks[1][1] - d.landmarks[0][1]) : 0;

  return (
    <div className="space-y-4">
      <StepHeader stepIndex={0} />
      <FormulaBox
        label="Coordinate geometry"
        formula="\text{box} = (x, y, w, h), \qquad L_k = (x_k, y_k), \qquad d = \sqrt{(x_2-x_1)^2+(y_2-y_1)^2}"
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <ValuePill label="Image size (px)" value={`${d.originalWidth} × ${d.originalHeight}`} reveal={p > 0.05} />
        <ValuePill label="Faces detected" value={`${d.faceCount} (exactly one required)`} reveal={p > 0.1} tone="emerald" />
        <ValuePill label="Box x, y" value={`(${d.box.x.toFixed(2)}, ${d.box.y.toFixed(2)})`} reveal={p > 0.2} />
        <ValuePill label="Box width, height" value={`${d.box.width.toFixed(2)} × ${d.box.height.toFixed(2)} px`} reveal={p > 0.28} />
        <ValuePill label="YuNet confidence" value={d.score.toFixed(6)} reveal={p > 0.35} />
        <ValuePill label="Inter-ocular distance" value={`${interocular.toFixed(2)} px`} reveal={p > 0.62} tone="blue" />
      </div>

      <div className="panel-soft overflow-hidden">
        <div className="flex items-center justify-between border-b border-sky-400/25 px-3 py-2">
          <p className="text-xs font-medium text-stone-700">Detected facial landmarks (actual YuNet output)</p>
          <span className="mono text-[10px] text-stone-500">5 points</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-3 py-2 font-medium">Point</th>
                <th className="px-3 py-2 font-medium">Landmark</th>
                <th className="px-3 py-2 font-medium">x (px)</th>
                <th className="px-3 py-2 font-medium">y (px)</th>
              </tr>
            </thead>
            <tbody className="mono text-stone-700">
              {d.landmarks.map(([lx, ly], index) => {
                const visible = index < landmarksRevealed;
                return (
                  <tr key={index} className="border-t border-stone-200/60">
                    <td className="px-3 py-1.5 text-sky-700/80">L{index + 1}</td>
                    <td className="px-3 py-1.5 font-sans text-stone-700">{d.landmarkLabels[index] || `landmark ${index + 1}`}</td>
                    <td className="px-3 py-1.5">{visible ? lx.toFixed(2) : "—"}</td>
                    <td className="px-3 py-1.5">{visible ? ly.toFixed(2) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-stone-500">
        Geometry connects pixel coordinates to facial structure. These exact coordinates are used to align the face to a
        canonical 112 × 112 crop before feature extraction.
      </p>
    </div>
  );
}

function MatrixStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const matrix = trace.preprocessing.matrix;
  const flat = useMemo(() => matrix.flat(), [matrix]);
  const revealed = Math.min(64, Math.floor(p * 64));
  const min = Math.min(...flat);
  const max = Math.max(...flat);

  return (
    <div className="space-y-4">
      <StepHeader stepIndex={1} />
      <FormulaBox label="Matrices" formula="A = [a_{ij}] \in \mathbb{R}^{8 \times 8}, \qquad a_{ij} \in [0, 255]" />
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="chip">Aligned crop: {trace.preprocessing.alignedSize} × {trace.preprocessing.alignedSize} px</span>
        <span className="chip">3 colour channels</span>
        <span className="chip">Full tensor: {trace.preprocessing.tensorElements.toLocaleString()} values</span>
      </div>
      <div className="panel-soft p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-stone-700">Actual sampled grayscale matrix</p>
          <span className="mono text-[10px] text-stone-500">{revealed}/64 cells revealed</span>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {flat.map((value, index) => {
            const visible = index < revealed;
            const intensity = visible ? value / 255 : 0;
            return (
              <div
                key={index}
                className="mono flex h-10 items-center justify-center rounded-md border border-sky-400/25 text-[10px] transition-colors sm:h-11 sm:text-[11px]"
                style={{
                  backgroundColor: visible ? `rgba(56, 189, 248, ${0.06 + intensity * 0.34})` : "rgba(120,90,70,0.08)",
                  color: visible ? (intensity > 0.55 ? "#0c4a6e" : "#075985") : "#a8a29e",
                }}
              >
                {visible ? value : "·"}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-stone-500">
          <span>Min pixel value: <span className="mono text-stone-700">{revealed > 0 ? min : "—"}</span></span>
          <span>Max pixel value: <span className="mono text-stone-700">{revealed > 0 ? max : "—"}</span></span>
          <span>8 rows × 8 columns</span>
        </div>
      </div>
      <div className="rounded-xl border border-sky-400/27 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-stone-600">
        <span className="font-medium text-orange-700/90">Sampled visualization:</span> {trace.preprocessing.matrixNote}
      </div>
      <p className="text-xs leading-relaxed text-stone-500">
        A digital photograph is a matrix of pixel intensities. Linear algebra lets a computer store, transform and compare
        these matrices efficiently.
      </p>
    </div>
  );
}

function FeatureStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const stages = [
    { label: "Aligned 112 × 112 × 3 crop", detail: `${trace.preprocessing.tensorElements.toLocaleString()} numeric input values`, at: 0.12 },
    { label: "SFace convolutional forward pass", detail: "OpenCV Zoo face_recognition_sface_2021dec.onnx", at: 0.4 },
    { label: "128-dimensional representation", detail: "output vector returned by the real model", at: 0.7 },
  ];
  return (
    <div className="space-y-4">
      <StepHeader stepIndex={2} />
      <FormulaBox label="Feature mapping" formula="f_\theta : \mathbb{R}^{112 \times 112 \times 3} \longrightarrow \mathbb{R}^{128}" />
      <div className="panel-soft p-4">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-stretch">
          <div className="relative w-32 shrink-0 overflow-hidden rounded-xl border border-sky-400/40 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={trace.preprocessing.alignedImage} alt="Actual aligned face crop processed by SFace" className="block h-32 w-32 object-cover" />
            <div className="animate-scan pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-sky-300/83" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-2">
            {stages.map((stage) => {
              const active = p >= stage.at;
              return (
                <div key={stage.label} className={`flex items-start gap-2.5 rounded-lg border p-2.5 transition ${active ? "border-sky-400/40 bg-sky-400/[0.09]" : "border-stone-200/60 bg-orange-50/50"}`}>
                  {active ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
                  )}
                  <div>
                    <p className={`text-sm font-medium ${active ? "text-stone-900" : "text-stone-500"}`}>{stage.label}</p>
                    <p className="text-[11px] text-stone-500">{active ? stage.detail : "waiting for stage…"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <ValuePill label="Recognizer model" value="SFace (112 × 112 input)" reveal={p > 0.15} />
        <ValuePill label="Model licence" value={trace.model.license} reveal={p > 0.2} tone="blue" />
        <ValuePill label="Input tensor" value={`112 × 112 × ${trace.preprocessing.channels}`} reveal={p > 0.3} />
        <ValuePill label="Backend processing time" value={`${trace.session.processingMs.toFixed(2)} ms`} reveal={p > 0.5} tone="emerald" />
      </div>
      <div className="rounded-xl border border-rose-400/30 bg-rose-400/[0.07] p-3 text-xs leading-relaxed text-rose-800/80">
        Only the model&apos;s real output is shown. Internal hidden feature maps are not fabricated or displayed because
        they are not exposed by this model.
      </div>
    </div>
  );
}

function VectorStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const values = trace.embedding.preview;
  const revealed = Math.min(values.length, Math.floor(p * values.length));
  const maxAbs = Math.max(...values.map((v) => Math.abs(v)), 1e-9);
  return (
    <div className="space-y-4">
      <StepHeader stepIndex={3} />
      <FormulaBox label="Embedding vector" formula={`V = [v_1, v_2, v_3, \\ldots, v_{${trace.embedding.dimension}}]`} />
      <div className="grid gap-2 sm:grid-cols-3">
        <ValuePill label="Vector dimension" value={`${trace.embedding.dimension} values`} reveal={p > 0.08} />
        <ValuePill label="Preview shown" value={`first ${trace.embedding.previewCount} of ${trace.embedding.dimension}`} reveal={p > 0.15} />
        <ValuePill label="Vector magnitude ‖B‖" value={formatFixed(trace.embedding.norm, 6)} reveal={p > 0.85} tone="blue" />
      </div>
      <div className="panel-soft p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-stone-700">Actual SFace output values (preview)</p>
          <span className="mono text-[10px] text-stone-500">{revealed}/{values.length} shown</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {values.map((value, index) => {
            const visible = index < revealed;
            const width = visible ? Math.max(4, (Math.abs(value) / maxAbs) * 100) : 0;
            return (
              <div key={index} className="rounded-lg border border-sky-400/25 bg-orange-50/70 p-2">
                <div className="flex items-center justify-between text-[10px] text-stone-500">
                  <span className="mono">v{index + 1}</span>
                  <span className={`mono ${visible ? (value >= 0 ? "text-orange-700" : "text-rose-600") : "text-stone-400"}`}>
                    {visible ? formatSigned(value, 4) : "—"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-orange-100/80">
                  <div
                    className={`h-full rounded-full ${value >= 0 ? "bg-gradient-to-r from-sky-400 to-sky-300" : "bg-gradient-to-r from-pink-400 to-rose-400"}`}
                    style={{ width: `${width}%`, transition: "width 120ms linear" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-stone-500">{trace.embedding.previewNote}</p>
      <p className="text-xs leading-relaxed text-stone-500">
        Each value is a coordinate in a 128-dimensional space. Similar faces land close to the same direction in this space.
      </p>
    </div>
  );
}

function DotProductStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const terms = trace.dotProduct.terms;
  const n = terms.length;
  const revealed = Math.min(n, Math.floor(p * n));
  const runningSum = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < revealed; i += 1) sum += terms[i];
    return sum;
  }, [terms, revealed]);
  const maxAbs = useMemo(() => Math.max(...terms.map((t) => Math.abs(t)), 1e-9), [terms]);
  const start = Math.max(0, revealed - 5);
  const visibleRows = [];
  for (let i = start; i < revealed; i += 1) visibleRows.push({ index: i, term: terms[i] });
  const barWidth = 600 / n;

  return (
    <div className="space-y-4">
      <StepHeader stepIndex={4} />
      <FormulaBox label="Dot product over all 128 dimensions" formula="A \cdot B = \sum_{i=1}^{128} A_i B_i" />
      <div className="grid gap-2 sm:grid-cols-2">
        <ValuePill label="Products revealed" value={`${revealed} / ${n}`} reveal={p > 0.02} />
        <ValuePill
          label={revealed === n ? "Final dot product A · B" : "Running sum of revealed terms"}
          value={revealed === n ? formatFixed(trace.dotProduct.total, 8) : formatFixed(runningSum, 8)}
          reveal={revealed > 0}
          tone="cyan"
        />
      </div>

      <div className="panel-soft p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-stone-700">All 128 actual products Aᵢ × Bᵢ</p>
          <span className="mono text-[10px] text-stone-500">index 1 → 128</span>
        </div>
        <svg viewBox="0 0 600 130" className="h-auto w-full" role="img" aria-label="Bar chart of all 128 actual component products of the dot product">
          <line x1="0" y1="65" x2="600" y2="65" stroke="rgba(120,90,70,0.22)" strokeWidth="1" />
          {terms.map((term, index) => {
            const visible = index < revealed;
            const barHeight = Math.max(1, (Math.abs(term) / maxAbs) * 52);
            const y = term >= 0 ? 65 - barHeight : 65;
            return (
              <rect
                key={index}
                x={index * barWidth + 0.35}
                y={y}
                width={Math.max(1, barWidth - 0.7)}
                height={barHeight}
                rx="0.6"
                fill={term >= 0 ? "#f97316" : "#db2777"}
                opacity={visible ? 0.88 : 0.07}
              />
            );
          })}
          {revealed > 0 && revealed < n && (
            <line x1={revealed * barWidth} y1="4" x2={revealed * barWidth} y2="126" stroke="#0369a1" strokeWidth="1.2" strokeDasharray="3 3" />
          )}
        </svg>
        <div className="mt-1 flex flex-wrap justify-between gap-2 text-[10px] text-stone-500">
          <span><span className="text-sky-700">■</span> positive product</span>
          <span><span className="text-rose-500">■</span> negative product</span>
          <span>Bar height = |Aᵢ × Bᵢ|</span>
        </div>
      </div>

      <div className="panel-soft overflow-hidden">
        <div className="flex items-center justify-between border-b border-sky-400/25 px-3 py-2">
          <p className="text-xs font-medium text-stone-700">Latest multiplied terms</p>
          <span className="mono text-[10px] text-stone-500">i · Aᵢ × Bᵢ</span>
        </div>
        <div className="mono min-h-[118px] p-2 text-xs">
          {visibleRows.length === 0 ? (
            <p className="p-2 text-stone-400">{p === 0 ? "Starting component-wise multiplication…" : "—"}</p>
          ) : (
            visibleRows.map(({ index, term }) => (
              <div key={index} className="flex items-center justify-between rounded px-2 py-1">
                <span className="text-stone-500">i = {String(index + 1).padStart(3, "0")}</span>
                <span className={term >= 0 ? "text-orange-700" : "text-rose-600"}>{formatSigned(term, 6)}</span>
              </div>
            ))
          )}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-stone-500">{trace.dotProduct.note}</p>
      <p className="text-xs leading-relaxed text-stone-500">
        Only the derived product terms are displayed; your stored template components are never exposed by the API.
      </p>
    </div>
  );
}

function MagnitudeStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const m = trace.magnitudes;
  const preview = trace.embedding.preview;
  const revealed = Math.min(preview.length, Math.floor((p / 0.7) * preview.length));
  const maxNorm = Math.max(m.normA, m.normB, 1e-9);
  const widthA = Math.min(1, p / 0.75) * (m.normA / maxNorm) * 100;
  const widthB = Math.min(1, p / 0.75) * (m.normB / maxNorm) * 100;

  return (
    <div className="space-y-4">
      <StepHeader stepIndex={5} />
      <div className="grid gap-3 sm:grid-cols-2">
        <FormulaBox label="Registered template magnitude" formula="\|A\| = \sqrt{\sum_{i=1}^{128} A_i^2}" />
        <FormulaBox label="New embedding magnitude" formula="\|B\| = \sqrt{\sum_{i=1}^{128} B_i^2}" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="panel-soft p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-600">Vector A · registered</p>
            <span className="chip">server-side</span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Σ Aᵢ²</span>
              <span className="mono text-orange-700">{p > 0.25 ? formatFixed(m.sumSquaresA, 8) : "waiting…"}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">√(Σ Aᵢ²) = ‖A‖</span>
              <span className="mono font-semibold text-orange-700">{p > 0.45 ? formatFixed(m.normA, 8) : "waiting…"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-orange-100/80">
              <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-300" style={{ width: `${widthA}%` }} />
            </div>
          </div>
        </div>

        <div className="panel-soft p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-600">Vector B · new selfie</p>
            <span className="chip">from your photo</span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Σ Bᵢ²</span>
              <span className="mono text-orange-700">{p > 0.25 ? formatFixed(m.sumSquaresB, 8) : "waiting…"}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">√(Σ Bᵢ²) = ‖B‖</span>
              <span className="mono font-semibold text-orange-700">{p > 0.45 ? formatFixed(m.normB, 8) : "waiting…"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-orange-100/80">
              <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-300" style={{ width: `${widthB}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="panel-soft p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-stone-700">Squaring actual components of B (first 16 shown)</p>
          <span className="mono text-[10px] text-stone-500">{revealed}/{preview.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {preview.map((value, index) => (
            <div key={index} className="mono flex items-center justify-between rounded-md border border-sky-400/25 bg-orange-50/60 px-2 py-1.5 text-[11px]">
              <span className="text-stone-500">B{index + 1}²</span>
              <span className={index < revealed ? "text-orange-700" : "text-stone-400"}>
                {index < revealed ? formatFixed(value * value, 4) : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-sky-400/27 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-stone-600">
        Zero-vector safety: the backend rejects any vector with magnitude ≤ 10<sup>-12</sup> before dividing, so the
        cosine denominator can never be zero.
      </div>
    </div>
  );
}

function CosineStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const s = trace.similarity;
  const threshold = trace.threshold.value;
  const markerPercent = ((Math.max(-1, Math.min(1, s.value)) + 1) / 2) * 100;
  const thresholdPercent = ((threshold + 1) / 2) * 100;

  const substituted =
    p >= 0.8
      ? `\\cos\\theta = \\frac{${formatFixed(s.numerator, 4)}}{${formatFixed(s.denominator, 4)}} = ${formatFixed(s.value, 6)}`
      : p >= 0.45
        ? `\\cos\\theta = \\frac{${formatFixed(s.numerator, 4)}}{${formatFixed(trace.magnitudes.normA, 4)} \\times ${formatFixed(trace.magnitudes.normB, 4)}}`
        : "\\cos\\theta = \\frac{A \\cdot B}{\\|A\\| \\times \\|B\\|}";

  return (
    <div className="space-y-4">
      <StepHeader stepIndex={6} />
      <FormulaBox label="Cosine similarity" formula={substituted} />

      <div className="grid gap-2 sm:grid-cols-2">
        <ValuePill label="Numerator A · B" value={formatFixed(s.numerator, 8)} reveal={p > 0.12} />
        <ValuePill label="Magnitude ‖A‖" value={formatFixed(trace.magnitudes.normA, 8)} reveal={p > 0.24} tone="blue" />
        <ValuePill label="Magnitude ‖B‖" value={formatFixed(trace.magnitudes.normB, 8)} reveal={p > 0.32} tone="blue" />
        <ValuePill label="Denominator ‖A‖ × ‖B‖" value={formatFixed(s.denominator, 8)} reveal={p > 0.45} />
      </div>

      <div className="panel-soft p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-600">Cosine similarity result</p>
          <motion.p
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: p >= 0.72 ? 1 : 0.25, scale: p >= 0.72 ? 1 : 0.97 }}
            className="mono text-3xl font-semibold text-orange-700"
          >
            {p >= 0.72 ? formatFixed(s.value, 6) : "—"}
          </motion.p>
        </div>

        <div className="relative mt-8 h-3 rounded-full bg-gradient-to-r from-rose-400 via-stone-200 to-sky-400">
          <div className="absolute -top-6 left-0 mono text-[10px] text-stone-500">-1</div>
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 mono text-[10px] text-stone-500">0</div>
          <div className="absolute -top-6 right-0 mono text-[10px] text-stone-500">+1</div>
          <div className="absolute -bottom-6 left-0 mono text-[10px] text-stone-500">opposite</div>
          <div className="absolute -bottom-6 right-0 mono text-[10px] text-stone-500">identical</div>
          <div className="absolute -top-1 h-5 w-px bg-rose-400/92" style={{ left: `${thresholdPercent}%` }}>
            <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-rose-400/40 bg-white px-1.5 py-0.5 text-[9px] text-rose-700">
              threshold {formatFixed(threshold, 3)}
            </span>
          </div>
          {p >= 0.72 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -top-[7px] flex h-[26px] w-[3px] -translate-x-1/2 items-center justify-center"
              style={{ left: `${markerPercent}%` }}
            >
              <span className="absolute h-5 w-5 rounded-full border-2 border-orange-200 bg-sky-400 shadow-[0_0_18px_rgba(249,115,22,0.75)]" />
            </motion.div>
          )}
        </div>
        <div className="mt-9 grid grid-cols-3 gap-2 text-center text-[10px] text-stone-500">
          <div className="panel-soft p-2">
            <span className="mono block text-stone-700">{formatFixed(s.numerator, 4)}</span>
            numerator
          </div>
          <div className="panel-soft p-2">
            <span className="mono block text-stone-700">{formatFixed(s.denominator, 4)}</span>
            denominator
          </div>
          <div className="panel-soft p-2">
            <span className="mono block text-orange-700">{p >= 0.72 ? formatFixed(s.value, 6) : "—"}</span>
            similarity
          </div>
        </div>
      </div>

      {p >= 0.72 && p < 0.86 && (
        <p className="text-center text-[11px] text-sky-700/80">Relative direction of the two embeddings is shown on the scale above.</p>
      )}

      <div className="rounded-xl border border-rose-400/35 bg-rose-400/[0.08] p-3 text-xs leading-relaxed text-rose-800/85">
        <span className="font-semibold">Similarity ≠ probability.</span> {s.warning}
      </div>
    </div>
  );
}

function DecisionStep({ trace, progress }: { trace: VerifyTrace; progress: number }) {
  const p = clamp01(progress);
  const matched = trace.decision.matched;
  const score = trace.similarity.value;
  const threshold = trace.threshold.value;
  return (
    <div className="space-y-4">
      <StepHeader stepIndex={7} />
      <FormulaBox
        label="Matching rule"
        formula={`\\text{matched} = (\\cos\\theta \\ge ${formatFixed(threshold, 3)})`}
      />
      <div className="grid gap-2 sm:grid-cols-3">
        <ValuePill label="Actual cosine similarity" value={formatFixed(score, 6)} reveal={p > 0.15} />
        <ValuePill label="Configured threshold" value={formatFixed(threshold, 3)} reveal={p > 0.3} tone="blue" />
        <ValuePill label="Comparison operator" value={trace.threshold.operator} reveal={p > 0.42} tone="blue" />
      </div>

      <div className="panel-soft p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-600">Backend comparison</p>
        <div className="mono mt-2 flex flex-wrap items-center gap-2 text-lg text-stone-900">
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: p >= 0.5 ? 1 : 0.2 }}>{p >= 0.5 ? formatFixed(score, 6) : "—"}</motion.span>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: p >= 0.5 ? 1 : 0.2 }} className="text-sky-700">
            {trace.threshold.operator}
          </motion.span>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: p >= 0.5 ? 1 : 0.2 }}>{p >= 0.5 ? formatFixed(threshold, 3) : "—"}</motion.span>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: p >= 0.62 ? 1 : 0.2 }} className={matched ? "text-sky-700" : "text-rose-600"}>
            → {p >= 0.62 ? (matched ? "TRUE" : "FALSE") : "…"}
          </motion.span>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: p >= 0.68 ? 1 : 0.15, y: 0, scale: p >= 0.68 ? 1 : 0.98 }}
        className={`rounded-2xl border p-5 ${matched ? "border-sky-400/50 bg-sky-400/[0.11]" : "border-rose-400/50 bg-rose-500/[0.11]"}`}
        aria-live="polite"
      >
        <div className="flex items-center gap-3">
          {matched ? (
            <CheckCircle2 className="h-8 w-8 shrink-0 text-sky-700" aria-hidden="true" />
          ) : (
            <XCircle className="h-8 w-8 shrink-0 text-rose-600" aria-hidden="true" />
          )}
          <div>
            <p className={`text-xl font-semibold tracking-wide sm:text-2xl ${matched ? "text-orange-700" : "text-rose-800"}`}>
              {p >= 0.68 ? trace.decision.status : "Evaluating decision…"}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Result returned by the backend for this verification session.
            </p>
          </div>
        </div>

        {p >= 0.68 && matched && trace.registered.name && (
          <div className="mt-4 rounded-xl border border-sky-400/35 bg-sky-400/[0.09] p-3">
            <p className="text-[11px] uppercase tracking-wider text-orange-700/70">Previously registered identity</p>
            <p className="mt-1 text-base font-medium text-stone-950">{trace.registered.name}</p>
            <p className="mono mt-0.5 text-xs text-orange-700/80">User ID: {trace.registered.userId}</p>
          </div>
        )}
        {p >= 0.68 && !matched && (
          <p className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/[0.09] p-3 text-xs leading-relaxed text-rose-800/85">
            Identity not verified. No registered name is revealed for a mismatch.
          </p>
        )}
      </motion.div>

      <div className="rounded-xl border border-sky-400/27 bg-sky-400/[0.07] p-3 text-xs leading-relaxed text-stone-600">
        <span className="font-medium text-orange-700/90">Threshold source:</span> {trace.threshold.source}
      </div>
      <p className="text-xs leading-relaxed text-stone-500">
        The comparison uses the actual complete 128-dimensional embeddings. A score at or above the configured threshold
        satisfies the model&apos;s matching condition; it is not a probability of identity.
      </p>
    </div>
  );
}

export function LiveMath({ trace, photoDataUrl, isReplay }: LiveMathProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [completed, setCompleted] = useState(false);
  const progressRef = useRef(0);
  const stepRef = useRef(0);
  const lastStepRef = STEPS.length - 1;

  const applyState = useCallback((nextStep: number, nextProgress: number, nextPlaying: boolean, nextCompleted: boolean) => {
    stepRef.current = nextStep;
    progressRef.current = nextProgress;
    setStepIndex(nextStep);
    setProgress(nextProgress);
    setPlaying(nextPlaying);
    setCompleted(nextCompleted);
  }, []);

  useEffect(() => {
    if (!playing || completed) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(120, now - last);
      last = now;
      const idx = stepRef.current;
      const next = progressRef.current + dt / STEP_DURATIONS[idx];
      if (next >= 1) {
        progressRef.current = 1;
        setProgress(1);
        if (idx < lastStepRef) {
          stepRef.current = idx + 1;
          progressRef.current = 0;
          setStepIndex(idx + 1);
          setProgress(0);
          return;
        }
        setPlaying(false);
        setCompleted(true);
        return;
      }
      progressRef.current = next;
      setProgress(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, completed, stepIndex, lastStepRef]);

  const pause = () => setPlaying(false);
  const resume = () => {
    if (!completed) setPlaying(true);
  };
  const replay = () => applyState(0, 0, true, false);
  const goToStep = (index: number) => {
    const clamped = Math.max(0, Math.min(lastStepRef, index));
    applyState(clamped, 0, true, false);
  };
  const nextStep = () => {
    if (stepIndex < lastStepRef) {
      goToStep(stepIndex + 1);
    } else {
      applyState(lastStepRef, 1, false, true);
    }
  };
  const prevStep = () => {
    if (stepIndex === 0) {
      if (progress > 0 || completed) replay();
      else applyState(0, 0, true, false);
    } else {
      applyState(stepIndex - 1, 1, false, false);
    }
  };
  const jumpToStep = (index: number) => {
    if (index > stepIndex) return;
    if (index === stepIndex) {
      goToStep(index);
    } else {
      applyState(index, 1, false, false);
    }
  };

  const p = clamp01(progress);
  const overall = ((stepIndex + (completed ? 1 : p)) / STEPS.length) * 100;
  const completedCount = completed ? STEPS.length : stepIndex;
  const pendingCount = STEPS.length - completedCount - (completed ? 0 : 1);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <PhotoStage trace={trace} photoDataUrl={photoDataUrl} stepIndex={stepIndex} progress={p} isReplay={isReplay} />

        <div className="panel flex min-h-[560px] flex-col p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="chip">
              <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
              Live mathematical calculation
            </span>
            <span className="mono text-[11px] text-stone-500">
              {trace.session.verificationId}
            </span>
          </div>
          <div className="scrollbar-thin mt-4 flex-1 overflow-y-auto pr-1">
            <motion.div key={stepIndex} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28 }}>
              {stepIndex === 0 && <DetectionStep trace={trace} progress={p} />}
              {stepIndex === 1 && <MatrixStep trace={trace} progress={p} />}
              {stepIndex === 2 && <FeatureStep trace={trace} progress={p} />}
              {stepIndex === 3 && <VectorStep trace={trace} progress={p} />}
              {stepIndex === 4 && <DotProductStep trace={trace} progress={p} />}
              {stepIndex === 5 && <MagnitudeStep trace={trace} progress={p} />}
              {stepIndex === 6 && <CosineStep trace={trace} progress={p} />}
              {stepIndex === 7 && <DecisionStep trace={trace} progress={p} />}
            </motion.div>
          </div>
        </div>
      </div>

      <div className="panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-stone-900">
              {completed ? "Calculation playback complete" : `Step ${stepIndex + 1} of ${STEPS.length} · ${STEPS[stepIndex].title}`}
            </p>
            <p className="text-[11px] text-stone-500">
              {completedCount} completed · {pendingCount} pending · playback reveals the exact backend outputs (timings only control reveal)
            </p>
          </div>
          <span className="mono text-xs text-orange-700">{Math.round(overall)}%</span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-orange-100/80" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(overall)} aria-label="Verification calculation progress">
          <div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-orange-400 to-pink-400" style={{ width: `${overall}%` }} />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {STEPS.map((step, index) => {
            const isDone = index < stepIndex || completed;
            const isActive = index === stepIndex && !completed;
            const clickable = index <= stepIndex;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => jumpToStep(index)}
                disabled={!clickable}
                aria-current={isActive ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${step.title}${isDone ? " (completed)" : isActive ? " (active)" : " (pending)"}`}
                className={`relative overflow-hidden rounded-lg border px-1.5 py-2 text-left transition ${
                  isActive
                    ? "border-sky-400/65 bg-sky-400/13"
                    : isDone
                      ? "border-sky-400/30 bg-sky-400/[0.07] hover:border-sky-400/45"
                      : "border-stone-200/70 bg-stone-50 opacity-60"
                } ${clickable ? "cursor-pointer" : "cursor-default"}`}
              >
                <span className="flex items-center gap-1">
                  {isDone ? (
                    <Check className="h-3 w-3 shrink-0 text-sky-700" aria-hidden="true" />
                  ) : isActive ? (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-300" />
                  ) : (
                    <Circle className="h-3 w-3 shrink-0 text-stone-400" aria-hidden="true" />
                  )}
                  <span className={`mono text-[10px] ${isActive ? "text-orange-700" : isDone ? "text-stone-700" : "text-stone-400"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className={`mt-1 block truncate text-[10px] font-medium ${isActive ? "text-orange-700" : isDone ? "text-stone-700" : "text-stone-400"}`}>
                  {step.title}
                </span>
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-400/23">
                    <span className="block h-full bg-sky-300" style={{ width: `${p * 100}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={prevStep} className="btn-secondary px-3 py-2 text-xs" aria-label="Previous step">
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
            Previous Step
          </button>
          <button type="button" onClick={pause} disabled={!playing || completed} className="btn-secondary px-3 py-2 text-xs" aria-label="Pause calculation playback">
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            Pause
          </button>
          <button type="button" onClick={resume} disabled={playing || completed} className="btn-secondary px-3 py-2 text-xs" aria-label="Resume calculation playback">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Resume
          </button>
          <button type="button" onClick={nextStep} disabled={completed} className="btn-secondary px-3 py-2 text-xs" aria-label="Next step">
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            Next Step
          </button>
          <button type="button" onClick={replay} className="btn-secondary px-3 py-2 text-xs" aria-label="Replay calculation from the beginning">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Replay Calculation
          </button>
          <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-stone-500 sm:inline-flex">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Backend computed in {trace.session.processingMs.toFixed(0)} ms
          </span>
        </div>

        {completed && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-4 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              trace.decision.matched ? "border-sky-400/40 bg-sky-400/[0.09]" : "border-rose-400/40 bg-rose-500/[0.09]"
            }`}
          >
            <div>
              <p className={`text-sm font-semibold tracking-wide ${trace.decision.matched ? "text-orange-700" : "text-rose-800"}`}>
                {trace.decision.status}
              </p>
              <p className="mt-0.5 text-xs text-stone-600">
                Similarity {formatFixed(trace.similarity.value, 6)} vs threshold {formatFixed(trace.threshold.value, 3)}. Saved for replay in this session.
              </p>
            </div>
            <Link href="/result" className="btn-primary shrink-0">
              View Final Result
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
