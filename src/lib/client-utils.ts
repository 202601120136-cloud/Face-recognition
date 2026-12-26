import type { VerifyTrace } from "@/lib/types";

export const STORAGE_KEYS = {
  pending: "facemath_pending_verification",
  last: "facemath_last_verification",
} as const;

export const MAX_PREVIEW_DIMENSION = 1024;

export function generateUserIdCandidate(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  const segment = (start: number) =>
    Array.from(bytes.slice(start, start + 4))
      .map((b) => alphabet[b % alphabet.length])
      .join("");
  return `FM-${segment(0)}-${segment(4)}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image could not be decoded."));
    img.src = src;
  });
}

function drawCompressed(img: HTMLImageElement, maxDimension = MAX_PREVIEW_DIMENSION): string {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) throw new Error("Image has no dimensions.");
  const scale = Math.min(1, maxDimension / Math.max(natW, natH));
  const width = Math.max(1, Math.round(natW * scale));
  const height = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  if (!dataUrl.startsWith("data:image/jpeg")) throw new Error("Image encoding failed.");
  return dataUrl;
}

export async function compressFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Unsupported file type. Please choose a JPEG, PNG or WebP photograph.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("This file is larger than 25 MB. Please choose a smaller photograph.");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    return drawCompressed(img);
  } catch {
    throw new Error("We could not read this image. Please choose a valid JPEG, PNG or WebP photograph.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressDataUrl(dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith("data:image/")) throw new Error("Invalid image data.");
  try {
    const img = await loadImage(dataUrl);
    return drawCompressed(img);
  } catch {
    throw new Error("We could not read the captured image. Please try again.");
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, payload] = dataUrl.split(",", 2);
  if (!header || !payload) throw new Error("Invalid image data.");
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function sessionGet<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function sessionSet(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function sessionRemove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore storage failures
  }
}

export function formatFixed(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return "undefined";
  const fixed = value.toFixed(digits);
  return fixed === `-${(0).toFixed(digits)}` ? (0).toFixed(digits) : fixed;
}

export function formatSigned(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "undefined";
  const formatted = value.toFixed(digits);
  const normalized = formatted === `-${(0).toFixed(digits)}` ? (0).toFixed(digits) : formatted;
  return value > 0 ? `+${normalized}` : normalized;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function downloadVerificationReport(trace: VerifyTrace): void {
  const matched = trace.decision.matched;
  const nameRow = matched
    ? `<tr><th>Registered name</th><td>${escapeHtml(trace.registered.name ?? "")}</td></tr>`
    : `<tr><th>Registered name</th><td>Not revealed (identity not verified)</td></tr>`;
  const displayBox = trace.detection.box;
  const rows = trace.dotProduct.terms
    .slice(0, 16)
    .map(
      (term, index) =>
        `<tr><td>${index + 1}</td><td>${escapeHtml(formatFixed(term, 8))}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Verification Report ${escapeHtml(trace.session.verificationId)}</title>
<style>
  body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
  main { max-width: 860px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 32px; }
  h1 { margin: 0 0 4px; font-size: 26px; letter-spacing: 0.04em; }
  .sub { color: #475569; margin: 0 0 24px; }
  .status { display: inline-block; padding: 8px 14px; border-radius: 999px; font-weight: 700; letter-spacing: 0.04em; margin: 8px 0 20px; }
  .ok { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
  .fail { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0 24px; font-size: 14px; }
  th, td { text-align: left; padding: 9px 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { width: 38%; color: #475569; font-weight: 600; }
  h2 { font-size: 17px; margin: 24px 0 8px; }
  .note { background: #f1f5f9; border-left: 4px solid #0ea5e9; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #334155; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
</style>
</head>
<body>
<main>
  <h1>FACE MATH AI</h1>
  <p class="sub">Verification Report &mdash; Mathematics Behind AI-Based Face Recognition</p>
  <div class="status ${matched ? "ok" : "fail"}">${escapeHtml(trace.decision.status)}</div>
  <h2>Verification summary</h2>
  <table>
    <tr><th>Verification ID</th><td class="mono">${escapeHtml(trace.session.verificationId)}</td></tr>
    <tr><th>User ID</th><td class="mono">${escapeHtml(trace.registered.userId)}</td></tr>
    ${nameRow}
    <tr><th>Verification status</th><td>${escapeHtml(trace.decision.status)}</td></tr>
    <tr><th>Cosine similarity</th><td class="mono">${escapeHtml(formatFixed(trace.similarity.value, 6))}</td></tr>
    <tr><th>Configured threshold</th><td class="mono">${escapeHtml(formatFixed(trace.threshold.value, 3))}</td></tr>
    <tr><th>Matching condition</th><td class="mono">similarity ${escapeHtml(trace.threshold.operator)} ${escapeHtml(formatFixed(trace.threshold.value, 3))} &rarr; ${escapeHtml(trace.decision.status)}</td></tr>
    <tr><th>Verified at (UTC)</th><td class="mono">${escapeHtml(trace.session.timestamp)}</td></tr>
    <tr><th>Local verification time</th><td>${escapeHtml(formatDateTime(trace.session.timestamp))}</td></tr>
  </table>
  <h2>Actual calculation trace</h2>
  <table>
    <tr><th>Detector</th><td>${escapeHtml(trace.detection.detector)} (score ${escapeHtml(formatFixed(trace.detection.score, 4))})</td></tr>
    <tr><th>Detected face box</th><td class="mono">x=${escapeHtml(displayBox.x)}, y=${escapeHtml(displayBox.y)}, w=${escapeHtml(displayBox.width)}, h=${escapeHtml(displayBox.height)} px</td></tr>
    <tr><th>Recognizer model</th><td>${escapeHtml(trace.model.recognizer)}</td></tr>
    <tr><th>Embedding dimensions</th><td>${escapeHtml(trace.embedding.dimension)}</td></tr>
    <tr><th>Dot product A &middot; B (all ${escapeHtml(trace.dotProduct.termCount)} dimensions)</th><td class="mono">${escapeHtml(formatFixed(trace.dotProduct.total, 8))}</td></tr>
    <tr><th>Sum of squares of A</th><td class="mono">${escapeHtml(formatFixed(trace.magnitudes.sumSquaresA, 8))}</td></tr>
    <tr><th>Sum of squares of B</th><td class="mono">${escapeHtml(formatFixed(trace.magnitudes.sumSquaresB, 8))}</td></tr>
    <tr><th>Magnitude ||A||</th><td class="mono">${escapeHtml(formatFixed(trace.magnitudes.normA, 8))}</td></tr>
    <tr><th>Magnitude ||B||</th><td class="mono">${escapeHtml(formatFixed(trace.magnitudes.normB, 8))}</td></tr>
    <tr><th>Denominator ||A|| &times; ||B||</th><td class="mono">${escapeHtml(formatFixed(trace.similarity.denominator, 8))}</td></tr>
    <tr><th>Cosine similarity</th><td class="mono">${escapeHtml(formatFixed(trace.similarity.value, 8))}</td></tr>
    <tr><th>Threshold source</th><td>${escapeHtml(trace.threshold.source)}</td></tr>
    <tr><th>Processing time</th><td class="mono">${escapeHtml(formatFixed(trace.session.processingMs, 2))} ms</td></tr>
  </table>
  <h2>First 16 dot-product terms (of ${escapeHtml(trace.dotProduct.termCount)})</h2>
  <table>
    <thead><tr><th>Index i</th><th>A<sub>i</sub> &times; B<sub>i</sub></th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="note">
    Cosine similarity is a similarity measure in [-1, 1], not a probability or a guaranteed identity-confidence percentage.
    The full 128-dimensional embeddings were used for the dot product, magnitudes and cosine similarity. Registered face
    templates stay on the server and are not included in this report. Original photographs are never exposed publicly.
  </div>
  <footer>
    Educational demonstration only. Not a production-grade identity security system. Generated by FACE MATH AI from actual backend verification data.
  </footer>
</main>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `facemath-report-${trace.session.verificationId}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
