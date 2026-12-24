"use client";

import { motion } from "framer-motion";

const LANDMARKS = [
  { x: 152, y: 168, label: "L1" },
  { x: 248, y: 168, label: "L2" },
  { x: 200, y: 218, label: "L3" },
  { x: 165, y: 272, label: "L4" },
  { x: 235, y: 272, label: "L5" },
];

const MESH_LINES = [
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 3],
  [2, 4],
  [3, 4],
  [0, 3],
  [1, 4],
  [0, 4],
  [1, 3],
];

const CHIPS = [
  { text: "V ∈ ℝ¹²⁸", className: "left-0 top-8 sm:-left-6" },
  { text: "A · B = Σ aᵢbᵢ", className: "right-0 top-24 sm:-right-4" },
  { text: "cos θ = (A·B) / ‖A‖‖B‖", className: "bottom-10 left-1/2 -translate-x-1/2 sm:-bottom-2" },
];

export function DigitalFace() {
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="panel grid-lines relative aspect-square w-full overflow-hidden p-5"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(59,130,246,0.14),transparent_58%)]" />

        <svg viewBox="0 0 400 400" className="relative h-full w-full" role="img" aria-label="Animated digital face landmark mesh illustrating face recognition mathematics">
          <defs>
            <linearGradient id="faceStroke" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="55%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#60a5fa" />
            </linearGradient>
            <radialGradient id="coreGlow" cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="200" cy="200" r="168" fill="none" stroke="rgba(96,165,250,0.14)" strokeDasharray="4 8" />
          <circle cx="200" cy="200" r="128" fill="none" stroke="rgba(96,165,250,0.12)" />
          <circle cx="200" cy="200" r="150" fill="url(#coreGlow)" />

          <g stroke="rgba(147,197,253,0.16)" strokeWidth="1">
            <line x1="200" y1="20" x2="200" y2="380" strokeDasharray="2 7" />
            <line x1="20" y1="200" x2="380" y2="200" strokeDasharray="2 7" />
          </g>

          <motion.g
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
          >
            <path
              d="M200 84 C136 84 112 138 114 198 C116 252 136 300 166 318 C180 326 190 332 200 332 C210 332 220 326 234 318 C264 300 284 252 286 198 C288 138 264 84 200 84 Z"
              fill="rgba(8, 24, 44, 0.55)"
              stroke="url(#faceStroke)"
              strokeWidth="2"
            />
          </motion.g>

          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
            stroke="rgba(147,197,253,0.38)"
            strokeWidth="1"
          >
            <path d="M142 162 C158 150 174 150 186 160" fill="none" />
            <path d="M214 160 C226 150 242 150 258 162" fill="none" />
            <path d="M200 178 L200 232 C200 244 186 252 172 248" fill="none" strokeDasharray="3 4" />
            <path d="M168 276 C184 288 216 288 232 276" fill="none" />
          </motion.g>

          <g>
            {MESH_LINES.map(([a, b], index) => (
              <motion.line
                key={`${a}-${b}`}
                x1={LANDMARKS[a].x}
                y1={LANDMARKS[a].y}
                x2={LANDMARKS[b].x}
                y2={LANDMARKS[b].y}
                stroke="rgba(96,165,250,0.28)"
                strokeWidth="0.9"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: 0.8 + index * 0.06, duration: 0.5 }}
              />
            ))}
          </g>

          {LANDMARKS.map((point, index) => (
            <motion.g
              key={point.label}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9 + index * 0.12, duration: 0.4 }}
              style={{ transformOrigin: `${point.x}px ${point.y}px` }}
            >
              <circle cx={point.x} cy={point.y} r="10" fill="rgba(59,130,246,0.08)" />
              <motion.circle
                cx={point.x}
                cy={point.y}
                r="9"
                fill="none"
                stroke="rgba(59,130,246,0.45)"
                initial={{ r: 9, opacity: 0.55 }}
                animate={{ r: [7, 13], opacity: [0.55, 0] }}
                transition={{ duration: 2.8, repeat: Infinity, delay: index * 0.35, ease: "easeOut" }}
              />
              <circle cx={point.x} cy={point.y} r="3.4" fill="#60a5fa" />
            </motion.g>
          ))}

          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.6 }}
          >
            <rect x="108" y="180" width="184" height="212" rx="24" fill="none" stroke="rgba(147,197,253,0.5)" strokeWidth="1.5" strokeDasharray="14 7" />
            <text x="114" y="174" fill="#93c5fd" fontSize="11" fontFamily="monospace">FACE_BOX [x, y, w, h]</text>
            <text x="258" y="380" fill="#93c5fd" fontSize="10" fontFamily="monospace">score 0.91</text>
          </motion.g>

          <motion.rect
            x="108"
            y="180"
            width="184"
            height="2"
            fill="#60a5fa"
            opacity="0.7"
            animate={{ y: [180, 392, 180] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
          />

          <g fontFamily="monospace" fontSize="10" fill="rgba(142,166,199,0.8)">
            <text x="24" y="32">112 × 112 × 3</text>
            <text x="304" y="64">128-D</text>
            <text x="24" y="378">cos θ ≥ 0.363</text>
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0b0d11] to-transparent" />
      </motion.div>

      {CHIPS.map((chip, index) => (
        <motion.div
          key={chip.text}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: [0, -5, 0] }}
          transition={{
            opacity: { delay: 0.9 + index * 0.2, duration: 0.5 },
            y: { duration: 5 + index, repeat: Infinity, ease: "easeInOut", delay: index * 0.4 },
          }}
          className={`panel-soft mono pointer-events-none absolute hidden px-3 py-1.5 text-[11px] text-blue-100/90 shadow-lg sm:block ${chip.className}`}
        >
          {chip.text}
        </motion.div>
      ))}
    </div>
  );
}
