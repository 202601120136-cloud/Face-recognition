"""Private Google Sheets + Google Drive sync for FACE MATH AI.

Runs on the server only, using standard-library HTTP calls so the Docker image
needs no extra Python packages. Credentials are read from environment variables
and are never returned to clients or written to logs.

Environment variables (set on Railway, never committed):
  GOOGLE_CLIENT_ID            OAuth 2.0 client id
  GOOGLE_CLIENT_SECRET        OAuth 2.0 client secret
  GOOGLE_REFRESH_TOKEN        refresh token for the admin Google account
  GOOGLE_SHEETS_SPREADSHEET_ID optional spreadsheet id (auto-created if absent)
  GOOGLE_DRIVE_FOLDER_ID      optional Drive folder id (auto-created if absent)

The admin account is dnyashwarinde2@gmail.com. All folders and files are
created privately for that account: no permissions are ever added and no
Google links or identifiers are returned to the web application.
"""

from __future__ import annotations

import base64
import json
import os
import re
import secrets
import sqlite3
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

TOKEN_URL = "https://oauth2.googleapis.com/token"
SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets"
DRIVE_API = "https://www.googleapis.com/drive/v3"
DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files"

SHEET_USERS = "Registered Users"
SHEET_VERIFICATIONS = "Verification History"
HEADERS_USERS = [
    "User ID",
    "Name",
    "Age",
    "Registration Date & Time",
    "Registration Photo Reference",
]
HEADERS_VERIFICATIONS = [
    "User ID",
    "Name",
    "Verification Date & Time",
    "Verification Photo Reference",
    "Success/Failed Status",
    "Similarity Score",
]
FOLDER_MIME = "application/vnd.google-apps.folder"
SPREADSHEET_TITLE = "FACE MATH AI Recognition Records"
# Private spreadsheet provided by the admin account. Overridable with
# GOOGLE_SHEETS_SPREADSHEET_ID if a different sheet is ever needed.
DEFAULT_SPREADSHEET_ID = "1ICAahMGch-VQBdBGn3zedZncqB5pAgNe2ZYJ3jAqdVw"
DRIVE_ROOT_NAME = "FACE MATH AI"

MAX_ATTEMPTS = 2
RETRY_BASE_DELAY = 0.4
REQUEST_TIMEOUT = 10
SYNC_BUDGET_SECONDS = 20

_token_cache: dict[str, Any] = {"token": "", "expires_at": 0.0}
_sync_deadline: float | None = None


class GoogleSyncError(Exception):
    def __init__(self, message: str, retryable: bool = False, status: int | None = None):
        super().__init__(message)
        self.retryable = retryable
        self.status = status


def _env(name: str) -> str:
    return os.environ.get(name, "").strip()


def configured() -> bool:
    return all(
        _env(key)
        for key in ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN")
    )


