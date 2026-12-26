"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
  Video,
  X,
} from "lucide-react";
import { compressDataUrl, compressFileToDataUrl } from "@/lib/client-utils";

type PhotoInputProps = {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
  idPrefix?: string;
};

function cameraErrorMessage(error: unknown): string {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return "Camera access is unavailable in this browser or preview. Open the app in a new tab over HTTPS or localhost, or upload a photograph instead.";
  }
  const name =
    typeof error === "object" && error !== null && "name" in error ? String((error as { name: unknown }).name) : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "Camera permission was denied. Allow camera access in your browser settings, or upload a photograph instead.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device. Upload a photograph instead.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera is busy or could not be started. Close other apps using the camera and retry, or upload a photograph.";
  }
  if (name === "OverconstrainedError") {
    return "The requested camera settings are not supported. Upload a photograph instead.";
  }
  return "Camera access failed. Your browser or preview may block camera access — open the app in a new tab over HTTPS or localhost, or upload a photograph instead.";
}

export function PhotoInput({ value, onChange, disabled = false, idPrefix = "photo" }: PhotoInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [captured, setCaptured] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Start / stop the live stream. Stopping happens whenever the camera is
  // closed, a photo has been captured, or the component unmounts (page leave).
  useEffect(() => {
    if (!cameraOpen || captured) {
      stopStream();
      setCameraReady(false);
      return;
    }
    let cancelled = false;
    setCameraReady(false);
    setCameraError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(cameraErrorMessage(null));
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.onloadedmetadata = () => {
            if (!cancelled) {
              video.play().then(() => setCameraReady(true)).catch(() => setCameraReady(true));
            }
          };
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setCameraError(cameraErrorMessage(error));
          setCameraReady(false);
        }
      });

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [cameraOpen, captured, cameraAttempt, stopStream]);

  // Guarantee tracks are released if the tab is closed or hidden away.
  useEffect(() => {
    const release = () => stopStream();
    window.addEventListener("pagehide", release);
    window.addEventListener("beforeunload", release);
    return () => {
      window.removeEventListener("pagehide", release);
      window.removeEventListener("beforeunload", release);
      stopStream();
    };
  }, [stopStream]);

  const openCamera = () => {
    setFileError(null);
    setCameraError(null);
    setCaptured(null);
    setCameraOpen(true);
  };

  const closeCamera = () => {
    stopStream();
    setCaptured(null);
    setCameraReady(false);
    setCameraError(null);
    setCameraOpen(false);
  };

  const retake = () => {
    setCaptured(null);
    setCameraError(null);
    setCameraAttempt((n) => n + 1);
  };

  const useCapturedPhoto = () => {
    if (!captured) return;
    onChange(captured);
    setCaptured(null);
    setCameraOpen(false);
    stopStream();
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    setBusy(true);
    try {
      const dataUrl = await compressFileToDataUrl(file);
      onChange(dataUrl);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "The photograph could not be read.");
    } finally {
      setBusy(false);
    }
  };

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("The camera is not ready yet. Wait a moment and try again.");
      return;
    }
    setBusy(true);
    setCameraError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable.");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const raw = canvas.toDataURL("image/jpeg", 0.92);
      const compressed = await compressDataUrl(raw);
      setCaptured(compressed);
      // Capture completed — stop the camera immediately.
      stopStream();
      setCameraReady(false);
    } catch {
      setCameraError("The photograph could not be captured. Please try again or upload a file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        id={`${idPrefix}-file`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          void handleFile(file);
          event.target.value = "";
        }}
        disabled={disabled || busy}
      />

      {value ? (
        <div className="panel-soft relative overflow-hidden p-3">
          <div className="relative overflow-hidden rounded-xl border border-stone-200/80 bg-stone-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Selected photograph preview" className="mx-auto max-h-[360px] w-full object-contain" />
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setFileError(null);
              }}
              disabled={disabled || busy}
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-black/55 text-white backdrop-blur transition hover:border-rose-300/50 hover:text-rose-200 disabled:opacity-50"
              aria-label="Remove photograph"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs text-sky-700/90">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              Photograph ready — compressed in your browser for upload
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || busy}
                className="btn-ghost border border-stone-200/80"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  openCamera();
                }}
                disabled={disabled || busy}
                className="btn-ghost border border-stone-200/80"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                Retake with Camera
              </button>
            </div>
          </div>
        </div>
      ) : cameraOpen && captured ? (
        <div className="panel-soft p-3">
          <div className="relative overflow-hidden rounded-xl border border-sky-400/35 bg-stone-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={captured} alt="Captured photograph preview" className="mx-auto max-h-[380px] w-full object-contain" />
            <span className="absolute left-2 top-2 rounded-full border border-white/25 bg-black/60 px-2.5 py-1 text-[10px] tracking-wider text-white backdrop-blur">
              CAPTURED PHOTOGRAPH
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-600">Review the captured photo, then use it for face processing.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={closeCamera} className="btn-ghost border border-stone-200/80" disabled={busy}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Close Camera
              </button>
              <button type="button" onClick={retake} className="btn-secondary px-3 py-2 text-xs" disabled={busy}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retake Photo
              </button>
              <button type="button" onClick={useCapturedPhoto} className="btn-primary px-3 py-2 text-xs" disabled={busy}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Use This Photo
              </button>
            </div>
          </div>
        </div>
      ) : cameraOpen ? (
        <div className="panel-soft p-3">
          <div className="relative overflow-hidden rounded-xl border border-sky-400/35 bg-black">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="aspect-video w-full scale-x-[-1] object-cover"
              aria-label="Live camera preview"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[78%] w-[46%] rounded-[50%] border border-orange-300/80 shadow-[0_0_0_9999px_rgba(36,31,28,0.34)]" />
              <div className="animate-scan absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/80 to-transparent" />
            </div>
            {!cameraReady && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/75 text-sm text-orange-700">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Starting camera…
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4 text-center text-sm text-rose-100">
                Camera unavailable
              </div>
            )}
          </div>

          {cameraError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/13 p-3 text-xs leading-relaxed text-rose-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p>{cameraError}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCameraAttempt((n) => n + 1)}
                    className="rounded-md border border-rose-400/45 px-2.5 py-1 text-rose-800 transition hover:bg-rose-400/18"
                  >
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeCamera();
                      fileInputRef.current?.click();
                    }}
                    className="rounded-md border border-sky-400/40 px-2.5 py-1 text-orange-700 transition hover:bg-sky-400/13"
                  >
                    Upload Instead
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-600">Centre your face in the oval. Only one face should be visible.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={closeCamera} className="btn-secondary px-3 py-2 text-xs" disabled={busy}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Close Camera
              </button>
              <button
                type="button"
                onClick={handleCapture}
                className="btn-primary px-3 py-2 text-xs"
                disabled={busy || !cameraReady || Boolean(cameraError)}
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Capture Photo
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-sky-400/40 bg-orange-50/50 p-5 backdrop-blur">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/40 bg-orange-500/13 text-orange-700">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <ImageIcon className="h-5 w-5" aria-hidden="true" />}
            </span>
            <p className="mt-3 text-sm font-medium text-stone-800">
              {busy ? "Preparing photograph…" : "Open your camera or upload a photograph"}
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-stone-500">
              Exactly one front-facing face, well lit. JPEG, PNG or WebP. The original photo is processed in memory and
              never shown publicly.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={openCamera} disabled={disabled || busy} className="btn-primary">
                <Video className="h-4 w-4" aria-hidden="true" />
                Open Camera
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || busy}
                className="btn-secondary"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Photograph
              </button>
            </div>
          </div>
        </div>
      )}

      {fileError && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-rose-600">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {fileError}
        </p>
      )}
    </div>
  );
}
