import { spawn } from "node:child_process";
import path from "node:path";

export type EngineError = {
  ok: false;
  code: string;
  message: string;
  status: number;
  recovery?: string;
  details?: unknown;
};

export type EngineSuccess = Record<string, unknown> & { ok: true };

export type EngineResponse = EngineSuccess | EngineError;

const ENGINE_TIMEOUT_MS = 90_000;

export async function callEngine(payload: Record<string, unknown>): Promise<EngineResponse> {
  const scriptPath = path.join(process.cwd(), "backend", "face_engine.py");
  const pythonBin = process.env.PYTHON_BIN || "python3";

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (result: EngineResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    let child;
    try {
      child = spawn(pythonBin, [scriptPath], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          OPENCV_LOG_LEVEL: "SILENT",
          PYTHONUNBUFFERED: "1",
        },
        stdio: ["pipe", "pipe", "pipe"],
      });
    } catch {
      resolve(serviceUnavailable());
      return;
    }

    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore
      }
      finish({
        ok: false,
        code: "PROCESSING_TIMEOUT",
        message: "Face processing took too long and was stopped.",
        status: 504,
        recovery: "Try a smaller, simpler photograph or retry in a moment.",
      });
    }, ENGINE_TIMEOUT_MS);

    child.on("error", () => {
      finish(serviceUnavailable());
    });

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
      if (stdout.length > 12 * 1024 * 1024) {
        try {
          child.kill("SIGKILL");
        } catch {
          // ignore
        }
        finish({
          ok: false,
          code: "RESPONSE_TOO_LARGE",
          message: "The recognition engine returned an unexpectedly large response.",
          status: 500,
          recovery: "Try another photograph.",
        });
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      // Keep only a bounded amount of diagnostic text; never log biometric data.
      if (stderr.length < 4096) stderr += chunk.toString("utf8");
    });

    child.on("close", () => {
      for (const line of stderr.split(/\r?\n/)) {
        if (line.startsWith("[google-sheet-sync]")) {
          console.error(line.slice(0, 300));
        }
      }
      if (settled) return;
      const text = stdout.trim();
      if (!text) {
        finish({
          ok: false,
          code: "ENGINE_UNAVAILABLE",
          message: "The recognition engine did not return a result.",
          status: 503,
          recovery: "Make sure the Python engine dependencies are installed, then try again.",
        });
        return;
      }
      try {
        const parsed = JSON.parse(text) as EngineResponse;
        if (typeof parsed !== "object" || parsed === null || typeof parsed.ok !== "boolean") {
          throw new Error("invalid shape");
        }
        finish(parsed);
      } catch {
        finish({
          ok: false,
          code: "ENGINE_PROTOCOL_ERROR",
          message: "The recognition engine returned an unreadable response.",
          status: 500,
          recovery: "Please retry. If the problem continues, restart the app.",
        });
      }
    });

    try {
      child.stdin.write(JSON.stringify(payload));
      child.stdin.end();
    } catch {
      finish(serviceUnavailable());
    }
  });
}

export function serviceUnavailable(): EngineError {
  return {
    ok: false,
    code: "ENGINE_UNAVAILABLE",
    message: "The face recognition service is currently unavailable.",
    status: 503,
    recovery: "Check the server and Python dependencies, then try again.",
  };
}

export function jsonResponse(data: EngineResponse): Response {
  const status = data.ok ? 200 : data.status || 500;
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export function errorResponse(
  code: string,
  message: string,
  status: number,
  recovery?: string,
): Response {
  return Response.json(
    { ok: false, code, message, status, ...(recovery ? { recovery } : {}) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function readImageField(
  formData: FormData,
  fieldName = "image",
): Promise<{ dataUrl: string } | { error: Response }> {
  const value = formData.get(fieldName);
  if (!(value instanceof File)) {
    return {
      error: errorResponse(
        "INVALID_IMAGE",
        "No photograph was received.",
        400,
        "Choose or capture a photograph and try again.",
      ),
    };
  }
  if (value.size === 0) {
    return {
      error: errorResponse(
        "INVALID_IMAGE",
        "The photograph file is empty.",
        400,
        "Choose a different image.",
      ),
    };
  }
  if (value.size > MAX_UPLOAD_BYTES) {
    return {
      error: errorResponse(
        "IMAGE_TOO_LARGE",
        "The photograph is larger than the 8 MB limit.",
        413,
        "Choose a smaller image or take a new photo.",
      ),
    };
  }
  const type = (value.type || "").toLowerCase();
  if (type && !ALLOWED_IMAGE_TYPES.has(type)) {
    return {
      error: errorResponse(
        "INVALID_IMAGE_FORMAT",
        "Unsupported image format. Please use JPEG, PNG or WebP.",
        400,
        "Convert the photograph to JPEG or PNG and try again.",
      ),
    };
  }
  const buffer = Buffer.from(await value.arrayBuffer());
  const safeType = type === "image/jpg" ? "image/jpeg" : type || "image/jpeg";
  return {
    dataUrl: `data:${safeType};base64,${buffer.toString("base64")}`,
  };
}

export function isEngineError(data: EngineResponse): data is EngineError {
  return data.ok === false;
}
