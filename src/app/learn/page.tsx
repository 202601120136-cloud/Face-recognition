"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  ChartColumn,
  ChartLine,
  Compass,
  Dices,
  Grid3x3,
  Info,
  Layers,
  Percent,
  Ruler,
  Sigma,
  Sparkles,
  SquareFunction,
  Target,
  TrendingDown,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/site/PageHeader";
import { KatexFormula } from "@/components/math/KatexFormula";

const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.45, ease: "easeOut" as const },
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  border: "1px solid rgba(14,165,233,0.42)",
  borderRadius: "10px",
  fontSize: "11px",
  color: "#241f1c",
};

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

function ExampleBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-400/[0.09] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-rose-700/85">
      Educational example
    </span>
  );
}

function TopicCard({
  title,
  formula,
  example,
  application,
  animation,
  note,
}: {
  title: string;
  formula: string;
  example: React.ReactNode;
  application: string;
  animation: React.ReactNode;
  note?: string;
}) {
  return (
    <motion.article {...reveal} className="panel overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold tracking-tight text-stone-950">{title}</h3>
        <ExampleBadge />
      </div>

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="min-w-0 space-y-3">
          <div className="panel-soft min-w-0 px-4 py-3">
            <div className="mono min-w-0 overflow-x-auto text-[13px] text-orange-700/95">
              <KatexFormula formula={formula} display />
            </div>
          </div>
          <div className="rounded-xl border border-rose-400/27 bg-rose-400/[0.06] p-3.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-rose-700/70">
              Simple numerical example · illustrative numbers
            </p>
            <div className="mt-2 text-sm leading-relaxed text-stone-800">{example}</div>
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            <span className="font-medium text-orange-700/90">Application in face recognition:</span> {application}
          </p>
        </div>

        <div className="panel-soft flex min-w-0 flex-col p-4">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
            <Activity className="h-3.5 w-3.5 text-sky-600/70" aria-hidden="true" />
            Animated explanation · educational
          </div>
          <div className="mt-3 flex flex-1 items-center justify-center">{animation}</div>
          {note && <p className="mt-2 text-[11px] leading-relaxed text-stone-500">{note}</p>}
        </div>
      </div>
    </motion.article>
  );
}

