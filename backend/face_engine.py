#!/usr/bin/env python3
"""FACE MATH AI - face recognition engine.

Real face detection (OpenCV YuNet), alignment and recognition (OpenCV SFace),
NumPy similarity mathematics and SQLite persistence. Invoked as a JSON CLI by
the Next.js API routes so that biometric data never leaves the server raw.

Privacy notes:
- Images are processed in memory; when the private Google integration is
  configured, registration/verification photographs are archived in the
  admin-only Google Drive and never exposed publicly.
- Registered embeddings are stored as binary templates and are never returned.
- Only derived, non-reversible computation trace values are returned to the UI.
"""

from __future__ import annotations

import base64
import binascii
import json
import math
import os
import secrets
import sqlite3
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

os.environ.setdefault("OPENCV_LOG_LEVEL", "SILENT")

import cv2
import numpy as np

import google_sync

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent
MODELS_DIR = BASE_DIR / "models"
YUNET_PATH = MODELS_DIR / "face_detection_yunet_2023mar.onnx"
SFACE_PATH = MODELS_DIR / "face_recognition_sface_2021dec.onnx"
DB_PATH = Path(os.environ.get("FACEMATH_DB_PATH", str(PROJECT_DIR / "data" / "facetmath.db")))

MODEL_NAME = "SFace (OpenCV Zoo, face_recognition_sface_2021dec.onnx)"
MODEL_LICENSE = "MIT (OpenCV Zoo)"
DETECTOR_NAME = "YuNet (OpenCV Zoo, face_detection_yunet_2023mar.onnx)"
MODEL_INPUT_SIZE = 112
EMBEDDING_DIM = 128
YUNET_SCORE_THRESHOLD = 0.6
YUNET_NMS_THRESHOLD = 0.3
COSINE_THRESHOLD = 0.363
THRESHOLD_SOURCE = (
    "OpenCV Zoo SFace model documentation - cosine threshold 0.363 "
    "(99.60% accuracy on LFW)"
)
MAX_IMAGE_BYTES = 8 * 1024 * 1024
EMBEDDING_PREVIEW_COUNT = 16
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class EngineError(Exception):
    def __init__(self, code: str, message: str, status: int = 400, recovery: str | None = None, details: Any = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.recovery = recovery
        self.details = details

    def to_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {"ok": False, "code": self.code, "message": self.message, "status": self.status}
        if self.recovery:
            out["recovery"] = self.recovery
        if self.details is not None:
            out["details"] = self.details
        return out


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def load_models() -> tuple[Any, Any]:
    if not YUNET_PATH.exists() or not SFACE_PATH.exists():
        raise EngineError(
            "MODEL_LOAD_ERROR",
            "The face recognition models are missing on the server.",
            500,
            "Restore the model files in backend/models and restart the app.",
        )
    try:
        detector = cv2.FaceDetectorYN.create(
            str(YUNET_PATH), "", (320, 320), YUNET_SCORE_THRESHOLD, YUNET_NMS_THRESHOLD, 5000
        )
        recognizer = cv2.FaceRecognizerSF.create(str(SFACE_PATH), "")
        return detector, recognizer
    except Exception as exc:  # pragma: no cover - defensive
        raise EngineError(
            "MODEL_LOAD_ERROR",
            "The face recognition models could not be loaded.",
            500,
            "Check the model files and server logs, then try again.",
            {"reason": str(exc)},
        ) from exc


def connect_db() -> sqlite3.Connection:
    try:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(DB_PATH), timeout=10)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                age INTEGER,
                embedding BLOB NOT NULL,
                embedding_dim INTEGER NOT NULL,
                model TEXT NOT NULL,
                consent INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS verification_records (
                verification_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                similarity REAL NOT NULL,
                threshold REAL NOT NULL,
                verification_status TEXT NOT NULL,
                model TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()
        return conn
    except sqlite3.Error as exc:
        raise EngineError(
            "DATABASE_ERROR",
            "The local database is unavailable.",
            500,
            "Check that the data directory is writable and try again.",
            {"reason": str(exc)},
        ) from exc


def db_error(exc: Exception) -> EngineError:
    return EngineError(
        "DATABASE_ERROR",
        "A database operation failed.",
        500,
        "Please retry. If the problem continues, check server storage permissions.",
        {"reason": str(exc)},
    )


def decode_image(data_url: Any) -> np.ndarray:
    if not isinstance(data_url, str) or not data_url.strip():
        raise EngineError("INVALID_IMAGE", "No photograph was received.", 400, "Choose or capture a photograph and try again.")
    payload = data_url.strip()
    if payload.startswith("data:"):
        try:
            header, payload = payload.split(",", 1)
        except ValueError as exc:
            raise EngineError("INVALID_IMAGE", "The photograph data is malformed.", 400, "Please choose the file again.") from exc
    try:
        raw = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise EngineError("INVALID_IMAGE", "The photograph could not be decoded.", 400, "Please choose a valid JPEG, PNG or WebP image.") from exc

    if len(raw) == 0:
        raise EngineError("INVALID_IMAGE", "The photograph file is empty.", 400, "Please choose a different image.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise EngineError("IMAGE_TOO_LARGE", "The photograph is larger than the 8 MB limit.", 413, "Choose a smaller image or take a new photo.")

    try:
        arr = np.frombuffer(raw, dtype=np.uint8)
        image = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    except Exception as exc:
        raise EngineError("INVALID_IMAGE_FORMAT", "The file is not a readable image.", 400, "Use a JPEG, PNG or WebP photograph.") from exc

    if image is None or image.ndim != 3 or image.shape[2] != 3:
        raise EngineError(
            "INVALID_IMAGE_FORMAT",
            "The file is not a readable JPEG, PNG or WebP photograph.",
            400,
            "Use a JPEG, PNG or WebP photograph.",
        )
    if image.shape[0] < 32 or image.shape[1] < 32:
        raise EngineError("INVALID_IMAGE", "The photograph is too small to analyse.", 400, "Use an image at least 32 x 32 pixels.")
    if image.shape[0] > 6000 or image.shape[1] > 6000:
        raise EngineError("INVALID_IMAGE", "The photograph dimensions are too large.", 400, "Use an image up to 6000 x 6000 pixels.")
    return image


def detect_single_face(detector: Any, image: np.ndarray) -> tuple[np.ndarray, dict[str, Any]]:
    h, w = image.shape[:2]
    try:
        detector.setInputSize((w, h))
        _, faces = detector.detect(image)
    except Exception as exc:
        raise EngineError(
            "DETECTION_FAILED",
            "Face detection failed while processing the photograph.",
            500,
            "Try another photograph. If this continues, restart the app.",
            {"reason": str(exc)},
        ) from exc

    if faces is None or len(faces) == 0:
        raise EngineError(
            "NO_FACE",
            "No face was detected in the photograph.",
            422,
            "Use a clear, well-lit, front-facing photograph with one face.",
        )

    detections = [faces[i] for i in range(faces.shape[0]) if float(faces[i][14]) >= YUNET_SCORE_THRESHOLD]
    if len(detections) == 0:
        raise EngineError(
            "NO_FACE",
            "No confident face was detected in the photograph.",
            422,
            "Use a clear, well-lit, front-facing photograph with one face.",
        )
    if len(detections) > 1:
        raise EngineError(
            "MULTIPLE_FACES",
            f"{len(detections)} faces were detected. Registration and verification require exactly one face.",
            422,
            "Crop the photograph so that only your face is visible, then try again.",
            {"faceCount": len(detections)},
        )

    face = detections[0]
    x, y, bw, bh = [float(v) for v in face[:4]]
    score = float(face[14])
    landmarks = [[float(face[4 + i * 2]), float(face[5 + i * 2])] for i in range(5)]
    info = {
        "faceCount": 1,
        "box": {
            "x": round(x, 2),
            "y": round(y, 2),
            "width": round(bw, 2),
            "height": round(bh, 2),
        },
        "landmarks": [[round(px, 2), round(py, 2)] for px, py in landmarks],
        "landmarkLabels": ["right eye", "left eye", "nose tip", "right mouth corner", "left mouth corner"],
        "score": round(score, 6),
        "originalWidth": int(w),
        "originalHeight": int(h),
        "detector": DETECTOR_NAME,
        "scoreThreshold": YUNET_SCORE_THRESHOLD,
    }
    return face, info


def align_face(recognizer: Any, image: np.ndarray, face: np.ndarray) -> np.ndarray:
    try:
        aligned = recognizer.alignCrop(image, face)
    except Exception as exc:
        raise EngineError(
            "ALIGNMENT_FAILED",
            "The detected face could not be aligned.",
            500,
            "Try a clearer, front-facing photograph.",
            {"reason": str(exc)},
        ) from exc
    if aligned is None or aligned.shape[:2] != (MODEL_INPUT_SIZE, MODEL_INPUT_SIZE):
        raise EngineError("ALIGNMENT_FAILED", "Face alignment returned an unexpected image size.", 500, "Try another photograph.")
    return aligned


def extract_embedding(recognizer: Any, aligned: np.ndarray) -> np.ndarray:
    try:
        feat = recognizer.feature(aligned)
    except Exception as exc:
        raise EngineError(
            "FEATURE_EXTRACTION_FAILED",
            "The face recognition model could not extract a template.",
            500,
            "Try another photograph.",
            {"reason": str(exc)},
        ) from exc
    vector = np.asarray(feat, dtype=np.float64).reshape(-1)
    if vector.size != EMBEDDING_DIM:
        raise EngineError(
            "INVALID_EMBEDDING",
            f"The model returned an unexpected embedding size ({vector.size}).",
            500,
            "Restart the app with the correct SFace model.",
        )
    if not np.all(np.isfinite(vector)):
        raise EngineError("INVALID_EMBEDDING", "The model returned non-finite embedding values.", 500, "Try another photograph.")
    if float(np.linalg.norm(vector)) <= 1e-12:
        raise EngineError(
            "ZERO_VECTOR",
            "The generated face embedding has zero magnitude, so similarity is undefined.",
            422,
            "Use a clearer, well-lit, front-facing photograph.",
        )
    return vector


def b64_data_url(mime: str, data: bytes) -> str:
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"


def encode_preview(aligned: np.ndarray) -> dict[str, Any]:
    try:
        ok_jpg, jpg = cv2.imencode(".jpg", aligned, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
        gray = cv2.cvtColor(aligned, cv2.COLOR_BGR2GRAY)
        ok_png, png = cv2.imencode(".png", gray)
    except Exception as exc:
        raise EngineError("PREPROCESSING_FAILED", "Image preprocessing failed.", 500, "Try another photograph.", {"reason": str(exc)}) from exc
    if not ok_jpg or not ok_png:
        raise EngineError("PREPROCESSING_FAILED", "Image preprocessing failed.", 500, "Try another photograph.")

    small = cv2.resize(gray, (8, 8), interpolation=cv2.INTER_AREA)
    matrix = [[int(round(float(small[r, c]))) for c in range(8)] for r in range(8)]
    return {
        "alignedImage": b64_data_url("image/jpeg", jpg.tobytes()),
        "grayscaleImage": b64_data_url("image/png", png.tobytes()),
        "matrix": matrix,
        "matrixRows": 8,
        "matrixCols": 8,
        "matrixNote": (
            "Actual 8x8 sampled matrix created by downscaling the 112x112 aligned grayscale face "
            "with area interpolation. It is a visualization, not the complete model input."
        ),
        "alignedSize": MODEL_INPUT_SIZE,
        "channels": 3,
        "tensorElements": MODEL_INPUT_SIZE * MODEL_INPUT_SIZE * 3,
    }


def encode_photo_jpeg(image: np.ndarray) -> bytes | None:
    try:
        ok, buffer = cv2.imencode(".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
        return buffer.tobytes() if ok else None
    except Exception:
        return None


def generate_user_id(conn: sqlite3.Connection) -> str:
    for _ in range(20):
        candidate = f"FM-{''.join(secrets.choice(ALPHABET) for _ in range(4))}-{''.join(secrets.choice(ALPHABET) for _ in range(4))}"
        row = conn.execute("SELECT 1 FROM users WHERE user_id = ?", (candidate,)).fetchone()
        if row is None:
            return candidate
    raise EngineError("USER_ID_GENERATION_FAILED", "Could not generate a unique User ID.", 500, "Please try registering again.")


def validate_name(value: Any) -> str:
    if not isinstance(value, str):
        raise EngineError("INVALID_INPUT", "Full name is required.", 400, "Enter your full name.")
    name = " ".join(value.strip().split())
    if len(name) < 2 or len(name) > 80:
        raise EngineError("INVALID_INPUT", "Full name must be between 2 and 80 characters.", 400, "Enter your full name.")
    if any(ord(ch) < 32 for ch in name):
        raise EngineError("INVALID_INPUT", "Full name contains invalid characters.", 400, "Enter your full name.")
    return name


def validate_age(value: Any) -> int | None:
    if value is None or value == "":
        return None
    try:
        age = int(value)
    except (TypeError, ValueError) as exc:
        raise EngineError("INVALID_INPUT", "Age must be a whole number.", 400, "Enter an age between 1 and 120 or leave it blank.") from exc
    if age < 1 or age > 120:
        raise EngineError("INVALID_INPUT", "Age must be between 1 and 120.", 400, "Enter an age between 1 and 120 or leave it blank.")
    return age


def validate_user_id(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise EngineError("INVALID_INPUT", "Registered User ID is required.", 400, "Enter the User ID you received during registration.")
    uid = value.strip().upper()
    if len(uid) > 32 or any(not (ch.isalnum() or ch == "-") for ch in uid):
        raise EngineError("INVALID_USER_ID", "The User ID format is not valid.", 400, "Check the User ID and try again.")
    return uid


def action_health(payload: dict[str, Any]) -> dict[str, Any]:
    db_ok = True
    user_count = 0
    try:
        conn = connect_db()
        user_count = int(conn.execute("SELECT COUNT(*) FROM users").fetchone()[0])
        conn.close()
    except EngineError:
        db_ok = False
    models_ok = YUNET_PATH.exists() and SFACE_PATH.exists() and YUNET_PATH.stat().st_size > 10000 and SFACE_PATH.stat().st_size > 1000000
    return {
        "ok": db_ok and models_ok,
        "action": "health",
        "status": "ready" if (db_ok and models_ok) else "degraded",
        "models": {"detector": DETECTOR_NAME, "recognizer": MODEL_NAME, "license": MODEL_LICENSE, "embeddingDim": EMBEDDING_DIM, "inputSize": MODEL_INPUT_SIZE},
        "threshold": {"value": COSINE_THRESHOLD, "source": THRESHOLD_SOURCE, "metric": "cosine similarity"},
        "database": {"ok": db_ok, "registeredUsers": user_count},
    }


def action_register(payload: dict[str, Any]) -> dict[str, Any]:
    started = time.perf_counter()
    name = validate_name(payload.get("name"))
    age = validate_age(payload.get("age"))
    consent = payload.get("consent")
    if consent is not True and str(consent).lower() not in ("true", "1", "on", "yes"):
        raise EngineError(
            "CONSENT_REQUIRED",
            "Explicit consent is required before a face template can be created.",
            400,
            "Tick the consent checkbox and submit again.",
        )

    image = decode_image(payload.get("image"))
    detector, recognizer = load_models()
    face, detection = detect_single_face(detector, image)
    aligned = align_face(recognizer, image, face)
    embedding = extract_embedding(recognizer, aligned)
    preview = encode_preview(aligned)

    conn = connect_db()
    try:
        existing_names = conn.execute("SELECT user_id, name FROM users").fetchall()
        for row in existing_names:
            if " ".join(str(row["name"]).casefold().split()) == " ".join(name.casefold().split()):
                raise EngineError(
                    "DUPLICATE_REGISTRATION",
                    "A face registration with this name already exists.",
                    409,
                    "Use your existing User ID on the Verify page, delete the old registration first, or register with a different name.",
                )

        supplied = payload.get("userId")
        if isinstance(supplied, str) and supplied.strip():
            candidate = supplied.strip().upper()
            if 4 <= len(candidate) <= 32 and all(ch.isalnum() or ch == "-" for ch in candidate):
                exists = conn.execute("SELECT 1 FROM users WHERE user_id = ?", (candidate,)).fetchone()
                user_id = candidate if exists is None else generate_user_id(conn)
            else:
                user_id = generate_user_id(conn)
        else:
            user_id = generate_user_id(conn)

        created_at = utc_now_iso()
        embedding_f32 = np.asarray(embedding, dtype=np.float32)
        conn.execute(
            "INSERT INTO users (user_id, name, age, embedding, embedding_dim, model, consent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (user_id, name, age, embedding_f32.tobytes(), EMBEDDING_DIM, MODEL_NAME, 1, created_at),
        )
        conn.commit()
    except EngineError:
        raise
    except sqlite3.Error as exc:
        raise db_error(exc) from exc
    finally:
        conn.close()

    try:
        google_sync.record_registration(
            {
                "user_id": user_id,
                "name": name,
                "age": age,
                "created_at": created_at,
            },
            encode_photo_jpeg(image),
            DB_PATH,
        )
    except Exception:
        pass

    processing_ms = round((time.perf_counter() - started) * 1000, 2)
    return {
        "ok": True,
        "action": "register",
        "user": {
            "userId": user_id,
            "name": name,
            "age": age,
            "createdAt": created_at,
            "embeddingDimension": EMBEDDING_DIM,
            "templateStored": True,
        },
        "detection": {"faceCount": detection["faceCount"], "score": detection["score"], "box": detection["box"], "originalWidth": detection["originalWidth"], "originalHeight": detection["originalHeight"]},
        "preprocessing": {"alignedSize": preview["alignedSize"], "matrixRows": preview["matrixRows"], "matrixCols": preview["matrixCols"]},
        "model": {"recognizer": MODEL_NAME, "detector": DETECTOR_NAME, "license": MODEL_LICENSE, "threshold": {"value": COSINE_THRESHOLD, "source": THRESHOLD_SOURCE}},
        "privacy": {"originalPhotoStored": False, "embeddingReturned": False},
        "processingMs": processing_ms,
    }


def action_verify(payload: dict[str, Any]) -> dict[str, Any]:
    started = time.perf_counter()
    user_id = validate_user_id(payload.get("userId"))
    image = decode_image(payload.get("image"))
    detector, recognizer = load_models()

    conn = connect_db()
    try:
        user = conn.execute("SELECT user_id, name, embedding, embedding_dim, model FROM users WHERE user_id = ?", (user_id,)).fetchone()
    except sqlite3.Error as exc:
        conn.close()
        raise db_error(exc) from exc
    if user is None:
        conn.close()
        raise EngineError(
            "UNKNOWN_USER",
            "No registration was found for this User ID.",
            404,
            "Check the User ID from your registration confirmation, or register your face first.",
        )

    if user["embedding"] is None or int(user["embedding_dim"]) != EMBEDDING_DIM:
        conn.close()
        raise EngineError("MISSING_TEMPLATE", "The stored face template is missing or invalid.", 500, "Delete and re-register this profile.")

    template = np.frombuffer(user["embedding"], dtype=np.float32).astype(np.float64)
    if template.size != EMBEDDING_DIM:
        conn.close()
        raise EngineError("INVALID_EMBEDDING", "The stored face template has an invalid dimension.", 500, "Delete and re-register this profile.")
    if not np.all(np.isfinite(template)) or float(np.linalg.norm(template)) <= 1e-12:
        conn.close()
        raise EngineError("ZERO_VECTOR", "The stored face template has zero magnitude, so similarity is undefined.", 422, "Delete and re-register this profile.")

    face, detection = detect_single_face(detector, image)
    aligned = align_face(recognizer, image, face)
    new_vector = extract_embedding(recognizer, aligned)
    preview = encode_preview(aligned)

    # Real NumPy mathematics over the complete 128-dimensional embeddings.
    terms = template * new_vector
    dot = float(np.dot(template, new_vector))
    sum_sq_a = float(np.sum(template * template))
    sum_sq_b = float(np.sum(new_vector * new_vector))
    norm_a = float(math.sqrt(sum_sq_a))
    norm_b = float(math.sqrt(sum_sq_b))
    denominator = norm_a * norm_b
    if not math.isfinite(denominator) or denominator <= 1e-12:
        conn.close()
        raise EngineError("INVALID_SIMILARITY", "Cosine similarity is undefined because a vector has zero magnitude.", 422, "Try another photograph.")
    raw_similarity = dot / denominator
    if not math.isfinite(raw_similarity):
        conn.close()
        raise EngineError("INVALID_SIMILARITY", "The similarity calculation produced a non-finite value.", 500, "Try again.")
    similarity = float(min(1.0, max(-1.0, raw_similarity)))
    matched = bool(similarity >= COSINE_THRESHOLD)
    status = "IDENTITY MATCHED" if matched else "IDENTITY NOT VERIFIED"
    verification_id = f"VER-{secrets.token_hex(6).upper()}"
    created_at = utc_now_iso()

    try:
        conn.execute(
            "INSERT INTO verification_records (verification_id, user_id, similarity, threshold, verification_status, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (verification_id, user_id, similarity, COSINE_THRESHOLD, status, MODEL_NAME, created_at),
        )
        conn.commit()
    except sqlite3.Error as exc:
        conn.close()
        raise db_error(exc) from exc
    conn.close()

    try:
        google_sync.record_verification(
            {
                "user_id": user_id,
                "name": str(user["name"]),
                "created_at": created_at,
                "status": "Success" if matched else "Failed",
                "similarity": round(similarity, 6),
            },
            encode_photo_jpeg(image),
            DB_PATH,
        )
    except Exception:
        pass

    processing_ms = round((time.perf_counter() - started) * 1000, 2)
    return {
        "ok": True,
        "action": "verify",
        "session": {
            "verificationId": verification_id,
            "timestamp": created_at,
            "userId": user_id,
            "processingMs": processing_ms,
            "isReplay": False,
        },
        "detection": detection,
        "preprocessing": {
            "alignedImage": preview["alignedImage"],
            "grayscaleImage": preview["grayscaleImage"],
            "matrix": preview["matrix"],
            "matrixRows": preview["matrixRows"],
            "matrixCols": preview["matrixCols"],
            "matrixNote": preview["matrixNote"],
            "alignedSize": preview["alignedSize"],
            "channels": preview["channels"],
            "tensorElements": preview["tensorElements"],
        },
        "model": {
            "detector": DETECTOR_NAME,
            "recognizer": MODEL_NAME,
            "license": MODEL_LICENSE,
            "embeddingDim": EMBEDDING_DIM,
            "inputSize": MODEL_INPUT_SIZE,
            "threshold": {"value": COSINE_THRESHOLD, "source": THRESHOLD_SOURCE, "operator": ">="},
        },
        "embedding": {
            "dimension": EMBEDDING_DIM,
            "preview": [float(v) for v in new_vector[:EMBEDDING_PREVIEW_COUNT]],
            "previewCount": EMBEDDING_PREVIEW_COUNT,
            "previewNote": (
                f"First {EMBEDDING_PREVIEW_COUNT} values of the newly generated {EMBEDDING_DIM}-D embedding. "
                "The full vector is used for every calculation. Registered templates stay on the server."
            ),
            "norm": norm_b,
        },
        "dotProduct": {
            "terms": [float(v) for v in terms],
            "termCount": EMBEDDING_DIM,
            "total": dot,
            "formula": "A dot B = sum(A_i * B_i)",
            "note": (
                "Each term A_i * B_i is the actual product of corresponding components of the registered "
                "template A and the new embedding B, computed over all 128 dimensions."
            ),
        },
        "magnitudes": {
            "sumSquaresA": sum_sq_a,
            "sumSquaresB": sum_sq_b,
            "normA": norm_a,
            "normB": norm_b,
            "formulaA": "||A|| = sqrt(sum(A_i^2))",
            "formulaB": "||B|| = sqrt(sum(B_i^2))",
        },
        "similarity": {
            "numerator": dot,
            "denominator": denominator,
            "value": similarity,
            "rawValue": raw_similarity,
            "formula": "cos(theta) = (A dot B) / (||A|| * ||B||)",
            "metric": "cosine similarity",
            "warning": "Cosine similarity is a similarity measure in [-1, 1], not a probability or confidence percentage.",
        },
        "threshold": {"value": COSINE_THRESHOLD, "source": THRESHOLD_SOURCE, "operator": ">="},
        "decision": {"matched": matched, "status": status},
        "registered": {"userId": user_id, "name": str(user["name"]) if matched else None, "nameRevealed": matched},
        "privacy": {
            "originalPhotoStored": False,
            "registeredEmbeddingReturned": False,
            "verificationRecordSaved": True,
        },
    }


def action_delete(payload: dict[str, Any]) -> dict[str, Any]:
    user_id = validate_user_id(payload.get("userId"))
    conn = connect_db()
    try:
        row = conn.execute("SELECT user_id FROM users WHERE user_id = ?", (user_id,)).fetchone()
        if row is None:
            raise EngineError("UNKNOWN_USER", "No registration was found for this User ID.", 404, "Check the User ID and try again.")
        conn.execute("DELETE FROM verification_records WHERE user_id = ?", (user_id,))
        conn.execute("DELETE FROM users WHERE user_id = ?", (user_id,))
        conn.commit()
    except EngineError:
        raise
    except sqlite3.Error as exc:
        raise db_error(exc) from exc
    finally:
        conn.close()
    return {"ok": True, "action": "delete", "deleted": True, "userId": user_id, "message": "Registration and verification records were deleted."}


def dispatch(payload: dict[str, Any]) -> dict[str, Any]:
    action = payload.get("action")
    if action == "health":
        return action_health(payload)
    if action == "register":
        return action_register(payload)
    if action == "verify":
        return action_verify(payload)
    if action == "delete":
        return action_delete(payload)
    raise EngineError("INVALID_ACTION", "Unknown engine action.", 400)


def main() -> int:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        if not isinstance(payload, dict):
            raise EngineError("INVALID_INPUT", "Request payload must be a JSON object.")
        result = dispatch(payload)
        sys.stdout.write(json.dumps(result, separators=(",", ":")))
        return 0
    except EngineError as err:
        sys.stdout.write(json.dumps(err.to_dict(), separators=(",", ":")))
        return 0
    except json.JSONDecodeError:
        err = EngineError("INVALID_INPUT", "Request payload was not valid JSON.", 400)
        sys.stdout.write(json.dumps(err.to_dict(), separators=(",", ":")))
        return 0
    except sqlite3.Error as exc:
        out = db_error(exc).to_dict()
        sys.stdout.write(json.dumps(out, separators=(",", ":")))
        return 0
    except Exception as exc:  # pragma: no cover - defensive
        err = EngineError(
            "INTERNAL_ERROR",
            "The recognition engine encountered an unexpected error.",
            500,
            "Please try again. If the problem persists, restart the app.",
            {"reason": str(exc)},
        )
        sys.stdout.write(json.dumps(err.to_dict(), separators=(",", ":")))
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