def _http(
    url: str,
    method: str = "GET",
    *,
    headers: dict[str, str] | None = None,
    body: bytes | None = None,
) -> dict[str, Any]:
    if _sync_deadline is not None and time.time() >= _sync_deadline:
        raise GoogleSyncError("Google sync time budget exceeded.", retryable=True)
    request = urllib.request.Request(
        url,
        data=body,
        headers=headers or {},
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
            raw = response.read()
            if not raw:
                return {}
            return json.loads(raw.decode("utf-8"))
    except urllib.error.HTTPError as exc:
        retryable = exc.code in (429, 500, 501, 502, 503, 504)
        raise GoogleSyncError(
            f"Google API request failed with status {exc.code}.",
            retryable=retryable,
            status=exc.code,
        ) from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise GoogleSyncError("Google API request could not be completed.", retryable=True) from None
    except (ValueError, UnicodeDecodeError):
        raise GoogleSyncError("Google API returned an unreadable response.", retryable=True) from None


def _invalidate_token() -> None:
    _token_cache["token"] = ""
    _token_cache["expires_at"] = 0.0


def _access_token(force: bool = False) -> str:
    now = time.time()
    if not force and _token_cache["token"] and now < float(_token_cache["expires_at"]) - 60:
        return str(_token_cache["token"])

    payload = urllib.parse.urlencode(
        {
            "client_id": _env("GOOGLE_CLIENT_ID"),
            "client_secret": _env("GOOGLE_CLIENT_SECRET"),
            "refresh_token": _env("GOOGLE_REFRESH_TOKEN"),
            "grant_type": "refresh_token",
        }
    ).encode("ascii")
    response = _http(
        TOKEN_URL,
        "POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        body=payload,
    )
    token = response.get("access_token")
    if not isinstance(token, str) or not token:
        raise GoogleSyncError("Google authentication failed.", retryable=False, status=401)
    expires_in = response.get("expires_in", 3600)
    try:
        expires = now + int(expires_in)
    except (TypeError, ValueError):
        expires = now + 3600
    _token_cache["token"] = token
    _token_cache["expires_at"] = float(expires)
    return token


def _with_retry(call):
    last_error: GoogleSyncError | None = None
    for attempt in range(MAX_ATTEMPTS):
        try:
            return call()
        except GoogleSyncError as exc:
            last_error = exc
            if not exc.retryable or attempt == MAX_ATTEMPTS - 1:
                raise
            time.sleep(RETRY_BASE_DELAY * (2**attempt))
    raise last_error or GoogleSyncError("Google API request failed.", retryable=True)


def _api(
    url: str,
    method: str = "GET",
    *,
    json_body: Any = None,
    raw_body: bytes | None = None,
    content_type: str | None = None,
    params: dict[str, str] | None = None,
) -> dict[str, Any]:
    if params:
        separator = "&" if "?" in url else "?"
        url = f"{url}{separator}{urllib.parse.urlencode(params)}"

    headers: dict[str, str] = {}
    body: bytes | None = None
    if json_body is not None:
        body = json.dumps(json_body).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=UTF-8"
    elif raw_body is not None:
        body = raw_body
        headers["Content-Type"] = content_type or "application/octet-stream"

    for refreshed in (False, True):
        try:
            token = _access_token(force=refreshed)
            auth_headers = {**headers, "Authorization": f"Bearer {token}"}
            return _with_retry(
                lambda: _http(url, method, headers=auth_headers, body=body)
            )
        except GoogleSyncError as exc:
            if exc.status == 401 and not refreshed:
                _invalidate_token()
                continue
            raise
    raise GoogleSyncError("Google authentication failed.", retryable=False, status=401)


def _state_get(conn: sqlite3.Connection, key: str) -> str:
    row = conn.execute(
        "SELECT value FROM google_sync_state WHERE key = ?", (key,)
    ).fetchone()
    return str(row["value"]) if row is not None else ""


def _state_set(conn: sqlite3.Connection, key: str, value: str) -> None:
    conn.execute(
        "INSERT INTO google_sync_state (key, value) VALUES (?, ?) "
        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )
    conn.commit()


def _escape_query(value: str) -> str:
    return value.replace("\\", "\\\\").replace("'", "\\'")


def _safe_folder_name(value: str) -> str:
    cleaned = "".join(ch for ch in value if ch.isalnum() or ch in "-_.")
    return cleaned[:64] or "unknown"


def _create_folder(name: str, parent_id: str | None) -> str:
    body: dict[str, Any] = {"name": name, "mimeType": FOLDER_MIME}
    if parent_id:
        body["parents"] = [parent_id]
    response = _api(
        f"{DRIVE_API}/files",
        "POST",
        json_body=body,
        params={"fields": "id", "supportsAllDrives": "true"},
    )
    folder_id = response.get("id")
    if not isinstance(folder_id, str) or not folder_id:
        raise GoogleSyncError("Google Drive folder could not be created.", retryable=True)
    return folder_id


def _find_or_create_folder(name: str, parent_id: str) -> str:
    query = (
        f"name = '{_escape_query(name)}' and "
        f"mimeType = '{FOLDER_MIME}' and "
        f"'{_escape_query(parent_id)}' in parents and trashed = false"
    )
    response = _api(
        f"{DRIVE_API}/files",
        "GET",
        params={
            "q": query,
            "fields": "files(id,name)",
            "spaces": "drive",
            "pageSize": "1",
            "supportsAllDrives": "true",
        },
    )
    files = response.get("files") or []
    if files and isinstance(files[0], dict) and files[0].get("id"):
        return str(files[0]["id"])
    return _create_folder(name, parent_id)


def _upload_photo(
    folder_id: str, filename: str, image_bytes: bytes, mime: str
) -> str:
    boundary = f"facetmath{secrets.token_hex(12)}"
    metadata = json.dumps(
        {"name": filename, "parents": [folder_id], "mimeType": mime}
    ).encode("utf-8")
    body = (
        f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode(
            "ascii"
        )
        + metadata
        + f"\r\n--{boundary}\r\nContent-Type: {mime}\r\n\r\n".encode("ascii")
        + image_bytes
        + f"\r\n--{boundary}--\r\n".encode("ascii")
    )
    response = _api(
        DRIVE_UPLOAD_API,
        "POST",
        raw_body=body,
        content_type=f"multipart/related; boundary={boundary}",
        params={
            "uploadType": "multipart",
            "fields": "id",
            "supportsAllDrives": "true",
        },
    )
    file_id = response.get("id")
    if not isinstance(file_id, str) or not file_id:
        raise GoogleSyncError("Google Drive upload did not return a file reference.", retryable=True)
    return file_id


def _ensure_spreadsheet(conn: sqlite3.Connection) -> str:
    from_env = _env("GOOGLE_SHEETS_SPREADSHEET_ID") or _env("GOOGLE_SHEET_ID")
    if from_env:
        return from_env
    if DEFAULT_SPREADSHEET_ID:
        return DEFAULT_SPREADSHEET_ID
    stored = _state_get(conn, "spreadsheet_id")
    if stored:
        return stored
    response = _api(
        SHEETS_API,
        "POST",
        json_body={"properties": {"title": SPREADSHEET_TITLE}},
    )
    spreadsheet_id = response.get("spreadsheetId")
    if not isinstance(spreadsheet_id, str) or not spreadsheet_id:
        raise GoogleSyncError("Google spreadsheet could not be created.", retryable=True)
    _state_set(conn, "spreadsheet_id", spreadsheet_id)
    return spreadsheet_id


def _ensure_root_folder(conn: sqlite3.Connection) -> str:
    from_env = _env("GOOGLE_DRIVE_FOLDER_ID")
    if from_env:
        return from_env
    stored = _state_get(conn, "drive_root_folder_id")
    if stored:
        return stored
    folder_id = _create_folder(DRIVE_ROOT_NAME, None)
    _state_set(conn, "drive_root_folder_id", folder_id)
    return folder_id


def _column_letter(count: int) -> str:
    letters = ""
    n = max(1, count)
    while n > 0:
        n, remainder = divmod(n - 1, 26)
        letters = chr(65 + remainder) + letters
    return letters


def _ensure_sheet(spreadsheet_id: str, title: str, headers: list[str]) -> None:
    encoded_id = urllib.parse.quote(spreadsheet_id, safe="")
    metadata = _api(
        f"{SHEETS_API}/{encoded_id}",
        params={"fields": "sheets.properties(title)"},
    )
    titles = [
        str(item.get("properties", {}).get("title", ""))
        for item in (metadata.get("sheets") or [])
        if isinstance(item, dict)
    ]
    if title not in titles:
        _api(
            f"{SHEETS_API}/{encoded_id}:batchUpdate",
            "POST",
            json_body={"requests": [{"addSheet": {"properties": {"title": title}}}]},
        )

    header_range = f"'{title}'!A1:{_column_letter(len(headers))}1"
    encoded_range = urllib.parse.quote(header_range, safe="!:")
    existing = _api(f"{SHEETS_API}/{encoded_id}/values/{encoded_range}")
    rows = existing.get("values") or []
    has_header = bool(rows and any(str(cell).strip() for cell in rows[0]))
    if not has_header:
        _api(
            f"{SHEETS_API}/{encoded_id}/values/{encoded_range}",
            "PUT",
            json_body={"values": [headers]},
            params={"valueInputOption": "RAW"},
        )


def _append_row(spreadsheet_id: str, title: str, row: list[Any]) -> int | None:
    encoded_id = urllib.parse.quote(spreadsheet_id, safe="")
    last_col = _column_letter(len(row))
    sheet_range = f"'{title}'!A:{last_col}"
    encoded_range = urllib.parse.quote(sheet_range, safe="!:")
    response = _api(
        f"{SHEETS_API}/{encoded_id}/values/{encoded_range}:append",
        "POST",
        json_body={"values": [row]},
        params={
            "valueInputOption": "RAW",
            "insertDataOption": "INSERT_ROWS",
            "includeValuesInResponse": "false",
        },
    )
    updates = response.get("updates") if isinstance(response, dict) else None
    updated_range = str(updates.get("updatedRange", "")) if isinstance(updates, dict) else ""
    match = re.search(r"![A-Z]+(\d+)", updated_range)
    return int(match.group(1)) if match else None


def _update_cell(spreadsheet_id: str, title: str, cell: str, value: str) -> None:
    encoded_id = urllib.parse.quote(spreadsheet_id, safe="")
    encoded_range = urllib.parse.quote(f"'{title}'!{cell}", safe="!:")
    _api(
        f"{SHEETS_API}/{encoded_id}/values/{encoded_range}",
        "PUT",
        json_body={"values": [[value]]},
        params={"valueInputOption": "RAW"},
    )


def _stamp(created_at: str) -> str:
    try:
        moment = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        moment = datetime.now(timezone.utc)
    return moment.astimezone(timezone.utc).strftime("%Y%m%d-%H%M%S")


def _upload_photo_to_drive(
    conn: sqlite3.Connection,
    event_type: str,
    user_id: str,
    created_at: str,
    image_bytes: bytes,
    image_mime: str,
) -> str:
    root_folder_id = _ensure_root_folder(conn)
    dedicated = _find_or_create_folder(
        "Registrations" if event_type == "registration" else "Verifications",
        root_folder_id,
    )
    user_folder = _find_or_create_folder(_safe_folder_name(user_id), dedicated)
    filename = f"{_safe_folder_name(user_id)}_{_stamp(created_at)}_{event_type}.jpg"
    file_id = _upload_photo(
        user_folder,
        filename,
        image_bytes,
        image_mime or "image/jpeg",
    )
    return f"gdrive:{file_id}"


def _deliver(
    conn: sqlite3.Connection,
    entry: dict[str, Any],
    image_bytes: bytes | None,
    image_mime: str,
) -> None:
    event_type = str(entry.get("type", ""))
    user_id = str(entry.get("user_id", ""))
    created_at = str(entry.get("created_at", "")) or datetime.now(timezone.utc).isoformat()

    spreadsheet_id = _ensure_spreadsheet(conn)
    is_registration = event_type == "registration"
    title = SHEET_USERS if is_registration else SHEET_VERIFICATIONS
    headers = HEADERS_USERS if is_registration else HEADERS_VERIFICATIONS
    photo_column = "E" if is_registration else "D"

    photo_ref = str(entry.get("photo_ref") or "")
    raw_row = entry.get("row_number")
    row_number = int(raw_row) if isinstance(raw_row, (int, float)) and int(raw_row) > 0 else None

    if row_number is not None or entry.get("row_appended"):
        # The sheet row was already written by an earlier attempt. Finish only
        # the deferred Drive upload, then update the photo-reference cell.
        if not photo_ref and image_bytes:
            photo_ref = _upload_photo_to_drive(
                conn, event_type, user_id, created_at, image_bytes, image_mime
            )
            entry["photo_ref"] = photo_ref
            entry["row_appended"] = True
            image_bytes = None
            if row_number is not None:
                _update_cell(spreadsheet_id, title, f"{photo_column}{row_number}", photo_ref)
        return

    photo_error: Exception | None = None
    if not photo_ref and image_bytes:
        try:
            photo_ref = _upload_photo_to_drive(
                conn, event_type, user_id, created_at, image_bytes, image_mime
            )
            entry["photo_ref"] = photo_ref
            # The photograph now lives in private Drive storage; drop any
            # pending local copy so it is not kept in SQLite after upload.
            image_bytes = None
        except Exception as exc:
            # Drive failures must not stop the spreadsheet row from being
            # recorded. The row is appended with an empty reference and a
            # retry is queued to upload the photo and fill the reference cell.
            photo_error = exc

    _ensure_sheet(spreadsheet_id, title, headers)
    if is_registration:
        age = entry.get("age")
        row = [
            user_id,
            str(entry.get("name", "")),
            "" if age is None else age,
            created_at,
            photo_ref,
        ]
    else:
        similarity = entry.get("similarity")
        row = [
            user_id,
            str(entry.get("name") or ""),
            created_at,
            photo_ref,
            str(entry.get("status", "Failed")),
            "" if similarity is None else similarity,
        ]
    appended_row = _append_row(spreadsheet_id, title, row)
    entry["row_appended"] = True
    if appended_row is not None:
        entry["row_number"] = appended_row
    if photo_error is not None:
        raise photo_error


def _db_connect(db_path: Path | str) -> sqlite3.Connection:
    path = Path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS google_sync_state ("
        "key TEXT PRIMARY KEY, value TEXT NOT NULL)"
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS google_sync_queue (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            payload TEXT NOT NULL,
            image_b64 TEXT,
            image_mime TEXT NOT NULL DEFAULT 'image/jpeg',
            attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def _safe_error(exc: Exception) -> str:
    if isinstance(exc, GoogleSyncError):
        return str(exc)[:300]
    return type(exc).__name__


def _enqueue(
    conn: sqlite3.Connection,
    entry: dict[str, Any],
    image_bytes: bytes | None,
    image_mime: str,
    error: str,
) -> None:
    now = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    stored_image = None
    if image_bytes and not entry.get("photo_ref"):
        stored_image = base64.b64encode(image_bytes).decode("ascii")
    conn.execute(
        "INSERT INTO google_sync_queue "
        "(event_type, payload, image_b64, image_mime, attempts, last_error, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, 1, ?, ?, ?)",
        (
            str(entry.get("type", "")),
            json.dumps(entry, separators=(",", ":")),
            stored_image,
            image_mime or "image/jpeg",
            error,
            now,
            now,
        ),
    )


def _flush_queue(conn: sqlite3.Connection, limit: int = 2) -> None:
    rows = conn.execute(
        "SELECT id, event_type, payload, image_b64, image_mime FROM google_sync_queue ORDER BY id LIMIT ?",
        (limit,),
    ).fetchall()
    for row in rows:
        entry: dict[str, Any] | None = None
        try:
            parsed = json.loads(str(row["payload"]))
            if not isinstance(parsed, dict):
                raise ValueError("invalid queue entry")
            entry = parsed
            entry.setdefault("type", str(row["event_type"]))
            image_b64 = row["image_b64"]
            image_bytes = base64.b64decode(image_b64) if image_b64 else None
            _deliver(conn, entry, image_bytes, str(row["image_mime"] or "image/jpeg"))
            conn.execute("DELETE FROM google_sync_queue WHERE id = ?", (row["id"],))
            conn.commit()
        except Exception as exc:
            now = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
            entry_payload = None
            try:
                entry_payload = json.dumps(entry, separators=(",", ":"))
            except Exception:
                entry_payload = None
            if entry_payload is not None:
                if entry.get("photo_ref"):
                    conn.execute(
                        "UPDATE google_sync_queue SET payload = ?, image_b64 = NULL, "
                        "attempts = attempts + 1, last_error = ?, updated_at = ? WHERE id = ?",
                        (entry_payload, _safe_error(exc), now, row["id"]),
                    )
                else:
                    conn.execute(
                        "UPDATE google_sync_queue SET payload = ?, attempts = attempts + 1, "
                        "last_error = ?, updated_at = ? WHERE id = ?",
                        (entry_payload, _safe_error(exc), now, row["id"]),
                    )
            else:
                conn.execute(
                    "UPDATE google_sync_queue SET attempts = attempts + 1, last_error = ?, "
                    "updated_at = ? WHERE id = ?",
                    (_safe_error(exc), now, row["id"]),
                )
            conn.commit()
            _log(f"queued retry still pending: {_safe_error(exc)}")
            if isinstance(exc, GoogleSyncError) and not exc.retryable:
                break


def _log(message: str) -> None:
    try:
        print(f"[google-sheet-sync] {message[:300]}", file=sys.stderr, flush=True)
    except Exception:
        pass


def _record(
    event_type: str,
    data: dict[str, Any],
    image_bytes: bytes | None,
    db_path: Path | str,
    image_mime: str = "image/jpeg",
) -> None:
    global _sync_deadline
    if not configured():
        _log(
            f"{event_type} not synced: set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and "
            "GOOGLE_REFRESH_TOKEN in the server environment."
        )
        return
    entry = {"type": event_type, **data}
    conn: sqlite3.Connection | None = None
    delivered = False
    _sync_deadline = time.time() + SYNC_BUDGET_SECONDS
    try:
        conn = _db_connect(db_path)
        try:
            _deliver(conn, entry, image_bytes, image_mime)
            conn.commit()
            delivered = True
            _log(f"{event_type} recorded in the admin Google Sheet.")
        except Exception as exc:
            conn.rollback()
            _enqueue(conn, entry, image_bytes, image_mime, _safe_error(exc))
            conn.commit()
            _log(f"{event_type} queued after Google API failure: {_safe_error(exc)}")
        if delivered:
            _flush_queue(conn, limit=2)
    except Exception as exc:
        # Google integration must never break face registration or verification.
        _log(f"{event_type} sync error: {_safe_error(exc)}")
    finally:
        _sync_deadline = None
        if conn is not None:
            conn.close()


def record_registration(
    data: dict[str, Any],
    image_bytes: bytes | None,
    db_path: Path | str,
    image_mime: str = "image/jpeg",
) -> None:
    _record("registration", data, image_bytes, db_path, image_mime)


def record_verification(
    data: dict[str, Any],
    image_bytes: bytes | None,
    db_path: Path | str,
    image_mime: str = "image/jpeg",
) -> None:
    _record("verification", data, image_bytes, db_path, image_mime)