function TopicSection({
  id,
  icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-400/13 text-sky-700">
          {icon}
        </span>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-950">{title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone-600">{description}</p>
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

/* ------------------------------ animations ------------------------------ */

function MatrixAnim() {
  const cells = [120, 85, 200, 42, 190, 77, 160, 230, 95];
  return (
    <div className="w-full max-w-[260px]">
      <div className="grid grid-cols-3 gap-1.5">
        {cells.map((value, index) => (
          <motion.div
            key={index}
            animate={{ opacity: [0.35, 1, 0.35], scale: [1, 1.03, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: index * 0.18, ease: "easeInOut" }}
            className="mono flex h-12 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-400/13 text-xs text-orange-700"
          >
            {value}
          </motion.div>
        ))}
      </div>
      <p className="mono mt-2 text-center text-[10px] text-stone-500">A ∈ ℝ³ˣ³ · example pixel patch</p>
    </div>
  );
}

function VectorAnim() {
  return (
    <svg viewBox="0 0 220 150" className="h-auto w-full max-w-[260px]" role="img" aria-label="Vector arrow for (3, 4) on coordinate axes">
      <line x1="30" y1="120" x2="200" y2="120" stroke="rgba(120,90,70,0.28)" strokeWidth="1" />
      <line x1="30" y1="120" x2="30" y2="15" stroke="rgba(120,90,70,0.28)" strokeWidth="1" />
      {[1, 2, 3, 4, 5].map((n) => (
        <g key={n}>
          <line x1={30 + n * 30} y1="120" x2={30 + n * 30} y2="124" stroke="rgba(120,90,70,0.4)" />
          <line x1="26" y1={120 - n * 22} x2="30" y2={120 - n * 22} stroke="rgba(120,90,70,0.4)" />
        </g>
      ))}
      <motion.line
        x1="30"
        y1="120"
        x2="120"
        y2="32"
        stroke="#f97316"
        strokeWidth="2.5"
        strokeLinecap="round"
        animate={{ pathLength: [0, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut" }}
      />
      <motion.circle
        cx="120"
        cy="32"
        r="4"
        fill="#0369a1"
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
      />
      <line x1="120" y1="32" x2="120" y2="120" stroke="rgba(14,165,233,0.55)" strokeDasharray="3 3" />
      <line x1="30" y1="120" x2="120" y2="120" stroke="rgba(14,165,233,0.55)" strokeDasharray="3 3" />
      <text x="72" y="138" fill="#0369a1" fontSize="10" fontFamily="monospace">3</text>
      <text x="124" y="82" fill="#0369a1" fontSize="10" fontFamily="monospace">4</text>
      <text x="128" y="28" fill="#0369a1" fontSize="10" fontFamily="monospace">v = (3, 4)</text>
    </svg>
  );
}

function DotProductAnim() {
  const terms = [
    { a: 1, b: 4, p: 4 },
    { a: 2, b: 5, p: 10 },
    { a: 3, b: 6, p: 18 },
  ];
  return (
    <div className="w-full max-w-[280px]">
      <div className="space-y-2">
        {terms.map((term, index) => (
          <motion.div
            key={index}
            animate={{ opacity: [0.4, 1, 0.4], borderColor: ["rgba(249,115,22,0.18)", "rgba(14,165,233,0.75)", "rgba(249,115,22,0.18)"] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: index * 0.45 }}
            className="mono flex items-center justify-between rounded-lg border bg-[#fff7ed]/60 px-3 py-2 text-xs"
          >
            <span className="text-stone-600">{term.a} × {term.b}</span>
            <span className="text-orange-700">= {term.p}</span>
          </motion.div>
        ))}
      </div>
      <motion.div
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2.4, repeat: Infinity, delay: 1.5 }}
        className="mono mt-3 rounded-lg border border-sky-400/40 bg-sky-400/13 px-3 py-2 text-center text-sm text-orange-700"
      >
        4 + 10 + 18 = 32
      </motion.div>
    </div>
  );
}

function MagnitudeAnim() {
  return (
    <svg viewBox="0 0 240 150" className="h-auto w-full max-w-[260px]" role="img" aria-label="Right triangle with legs 3 and 4 and hypotenuse 5">
      <motion.path
        d="M40 120 L160 120 L160 40 Z"
        fill="rgba(249,115,22,0.08)"
        stroke="#f97316"
        strokeWidth="2.5"
        strokeLinejoin="round"
        animate={{ pathLength: [0, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut" }}
      />
      <rect x="146" y="106" width="14" height="14" fill="none" stroke="rgba(120,90,70,0.45)" />
      <text x="96" y="138" fill="#0369a1" fontSize="11" fontFamily="monospace">3 (v₁)</text>
      <text x="170" y="84" fill="#0369a1" fontSize="11" fontFamily="monospace">4 (v₂)</text>
      <text x="62" y="72" fill="#0369a1" fontSize="11" fontFamily="monospace">‖v‖ = 5</text>
      <text x="40" y="24" fill="rgba(120,90,70,0.75)" fontSize="9" fontFamily="monospace">√(3² + 4²) = √25 = 5</text>
    </svg>
  );
}

function CoordinatesAnim() {
  return (
    <svg viewBox="0 0 280 150" className="h-auto w-full max-w-[300px]" role="img" aria-label="Coordinate geometry example with two eye points">
      <line x1="20" y1="120" x2="260" y2="120" stroke="rgba(120,90,70,0.28)" />
      <line x1="20" y1="120" x2="20" y2="15" stroke="rgba(120,90,70,0.28)" />
      {[20, 60, 100, 140, 180, 220, 260].map((x) => (
        <line key={x} x1={x} y1="116" x2={x} y2="124" stroke="rgba(120,90,70,0.35)" />
      ))}
      {[20, 60, 100, 120].map((y) => (
        <line key={y} x1="16" y1={y} x2="24" y2={y} stroke="rgba(120,90,70,0.35)" />
      ))}
      <line x1="60" y1="60" x2="180" y2="60" stroke="#f97316" strokeWidth="2" strokeDasharray="5 4" className="animate-dash" />
      <circle cx="60" cy="60" r="5" fill="#0ea5e9" />
      <circle cx="180" cy="60" r="5" fill="#0ea5e9" />
      <motion.circle cx="60" cy="60" r="9" fill="none" stroke="rgba(14,165,233,0.66)" initial={{ r: 9, opacity: 0.7 }} animate={{ r: [6, 15], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity }} />
      <motion.circle cx="180" cy="60" r="9" fill="none" stroke="rgba(14,165,233,0.66)" initial={{ r: 9, opacity: 0.7 }} animate={{ r: [6, 15], opacity: [0.7, 0] }} transition={{ duration: 2.2, repeat: Infinity, delay: 0.4 }} />
      <text x="46" y="50" fill="#0369a1" fontSize="10" fontFamily="monospace">(100, 80)</text>
      <text x="166" y="50" fill="#0369a1" fontSize="10" fontFamily="monospace">(160, 80)</text>
      <text x="104" y="78" fill="#db2777" fontSize="10" fontFamily="monospace">d = 60 px</text>
      <text x="26" y="140" fill="rgba(120,90,70,0.72)" fontSize="9" fontFamily="monospace">x →</text>
      <text x="8" y="20" fill="rgba(120,90,70,0.72)" fontSize="9" fontFamily="monospace">y ↑</text>
    </svg>
  );
}

function LandmarksAnim() {
  const points = [
    { x: 70, y: 62, label: "L1" },
    { x: 150, y: 62, label: "L2" },
    { x: 110, y: 88, label: "L3" },
    { x: 84, y: 112, label: "L4" },
    { x: 136, y: 112, label: "L5" },
  ];
  return (
    <svg viewBox="0 0 220 150" className="h-auto w-full max-w-[250px]" role="img" aria-label="Five facial landmarks on a face outline">
      <path d="M110 14 C64 14 44 48 46 86 C48 118 68 140 94 146 C102 148 118 148 126 146 C152 140 172 118 174 86 C176 48 156 14 110 14 Z" fill="rgba(252,231,243,0.5)" stroke="rgba(14,165,233,0.70)" strokeWidth="1.5" />
      {points.map((point, index) => (
        <motion.g key={point.label} animate={{ opacity: [0.45, 1, 0.45] }} transition={{ duration: 2.2, repeat: Infinity, delay: index * 0.32 }}>
          <circle cx={point.x} cy={point.y} r="10" fill="rgba(249,115,22,0.12)" />
          <circle cx={point.x} cy={point.y} r="3.5" fill="#0ea5e9" />
          <text x={point.x + 8} y={point.y - 6} fill="#7c2d12" fontSize="8" fontFamily="monospace">{point.label}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function AlignmentAnim() {
  return (
    <svg viewBox="0 0 300 150" className="h-auto w-full max-w-[320px]" role="img" aria-label="Face alignment from tilted landmarks to a canonical square">
      <g opacity="0.9">
        <path d="M32 38 L102 28 L112 108 L40 118 Z" fill="rgba(249,115,22,0.06)" stroke="rgba(14,165,233,0.62)" strokeDasharray="4 3" />
        <circle cx="52" cy="58" r="3" fill="#0ea5e9" />
        <circle cx="86" cy="53" r="3" fill="#0ea5e9" />
        <circle cx="71" cy="76" r="3" fill="#0ea5e9" />
        <circle cx="59" cy="98" r="3" fill="#0ea5e9" />
        <circle cx="82" cy="95" r="3" fill="#0ea5e9" />
        <text x="34" y="138" fill="rgba(120,90,70,0.75)" fontSize="9" fontFamily="monospace">detected (tilted)</text>
      </g>
      <motion.path d="M138 76 L166 76 M158 68 L166 76 L158 84" fill="none" stroke="#f97316" strokeWidth="2" animate={{ x: [0, 6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} />
      <g>
        <motion.rect
          x="200"
          y="35"
          width="72"
          height="72"
          rx="4"
          fill="rgba(249,115,22,0.08)"
          stroke="#f97316"
          strokeWidth="2"
          animate={{ rotate: [0, 0, 0] }}
        />
        <circle cx="222" cy="60" r="3" fill="#0ea5e9" />
        <circle cx="250" cy="60" r="3" fill="#0ea5e9" />
        <circle cx="236" cy="78" r="3" fill="#0ea5e9" />
        <circle cx="224" cy="94" r="3" fill="#0ea5e9" />
        <circle cx="248" cy="94" r="3" fill="#0ea5e9" />
        <text x="196" y="126" fill="rgba(120,90,70,0.75)" fontSize="9" fontFamily="monospace">canonical 112×112</text>
      </g>
    </svg>
  );
}

function FarAnim() {
  const cells = Array.from({ length: 40 }, (_, i) => i);
  return (
    <div className="w-full max-w-[300px]">
      <p className="text-[11px] text-stone-600">1,000 impostor attempts · 2 false accepts (red)</p>
      <div className="mt-2 grid grid-cols-20 gap-0.5" style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}>
        {cells.map((i) => (
          <motion.span
            key={i}
            animate={i < 2 ? { opacity: [0.3, 1, 0.3] } : undefined}
            transition={i < 2 ? { duration: 1.8, repeat: Infinity, delay: i * 0.3 } : undefined}
            className={`h-3 rounded-[2px] ${i < 2 ? "bg-rose-400" : "bg-sky-400/33"}`}
          />
        ))}
      </div>
      <div className="mono mt-3 flex items-center justify-between text-xs">
        <span className="text-stone-600">FAR = 2 / 1000</span>
        <span className="text-rose-700">= 0.002 (0.2%)</span>
      </div>
    </div>
  );
}

function FrrAnim() {
  const cells = Array.from({ length: 40 }, (_, i) => i);
  return (
    <div className="w-full max-w-[300px]">
      <p className="text-[11px] text-stone-600">1,000 genuine attempts · 5 false rejects (amber)</p>
      <div className="mt-2 grid gap-0.5" style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}>
        {cells.map((i) => (
          <motion.span
            key={i}
            animate={i < 5 ? { opacity: [0.35, 1, 0.35] } : undefined}
            transition={i < 5 ? { duration: 1.8, repeat: Infinity, delay: i * 0.15 } : undefined}
            className={`h-3 rounded-[2px] ${i < 5 ? "bg-rose-400" : "bg-sky-400/33"}`}
          />
        ))}
      </div>
      <div className="mono mt-3 flex items-center justify-between text-xs">
        <span className="text-stone-600">FRR = 5 / 1000</span>
        <span className="text-rose-700">= 0.005 (0.5%)</span>
      </div>
    </div>
  );
}

function CosineInteractive() {
  const [angle, setAngle] = useState(45);
  const radians = (angle * Math.PI) / 180;
  const bx = Math.cos(radians);
  const by = Math.sin(radians);
  const scale = 95;
  const originX = 105;
  const originY = 115;
  const endX = originX + bx * scale;
  const endY = originY - by * scale;
  const cosine = Math.cos(radians);
  return (
    <div className="w-full max-w-[330px]">
      <svg viewBox="0 0 220 150" className="h-auto w-full" role="img" aria-label="Two unit vectors with adjustable angle showing cosine similarity">
        <line x1="20" y1={originY} x2="205" y2={originY} stroke="rgba(120,90,70,0.28)" />
        <line x1={originX} y1="135" x2={originX} y2="20" stroke="rgba(120,90,70,0.28)" />
        <path d={`M ${originX + 24} ${originY} A 24 24 0 0 0 ${originX + 24 * Math.cos(radians)} ${originY - 24 * Math.sin(radians)}`} fill="none" stroke="rgba(219,39,119,0.8)" strokeWidth="1.5" />
        <line x1={originX} y1={originY} x2={originX + scale} y2={originY} stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={originX} y1={originY} x2={endX} y2={endY} stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={originX + scale} cy={originY} r="3.5" fill="#0369a1" />
        <circle cx={endX} cy={endY} r="3.5" fill="#075985" />
        <text x={originX + scale + 4} y={originY + 12} fill="#0369a1" fontSize="9" fontFamily="monospace">A=(1,0)</text>
        <text x={Math.min(178, endX + 4)} y={Math.max(16, endY - 4)} fill="#075985" fontSize="9" fontFamily="monospace">B</text>
        <text x="72" y="142" fill="#db2777" fontSize="10" fontFamily="monospace">θ = {angle}°</text>
        <text x="130" y="142" fill="#0369a1" fontSize="10" fontFamily="monospace">cos θ = {cosine.toFixed(4)}</text>
      </svg>
      <label htmlFor="cosine-angle" className="mt-1 block text-[11px] text-stone-600">
        Drag to change the angle between the two vectors (educational example)
      </label>
      <input
        id="cosine-angle"
        type="range"
        min={0}
        max={180}
        step={1}
        value={angle}
        onChange={(event) => setAngle(Number(event.target.value))}
        className="mt-2 w-full accent-orange-500"
      />
      <div className="mono mt-2 flex justify-between text-[10px] text-stone-500">
        <span>θ=0° → cos=1</span>
        <span>θ=180° → cos=-1</span>
      </div>
    </div>
  );
}

function VectorCompareAnim() {
  return (
    <svg viewBox="0 0 230 150" className="h-auto w-full max-w-[260px]" role="img" aria-label="Vectors (1,2) and (4,6) with the distance between them">
      <line x1="25" y1="125" x2="210" y2="125" stroke="rgba(120,90,70,0.28)" />
      <line x1="25" y1="125" x2="25" y2="15" stroke="rgba(120,90,70,0.28)" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
        <line key={n} x1={25 + n * 24} y1="125" x2={25 + n * 24} y2="129" stroke="rgba(120,90,70,0.35)" />
      ))}
      <line x1="25" y1="125" x2="49" y2="101" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="25" y1="125" x2="121" y2="53" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" />
      <motion.line
        x1="49"
        y1="101"
        x2="121"
        y2="53"
        stroke="#e11d48"
        strokeWidth="2"
        strokeDasharray="5 4"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 1.8, repeat: Infinity }}
      />
      <circle cx="49" cy="101" r="3.5" fill="#0369a1" />
      <circle cx="121" cy="53" r="3.5" fill="#075985" />
      <text x="52" y="94" fill="#0369a1" fontSize="10" fontFamily="monospace">A=(1,2)</text>
      <text x="116" y="46" fill="#075985" fontSize="10" fontFamily="monospace">B=(4,6)</text>
      <text x="70" y="92" fill="#db2777" fontSize="10" fontFamily="monospace">d = 5</text>
    </svg>
  );
}

/* --------------------------------- charts -------------------------------- */

function ScoreDistributionChart() {
  const mounted = useMounted();
  const data = useMemo(
    () =>
      Array.from({ length: 43 }, (_, i) => {
        const x = -0.4 + i * 0.035;
        const impostor = Math.exp(-0.5 * ((x - 0.12) / 0.15) ** 2);
        const genuine = Math.exp(-0.5 * ((x - 0.62) / 0.12) ** 2);
        return { x: Number(x.toFixed(3)), impostor: Number((impostor * 100).toFixed(2)), genuine: Number((genuine * 100).toFixed(2)) };
      }),
    [],
  );
  if (!mounted) return <div className="h-[220px] w-full animate-pulse rounded-xl bg-orange-50/50" />;
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="rgba(120,90,70,0.12)" strokeDasharray="3 3" />
          <XAxis dataKey="x" type="number" domain={[-0.4, 0.9]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" tickCount={7} />
          <YAxis tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(v) => `score ${Number(v).toFixed(2)}`} formatter={(value, name) => [String(value), name === "genuine" ? "genuine (illustrative)" : "impostor (illustrative)"]} />
          <ReferenceLine x={0.363} stroke="#e11d48" strokeDasharray="4 4" label={{ value: "0.363", fill: "#db2777", fontSize: 10, position: "insideTopRight" }} />
          <Area type="monotone" dataKey="impostor" stroke="#db2777" fill="rgba(236,72,153,0.16)" strokeWidth={1.8} isAnimationActive />
          <Area type="monotone" dataKey="genuine" stroke="#f97316" fill="rgba(249,115,22,0.18)" strokeWidth={1.8} isAnimationActive />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function FarFrrChart() {
  const mounted = useMounted();
  const data = useMemo(
    () =>
      Array.from({ length: 31 }, (_, i) => {
        const t = -0.3 + i * 0.045;
        const far = 1 / (1 + Math.exp((t - 0.18) * 12));
        const frr = 1 / (1 + Math.exp(-(t - 0.62) * 12));
        return { t: Number(t.toFixed(3)), far: Number((far * 100).toFixed(2)), frr: Number((frr * 100).toFixed(2)) };
      }),
    [],
  );
  if (!mounted) return <div className="h-[220px] w-full animate-pulse rounded-xl bg-orange-50/50" />;
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="rgba(120,90,70,0.12)" strokeDasharray="3 3" />
          <XAxis dataKey="t" type="number" domain={[-0.3, 1.05]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" tickCount={7} />
          <YAxis domain={[0, 100]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(v) => `threshold ${Number(v).toFixed(2)}`} formatter={(value, name) => [`${value}%`, name === "far" ? "FAR (illustrative)" : "FRR (illustrative)"]} />
          <ReferenceLine x={0.363} stroke="#e11d48" strokeDasharray="4 4" label={{ value: "0.363", fill: "#db2777", fontSize: 10, position: "insideTopRight" }} />
          <Line type="monotone" dataKey="far" stroke="#db2777" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="frr" stroke="#0ea5e9" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function GradientChart() {
  const mounted = useMounted();
  const data = useMemo(() => {
    const points: { step: number; weight: number }[] = [];
    let w = 0;
    for (let step = 0; step <= 6; step += 1) {
      points.push({ step, weight: Number(w.toFixed(4)) });
      w = w - 0.2 * 2 * (w - 3);
    }
    return points;
  }, []);
  if (!mounted) return <div className="h-[220px] w-full animate-pulse rounded-xl bg-orange-50/50" />;
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 14, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="rgba(120,90,70,0.12)" strokeDasharray="3 3" />
          <XAxis dataKey="step" tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" label={{ value: "step t", position: "insideBottom", offset: -2, fill: "#7a6e66", fontSize: 10 }} />
          <YAxis domain={[0, 3.4]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => [String(value), "weight w"]} labelFormatter={(v) => `step ${v}`} />
          <ReferenceLine y={3} stroke="#e11d48" strokeDasharray="4 4" label={{ value: "minimum w = 3", fill: "#db2777", fontSize: 10, position: "insideTopLeft" }} />
          <Line type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={2.2} dot={{ r: 3, fill: "#f97316" }} isAnimationActive />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SigmoidChart() {
  const mounted = useMounted();
  const data = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => {
        const z = -6 + i * 0.5;
        return { z, p: Number((1 / (1 + Math.exp(-z))).toFixed(4)) };
      }),
    [],
  );
  if (!mounted) return <div className="h-[220px] w-full animate-pulse rounded-xl bg-orange-50/50" />;
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="rgba(120,90,70,0.12)" strokeDasharray="3 3" />
          <XAxis dataKey="z" type="number" domain={[-6, 6]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" tickCount={7} />
          <YAxis domain={[0, 1]} tick={{ fill: "#7a6e66", fontSize: 10 }} stroke="rgba(120,90,70,0.22)" />
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => [String(value), "illustrative probability"]} labelFormatter={(v) => `z = ${v}`} />
          <ReferenceLine y={0.5} stroke="#e11d48" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="p" stroke="#0ea5e9" strokeWidth={2.2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------------------------- page --------------------------------- */

const NAV = [
  { href: "#linear-algebra", label: "Linear Algebra" },
  { href: "#geometry", label: "Geometry" },
  { href: "#statistics", label: "Statistics" },
  { href: "#probability", label: "Probability" },
  { href: "#calculus", label: "Calculus" },
  { href: "#similarity", label: "Similarity Metrics" },
];

export default function LearnPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Mathematical Topics"
        title="The Mathematics Behind Face Recognition"
        icon={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
        description="Formulas, simple numerical examples and animated explanations for every mathematical area used in this project. All examples on this page use fixed illustrative numbers and are clearly labelled."
      />

      <div className="mb-8 flex items-start gap-3 rounded-2xl border border-sky-400/30 bg-sky-400/[0.07] p-4 text-sm leading-relaxed text-stone-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
        <p>
          <span className="font-medium text-orange-700">Educational examples ≠ your verification data.</span> Everything
          below illustrates the concepts with fixed example numbers. Your own actual calculations — using your submitted
          photograph and real model outputs — appear only on the{" "}
          <Link href="/verify" className="text-sky-700 underline-offset-4 hover:underline">Verify</Link> live
          calculation screen and your{" "}
          <Link href="/result" className="text-sky-700 underline-offset-4 hover:underline">Result</Link> page.
        </p>
      </div>

      <nav aria-label="Mathematical topics" className="scrollbar-thin mb-10 flex gap-2 overflow-x-auto pb-2">
        {NAV.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-full border border-sky-400/30 bg-[#ffffff]/70 px-3.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-sky-400/55 hover:text-orange-700"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="space-y-12">
        <TopicSection
          id="linear-algebra"
          icon={<Grid3x3 className="h-5 w-5" aria-hidden="true" />}
          title="Linear Algebra"
          description="Matrices and vectors are the language of images and embeddings. Dot products and magnitudes combine them into a single similarity score."
        >
          <TopicCard
            title="Matrices"
            formula="A = [a_{ij}] \in \mathbb{R}^{m \times n}, \qquad A = \begin{bmatrix} a_{11} & a_{12} \\ a_{21} & a_{22} \end{bmatrix}"
            example={
              <p>
                A tiny 3 × 3 grayscale patch can be written as{" "}
                <span className="mono text-orange-700">A = [[120, 85, 200], [42, 190, 77], [160, 230, 95]]</span> — nine
                pixel intensities, each between 0 and 255.
              </p>
            }
            application="An image is a pixel matrix; a 112 × 112 RGB aligned crop is a 112 × 112 × 3 tensor (37,632 numbers). Neural network weights are also matrices, which is why matrix multiplication is the core operation during feature extraction."
            animation={<MatrixAnim />}
            note="Animated highlight shows entries of an illustrative 3 × 3 pixel matrix."
          />
          <TopicCard
            title="Vectors"
            formula="\vec{v} = \begin{bmatrix} v_1 \\ v_2 \\ \vdots \\ v_n \end{bmatrix} \in \mathbb{R}^n"
            example={
              <p>
                A 2-dimensional vector <span className="mono text-orange-700">v = (3, 4)</span> has two components: a
                horizontal part of 3 and a vertical part of 4. A 128-dimensional embedding has 128 such components.
              </p>
            }
            application="SFace converts your aligned face into a 128-dimensional embedding vector. Each component is a learned numerical feature that contributes to how the face is positioned relative to other faces."
            animation={<VectorAnim />}
            note="The arrow is drawn from the origin to the point (3, 4)."
          />
          <TopicCard
            title="Dot Product"
            formula="A \cdot B = \sum_{i=1}^{n} a_i b_i = a_1b_1 + a_2b_2 + \cdots + a_nb_n"
            example={
              <p>
                For <span className="mono text-orange-700">A = (1, 2, 3)</span> and{" "}
                <span className="mono text-orange-700">B = (4, 5, 6)</span>:{" "}
                <span className="mono text-orange-700">A · B = 1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32</span>.
              </p>
            }
            application="During verification the backend multiplies corresponding components of your registered template A and your new embedding B across all 128 dimensions and sums them. This dot product is the numerator of cosine similarity."
            animation={<DotProductAnim />}
            note="Framer Motion highlights each multiplication term, then the final sum."
          />
          <TopicCard
            title="Vector Magnitude"
            formula="\|v\| = \sqrt{\sum_{i=1}^{n} v_i^2} = \sqrt{v_1^2 + v_2^2 + \cdots + v_n^2}"
            example={
              <p>
                For <span className="mono text-orange-700">v = (3, 4)</span>:{" "}
                <span className="mono text-orange-700">‖v‖ = √(3² + 4²) = √(9 + 16) = √25 = 5</span>.
              </p>
            }
            application="Cosine similarity divides by the product of both vector magnitudes (‖A‖ × ‖B‖), so longer vectors are normalised and only direction matters. The backend guards against zero magnitudes before dividing."
            animation={<MagnitudeAnim />}
            note="A right triangle connects the components 3 and 4 to the hypotenuse 5."
          />
        </TopicSection>

        <TopicSection
          id="geometry"
          icon={<Compass className="h-5 w-5" aria-hidden="true" />}
          title="Geometry"
          description="Face recognition begins in a 2D pixel coordinate system. Landmark positions and distance formulas let us find and align the face."
        >
          <TopicCard
            title="Facial Coordinates"
            formula="P = (x, y), \qquad d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}"
            example={
              <p>
                Left eye at <span className="mono text-orange-700">(100, 80)</span> and right eye at{" "}
                <span className="mono text-orange-700">(160, 80)</span>:{" "}
                <span className="mono text-orange-700">d = √((160−100)² + (80−80)²) = √3600 = 60 px</span>.
              </p>
            }
            application="YuNet reports a bounding box (x, y, width, height) and landmark points in pixel coordinates. The live screen computes the actual inter-ocular distance from your detected eye landmarks using this distance formula."
            animation={<CoordinatesAnim />}
            note="Animated pulses mark the two example eye coordinates; the dashed segment is their Euclidean distance."
          />
          <TopicCard
            title="Landmark Positions"
            formula="\{(x_k, y_k)\}_{k=1}^{5} = \{\text{right eye, left eye, nose, right mouth, left mouth}\}"
            example={
              <p>
                Example landmark set:{" "}
                <span className="mono text-orange-700">L1=(70,62), L2=(150,62), L3=(110,88), L4=(84,112), L5=(136,112)</span>.
                These five labelled points describe the pose and scale of a face.
              </p>
            }
            application="YuNet returns exactly these five landmarks. They act as anchor points for alignment and are displayed on the left side of the live calculation screen for your own photograph."
            animation={<LandmarksAnim />}
            note="Each landmark pulses in sequence on an illustrative face outline."
          />
          <TopicCard
            title="Face Alignment"
            formula="\begin{bmatrix} x' \\ y' \end{bmatrix} = \begin{bmatrix} a & b \\ d & e \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} + \begin{bmatrix} c \\ f \end{bmatrix}"
            example={
              <p>
                A simple scale-and-shift transform{" "}
                <span className="mono text-orange-700">(x′, y′) = (0.5x + 10, 0.5y + 20)</span> maps{" "}
                <span className="mono text-orange-700">(100, 160)</span> to{" "}
                <span className="mono text-orange-700">(60, 100)</span>.
              </p>
            }
            application="OpenCV's SFace alignment uses the five landmarks to estimate an affine transform that warps every detected face to a canonical 112 × 112 crop. This makes comparisons consistent regardless of head tilt or scale."
            animation={<AlignmentAnim />}
            note="A tilted example landmark layout is mapped to an upright canonical crop."
          />
        </TopicSection>

        <TopicSection
          id="statistics"
          icon={<ChartColumn className="h-5 w-5" aria-hidden="true" />}
          title="Statistics"
          description="Statistics explains how well a similarity score separates genuine matches from impostors, and how thresholds control false accepts and false rejects."
        >
          <TopicCard
            title="Similarity Score Analysis"
            formula="\mu = \frac{1}{n}\sum_{i=1}^{n} s_i, \qquad \sigma = \sqrt{\frac{1}{n}\sum_{i=1}^{n}(s_i - \mu)^2}"
            example={
              <p>
                Illustration: genuine comparisons might have mean score{" "}
                <span className="mono text-orange-700">μ = 0.62</span> while impostor comparisons have mean{" "}
                <span className="mono text-orange-700">μ = 0.12</span>. A threshold such as 0.363 separates much of the two
                distributions.
              </p>
            }
            application="Engineers analyse genuine and impostor score distributions to choose a model-appropriate threshold. The demo uses the documented SFace cosine threshold 0.363 rather than an invented value."
            animation={<ScoreDistributionChart />}
            note="Illustrative Gaussian curves drawn for teaching only — not measured scores from your face or from this model."
          />
          <TopicCard
            title="False Acceptance Rate (FAR)"
            formula="\text{FAR} = \frac{\text{False Positives}}{\text{False Positives} + \text{True Negatives}} = \frac{FP}{FP + TN}"
            example={
              <p>
                If an impostor test set has 1,000 attempts and 2 are incorrectly accepted:{" "}
                <span className="mono text-orange-700">FAR = 2 / 1000 = 0.002 = 0.2%</span>.
              </p>
            }
            application="FAR measures how often a different person is wrongly accepted. In security-sensitive use, a higher threshold lowers FAR at the cost of rejecting more genuine users."
            animation={<FarAnim />}
            note="Each small block represents 25 of the 1,000 illustrative attempts; red blocks are false accepts."
          />
          <TopicCard
            title="False Rejection Rate (FRR)"
            formula="\text{FRR} = \frac{\text{False Negatives}}{\text{False Negatives} + \text{True Positives}} = \frac{FN}{FN + TP}"
            example={
              <p>
                If there are 1,000 genuine attempts and 5 are incorrectly rejected:{" "}
                <span className="mono text-orange-700">FRR = 5 / 1000 = 0.005 = 0.5%</span>.
              </p>
            }
            application="FRR measures how often a registered user fails verification. Raising the threshold reduces false accepts but increases false rejects, so FAR and FRR are traded off together."
            animation={<FrrAnim />}
            note="Amber blocks highlight illustrative false rejects among 1,000 genuine attempts."
          />
          <TopicCard
            title="Model Evaluation"
            formula="\text{Accuracy} = \frac{TP + TN}{TP + TN + FP + FN}, \qquad \text{balanced view: FAR and FRR}"
            example={
              <p>
                Example confusion counts: <span className="mono text-orange-700">TP = 95, TN = 998, FP = 2, FN = 5</span>.
                Then accuracy = <span className="mono text-orange-700">(95 + 998) / 1100 ≈ 0.9936 = 99.36%</span>.
                Because impostor attempts dominate, accuracy alone can hide errors — always inspect FAR and FRR too.
              </p>
            }
            application="Model evaluation compares detectors, recognisers and thresholds on benchmark datasets. The SFace documentation reports LFW accuracy for its recommended threshold, which is why this project uses 0.363."
            animation={<FarFrrChart />}
            note="Illustrative trade-off curves: as the threshold rises, FAR falls and FRR rises. The dashed line is the configured 0.363 threshold."
          />
        </TopicSection>

        <TopicSection
          id="probability"
          icon={<Dices className="h-5 w-5" aria-hidden="true" />}
          title="Probability"
          description="Probability quantifies uncertainty on a 0-to-1 scale. Similarity is a geometric quantity on a −1-to-1 scale; the two must not be confused."
        >
          <TopicCard
            title="Probability vs Similarity"
            formula="0 \le P(E) \le 1, \qquad P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad -1 \le \cos\theta \le 1"
            example={
              <p>
                A fair coin has <span className="mono text-orange-700">P(heads) = 0.5</span> — a probability. Two identical
                vectors have <span className="mono text-orange-700">cos θ = 1</span> — a similarity, not a 100% probability
                of identity. Two orthogonal vectors have <span className="mono text-orange-700">cos θ = 0</span>.
              </p>
            }
            application="The verification screen reports cosine similarity and never displays it as a probability or confidence percentage. A score of 0.88 is a geometric similarity, not an 88% chance that the person is who they claim."
            animation={
              <div className="w-full max-w-[300px] space-y-4">
                <div>
                  <div className="flex justify-between text-[11px] text-stone-600"><span>Probability scale</span><span className="mono">0 → 1</span></div>
                  <div className="mt-1 h-2 rounded-full bg-gradient-to-r from-stone-300 via-orange-500 to-sky-300" />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-stone-600"><span>Cosine similarity scale</span><span className="mono">−1 → +1</span></div>
                  <div className="relative mt-1 h-2 rounded-full bg-gradient-to-r from-rose-500 via-stone-400 to-sky-300">
                    <motion.span
                      className="absolute -top-1 h-4 w-1 rounded bg-white"
                      animate={{ left: ["0%", "50%", "80%", "50%", "0%"] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-stone-500">The moving marker shows that similarity can be negative, zero or positive — unlike probability.</p>
              </div>
            }
            note="Educational animation contrasting the two scales."
          />
          <TopicCard
            title="Probability in Decision-Making"
            formula="P(y = 1 \mid x) = \sigma(w^\top x + b) = \frac{1}{1 + e^{-(w^\top x + b)}}"
            example={
              <p>
                A calibrated classifier could convert a score into an illustrative probability such as{" "}
                <span className="mono text-orange-700">P(match | score) = 0.92</span> after training on labelled genuine and
                impostor pairs. This example is illustrative only.
              </p>
            }
            application="Probability helps analyse FAR/FRR, calibrate confidence scores and design decision rules. This educational demo does not calibrate or expose probabilities — it applies the documented cosine threshold directly and reports geometry."
            animation={<SigmoidChart />}
            note="Illustrative logistic sigmoid mapping an abstract decision score z to a probability in [0, 1]. Not used to display confidence in this app."
          />
        </TopicSection>

        <TopicSection
          id="calculus"
          icon={<TrendingDown className="h-5 w-5" aria-hidden="true" />}
          title="Calculus"
          description="Derivatives, gradients and optimisation train the neural network weights. They are not used during a normal verification forward pass."
        >
          <TopicCard
            title="Derivatives & Gradients"
            formula="f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}, \qquad \nabla L = \left[\frac{\partial L}{\partial w_1}, \ldots, \frac{\partial L}{\partial w_k}\right]"
            example={
              <p>
                For <span className="mono text-orange-700">f(x) = x²</span>, the derivative is{" "}
                <span className="mono text-orange-700">f′(x) = 2x</span>, so at{" "}
                <span className="mono text-orange-700">x = 3</span> the slope is{" "}
                <span className="mono text-orange-700">f′(3) = 6</span>. A gradient collects these partial derivatives for
                every weight in the network.
              </p>
            }
            application="During training, gradients tell the model how to adjust millions of weights to reduce a loss function. Once SFace is trained and shipped, verification only performs a forward pass — no derivatives or weight updates are needed."
            animation={
              <svg viewBox="0 0 260 150" className="h-auto w-full max-w-[280px]" role="img" aria-label="Parabola with tangent line at x equals 3">
                <line x1="20" y1="130" x2="245" y2="130" stroke="rgba(120,90,70,0.28)" />
                <line x1="30" y1="15" x2="30" y2="135" stroke="rgba(120,90,70,0.28)" />
                <path d="M45 120 Q120 10 215 110" fill="none" stroke="#f97316" strokeWidth="2" />
                <motion.line
                  x1="120"
                  y1="112"
                  x2="200"
                  y2="22"
                  stroke="#e11d48"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <circle cx="160" cy="67" r="4.5" fill="#db2777" />
                <text x="166" y="62" fill="#db2777" fontSize="9" fontFamily="monospace">x = 3, slope = 6</text>
                <text x="190" y="144" fill="rgba(120,90,70,0.72)" fontSize="9" fontFamily="monospace">x</text>
                <text x="14" y="22" fill="rgba(120,90,70,0.72)" fontSize="9" fontFamily="monospace">f(x)</text>
              </svg>
            }
            note="Illustrative parabola f(x) = x² with a tangent line at an example point."
          />
          <TopicCard
            title="Optimization & Gradient Descent"
            formula="w_{t+1} = w_t - \eta \, \nabla L(w_t)"
            example={
              <p>
                Minimise <span className="mono text-orange-700">L(w) = (w − 3)²</span> with learning rate{" "}
                <span className="mono text-orange-700">η = 0.2</span>, starting at w₀ = 0. Updates:{" "}
                <span className="mono text-orange-700">0 → 1.2 → 1.92 → 2.352 → 2.6112 → 2.7667 → … → 3</span>.
              </p>
            }
            application="Gradient descent and its variants optimise network weights during training so that embeddings of the same person become close in direction. At verification time the weights are fixed; the app computes dot product and cosine similarity with NumPy instead."
            animation={<GradientChart />}
            note="Illustrative gradient-descent steps on L(w) = (w − 3)²; the chart is computed from the update rule, not from any face data."
          />
        </TopicSection>

        <TopicSection
          id="similarity"
          icon={<Sigma className="h-5 w-5" aria-hidden="true" />}
          title="Similarity Metrics"
          description="Comparing two embeddings can be done in several ways. SFace uses cosine similarity; understanding its geometry makes the threshold meaningful."
        >
          <TopicCard
            title="Cosine Similarity"
            formula="\cos\theta = \frac{A \cdot B}{\|A\|\,\|B\|} = \frac{\sum_{i=1}^{n} A_i B_i}{\sqrt{\sum A_i^2}\,\sqrt{\sum B_i^2}}"
            example={
              <p>
                For <span className="mono text-orange-700">A = (1, 0)</span> and{" "}
                <span className="mono text-orange-700">B = (1, 1)</span>:{" "}
                <span className="mono text-orange-700">cos θ = 1 / (1 × √2) = 1/√2 ≈ 0.7071</span>, corresponding to an
                angle of 45°.
              </p>
            }
            application="SFace compares your registered template A and new embedding B with cosine similarity over all 128 dimensions. The configured threshold 0.363 corresponds to an angle of about 68.7° between vectors. Try the interactive example to see the geometry."
            animation={<CosineInteractive />}
            note="Interactive educational example: the angle slider computes cos θ mathematically; it is not connected to your face template."
          />
          <TopicCard
            title="Vector Comparison"
            formula="d(A, B) = \|A - B\| = \sqrt{\sum_{i=1}^{n}(A_i - B_i)^2}"
            example={
              <p>
                For <span className="mono text-orange-700">A = (1, 2)</span> and{" "}
                <span className="mono text-orange-700">B = (4, 6)</span>:{" "}
                <span className="mono text-orange-700">A − B = (−3, −4)</span>, so{" "}
                <span className="mono text-orange-700">d = √((−3)² + (−4)²) = √25 = 5</span>.
              </p>
            }
            application="Euclidean distance measures how far apart two embeddings are geometrically; smaller means more similar. Dot product and cosine similarity measure alignment; SFace's documented threshold is defined for cosine similarity, so this project uses that metric."
            animation={<VectorCompareAnim />}
            note="The dashed amber segment is the vector difference A − B with length 5."
          />
        </TopicSection>
      </div>

      <div className="panel mt-12 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-stone-950">See the real mathematics on your own face</h2>
          <p className="mt-1 text-sm text-stone-600">
            Register once, then verify with a new selfie and step through the actual backend calculation trace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/register" className="btn-primary">
            Register My Face
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/verify" className="btn-secondary">
            Verify My Face
          </Link>
        </div>
      </div>
    </div>
  );
}
