"""Zero-dependency JellyKit (https://jellykit.dev) local utility runner, catalog, and Claude Code intent router."""

from __future__ import annotations

import base64
import csv
import difflib
import hashlib
import io
import json
import re
import secrets
import string
import urllib.parse
import uuid
import webbrowser
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_JELLYKIT_URL = "https://jellykit.dev"

# Verified JellyKit tool catalog across developer, data, pdf, images, security, design, text, files, media
JELLYKIT_CATALOG: list[dict[str, Any]] = [
    {"slug": "json-studio", "name": "JSON Studio", "category": "developer", "localAction": "json_format", "keywords": ["json", "format", "pretty", "validate", "minify", "lint", "beautify"]},
    {"slug": "json-formatter", "name": "JSON Formatter", "category": "developer", "localAction": "json_format", "keywords": ["json", "formatter", "pretty", "indent"]},
    {"slug": "jwt-decoder", "name": "JWT Decoder", "category": "security", "localAction": "jwt_decode", "keywords": ["jwt", "token", "bearer", "decode", "claims", "auth"]},
    {"slug": "base64", "name": "Base64 Encoder / Decoder", "category": "developer", "localAction": "base64_encode", "keywords": ["base64", "b64", "encode", "decode"]},
    {"slug": "base64-decode", "name": "Base64 Decode", "category": "developer", "localAction": "base64_decode", "keywords": ["base64", "b64", "decode"]},
    {"slug": "diff-checker", "name": "Diff Checker", "category": "developer", "localAction": "diff", "keywords": ["diff", "compare", "patch", "changes", "text diff"]},
    {"slug": "csv-to-json", "name": "CSV to JSON", "category": "data", "localAction": "csv_to_json", "keywords": ["csv", "json", "convert", "table"]},
    {"slug": "json-to-csv", "name": "JSON to CSV", "category": "data", "localAction": "json_to_csv", "keywords": ["json", "csv", "export", "spreadsheet"]},
    {"slug": "csv-studio", "name": "CSV Studio", "category": "data", "localAction": "csv_to_json", "keywords": ["csv", "spreadsheet", "table", "delimiter"]},
    {"slug": "hash-generator", "name": "Hash Generator", "category": "security", "localAction": "hash", "keywords": ["hash", "sha256", "sha512", "sha1", "md5", "checksum", "digest"]},
    {"slug": "file-hash", "name": "File Hash", "category": "security", "localAction": "hash", "keywords": ["file hash", "checksum", "sha256", "md5", "verify"]},
    {"slug": "case-converter", "name": "Case Converter", "category": "text", "localAction": "case_convert", "keywords": ["camel", "snake", "kebab", "pascal", "case", "uppercase", "lowercase"]},
    {"slug": "chmod-calculator", "name": "Chmod Calculator", "category": "developer", "localAction": "chmod", "keywords": ["chmod", "permissions", "octal", "unix", "rwx", "755", "644"]},
    {"slug": "hex-encoder", "name": "Hex Encoder", "category": "developer", "localAction": "hex_encode", "keywords": ["hex", "encode", "hexadecimal"]},
    {"slug": "hex-decoder", "name": "Hex Decoder", "category": "developer", "localAction": "hex_decode", "keywords": ["hex", "decode", "hexadecimal"]},
    {"slug": "password-generator", "name": "Password Generator", "category": "security", "localAction": "password", "keywords": ["password", "secret", "random", "keygen"]},
    {"slug": "passphrase-generator", "name": "Passphrase Generator", "category": "security", "localAction": "password", "keywords": ["passphrase", "diceware", "password"]},
    {"slug": "http-client", "name": "HTTP Client", "category": "developer", "localAction": None, "keywords": ["http", "api", "rest", "request", "postman"]},
    {"slug": "curl-converter", "name": "cURL Converter", "category": "developer", "localAction": None, "keywords": ["curl", "fetch", "axios", "python", "http"]},
    {"slug": "curl-generator", "name": "cURL Generator", "category": "developer", "localAction": None, "keywords": ["curl", "http", "command"]},
    {"slug": "cron-helper", "name": "Cron Helper", "category": "developer", "localAction": None, "keywords": ["cron", "schedule", "crontab"]},
    {"slug": "cidr-splitter", "name": "CIDR Splitter", "category": "developer", "localAction": None, "keywords": ["cidr", "subnet", "ip", "network", "ipv4"]},
    {"slug": "markdown-editor", "name": "Markdown Editor", "category": "text", "localAction": None, "keywords": ["markdown", "md", "preview", "editor"]},
    {"slug": "code-to-image", "name": "Code to Image", "category": "developer", "localAction": None, "keywords": ["code", "screenshot", "image", "snippet", "carbon"]},
    {"slug": "pdf-merge", "name": "PDF Merge", "category": "pdf", "localAction": None, "keywords": ["pdf", "merge", "combine", "join"]},
    {"slug": "pdf-split", "name": "PDF Split", "category": "pdf", "localAction": None, "keywords": ["pdf", "split", "extract pages"]},
    {"slug": "pdf-compress", "name": "PDF Compress", "category": "pdf", "localAction": None, "keywords": ["pdf", "compress", "shrink", "optimize"]},
    {"slug": "pdf-to-text", "name": "PDF to Text", "category": "pdf", "localAction": None, "keywords": ["pdf", "text", "extract"]},
    {"slug": "images-to-pdf", "name": "Images to PDF", "category": "pdf", "localAction": None, "keywords": ["image", "pdf", "convert", "jpg to pdf", "png to pdf"]},
    {"slug": "image-compress", "name": "Image Compress", "category": "images", "localAction": None, "keywords": ["image", "compress", "tinypng", "optimize", "png", "jpeg", "webp"]},
    {"slug": "image-convert", "name": "Image Convert", "category": "images", "localAction": None, "keywords": ["image", "convert", "webp", "png", "jpg", "avif"]},
    {"slug": "image-resize", "name": "Image Resize", "category": "images", "localAction": None, "keywords": ["image", "resize", "scale", "dimensions"]},
    {"slug": "batch-images", "name": "Batch Images", "category": "images", "localAction": None, "keywords": ["batch", "bulk", "images", "resize", "compress"]},
    {"slug": "exif-remover", "name": "EXIF Remover", "category": "security", "localAction": None, "keywords": ["exif", "metadata", "strip", "photo", "privacy"]},
    {"slug": "encrypt-file", "name": "Encrypt File", "category": "security", "localAction": None, "keywords": ["encrypt", "aes", "file", "decrypt", "password"]},
    {"slug": "color-tools", "name": "Color Tools", "category": "design", "localAction": None, "keywords": ["color", "hex", "rgb", "hsl", "palette"]},
    {"slug": "contrast-checker", "name": "Contrast Checker", "category": "design", "localAction": None, "keywords": ["contrast", "wcag", "accessibility", "a11y", "color"]},
    {"slug": "gradient-generator", "name": "Gradient Generator", "category": "design", "localAction": None, "keywords": ["gradient", "css", "background"]},
    {"slug": "palette-generator", "name": "Palette Generator", "category": "design", "localAction": None, "keywords": ["palette", "colors", "theme"]},
    {"slug": "barcode-generator", "name": "Barcode Generator", "category": "files", "localAction": None, "keywords": ["barcode", "qr", "code128", "ean"]},
    {"slug": "favicon-generator", "name": "Favicon Generator", "category": "design", "localAction": None, "keywords": ["favicon", "ico", "icon"]},
    {"slug": "hex-viewer", "name": "Hex Viewer", "category": "files", "localAction": None, "keywords": ["hex", "binary", "inspect", "bytes"]},
    {"slug": "audio-trimmer", "name": "Audio Trimmer", "category": "media", "localAction": None, "keywords": ["audio", "trim", "cut", "mp3", "wav"]},
    {"slug": "audio-waveform", "name": "Audio Waveform", "category": "media", "localAction": None, "keywords": ["audio", "waveform", "visualize"]},
    {"slug": "og-image-maker", "name": "OG Image Maker", "category": "design", "localAction": None, "keywords": ["og", "open graph", "social", "banner", "thumbnail"]},
    {"slug": "invoice-generator", "name": "Invoice Generator", "category": "files", "localAction": None, "keywords": ["invoice", "pdf", "billing"]},
]

LOCAL_ACTIONS: tuple[str, ...] = (
    "json_format",
    "json_minify",
    "json_validate",
    "jwt_decode",
    "base64_encode",
    "base64_decode",
    "url_encode",
    "url_decode",
    "hex_encode",
    "hex_decode",
    "hash",
    "diff",
    "csv_to_json",
    "json_to_csv",
    "regex_test",
    "uuid",
    "password",
    "case_convert",
    "chmod",
    "word_count",
)

ACTION_TO_SLUG: dict[str, str] = {
    "json_format": "json-studio",
    "json_minify": "json-studio",
    "json_validate": "json-studio",
    "jwt_decode": "jwt-decoder",
    "base64_encode": "base64",
    "base64_decode": "base64-decode",
    "url_encode": "http-client",
    "url_decode": "http-client",
    "hex_encode": "hex-encoder",
    "hex_decode": "hex-decoder",
    "hash": "hash-generator",
    "diff": "diff-checker",
    "csv_to_json": "csv-to-json",
    "json_to_csv": "json-to-csv",
    "regex_test": "developer",
    "uuid": "password-generator",
    "password": "password-generator",
    "case_convert": "case-converter",
    "chmod": "chmod-calculator",
    "word_count": "text",
}


def build_jellykit_links(slug: str, base_url: str = DEFAULT_JELLYKIT_URL, dashboard_port: int = 4242) -> dict[str, str]:
    clean_base = (base_url or DEFAULT_JELLYKIT_URL).rstrip("/")
    clean_slug = slug.strip().lstrip("/")
    top_cats = {"tools", "developer", "data", "pdf", "images", "security", "design", "text", "files", "media"}
    path = f"/{clean_slug}" if clean_slug in top_cats else (f"/{clean_slug}" if clean_slug.startswith("tools/") else f"/tools/{clean_slug}")
    short = clean_slug.removeprefix("tools/")
    return {
        "jellykitUrl": f"{clean_base}{path}",
        "dashboardUrl": f"http://127.0.0.1:{dashboard_port}/#jellykit/{short}",
    }


def search_jellykit_tools(
    query: str = "",
    *,
    category: str = "all",
    limit: int = 8,
    base_url: str = DEFAULT_JELLYKIT_URL,
    dashboard_port: int = 4242,
    open_browser: bool = False,
) -> dict[str, Any]:
    q = str(query or "").strip().lower()
    cat = str(category or "all").strip().lower()
    tokens = [t for t in re.split(r"[^a-z0-9]+", q) if t]

    scored: list[tuple[int, dict[str, Any]]] = []
    for item in JELLYKIT_CATALOG:
        if cat != "all" and item["category"] != cat:
            continue
        if not tokens:
            scored.append((1, item))
            continue
        hay = f"{item['slug']} {item['name']} {item['category']} {' '.join(item['keywords'])}".lower()
        score = 0
        for tok in tokens:
            if tok == item["slug"]:
                score += 10
            elif tok in item["keywords"]:
                score += 5
            elif tok in hay:
                score += 2
        if score > 0:
            scored.append((score, item))

    scored.sort(key=lambda pair: (-pair[0], pair[1]["name"]))
    matches = []
    for _, item in scored[: max(1, min(20, int(limit or 8)))]:
        links = build_jellykit_links(item["slug"], base_url, dashboard_port)
        matches.append(
            {
                "slug": item["slug"],
                "name": item["name"],
                "category": item["category"],
                "localAction": item["localAction"],
                **links,
            }
        )

    fallback = build_jellykit_links(cat if cat != "all" else "developer", base_url, dashboard_port)
    opened_url = None
    if open_browser:
        target = matches[0]["dashboardUrl"] if matches else fallback["dashboardUrl"]
        try:
            webbrowser.open(target)
            opened_url = target
        except Exception:
            pass

    return {
        "query": query,
        "category": cat,
        "count": len(matches),
        "matches": matches,
        "directoryUrl": fallback["jellykitUrl"],
        "dashboardUrl": fallback["dashboardUrl"],
        "openedUrl": opened_url,
    }


def _b64url_decode(segment: str) -> bytes:
    pad = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + pad)


def _split_words(text: str) -> list[str]:
    spaced = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", text)
    return [w for w in re.split(r"[^a-zA-Z0-9]+", spaced) if w]


def _parse_chmod(val: str) -> dict[str, Any]:
    s = val.strip()
    if re.fullmatch(r"[0-7]{3,4}", s):
        octal = s[-3:]
        bits = [int(c) for c in octal]
        labels = ("owner", "group", "others")
        sym = ""
        breakdown = {}
        for lbl, b in zip(labels, bits):
            r = "r" if b & 4 else "-"
            w = "w" if b & 2 else "-"
            x = "x" if b & 1 else "-"
            sym += r + w + x
            perms = [p for p, ok in (("read", b & 4), ("write", b & 2), ("execute", b & 1)) if ok]
            breakdown[lbl] = ", ".join(perms) if perms else "none"
        return {"octal": octal, "symbolic": sym, "command": f"chmod {s} <path>", "breakdown": breakdown}
    if re.fullmatch(r"[-rwx]{9}", s):
        digits = []
        for i in range(0, 9, 3):
            chunk = s[i : i + 3]
            digits.append(str((4 if chunk[0] == "r" else 0) + (2 if chunk[1] == "w" else 0) + (1 if chunk[2] == "x" else 0)))
        octal = "".join(digits)
        return _parse_chmod(octal)
    raise ValueError("Provide a 3- or 4-digit octal mode (e.g. 755) or 9-char symbolic mode (e.g. rwxr-xr-x).")


def run_jellykit_utility(
    action: str,
    *,
    input_text: str = "",
    input2: str = "",
    file_path: str | None = None,
    options: dict[str, Any] | None = None,
    base_url: str = DEFAULT_JELLYKIT_URL,
    dashboard_port: int = 4242,
) -> dict[str, Any]:
    act = str(action or "").strip().lower()
    opts = options if isinstance(options, dict) else {}
    slug = ACTION_TO_SLUG.get(act, "developer")
    links = build_jellykit_links(slug, base_url, dashboard_port)

    text = str(input_text or "")
    raw_bytes: bytes | None = None
    if file_path:
        p = Path(file_path).resolve()
        raw_bytes = p.read_bytes()
        if not text:
            text = raw_bytes.decode("utf-8", errors="replace")

    result: Any
    if act == "json_format":
        parsed = json.loads(text)
        indent = int(opts.get("indent") or 2)
        sort_keys = bool(opts.get("sortKeys"))
        result = json.dumps(parsed, indent=indent, sort_keys=sort_keys, ensure_ascii=False)
    elif act == "json_minify":
        parsed = json.loads(text)
        result = json.dumps(parsed, separators=(",", ":"), ensure_ascii=False)
    elif act == "json_validate":
        try:
            parsed = json.loads(text)
            result = {"valid": True, "type": type(parsed).__name__, "keys": len(parsed) if isinstance(parsed, (dict, list)) else 1}
        except json.JSONDecodeError as exc:
            result = {"valid": False, "error": exc.msg, "line": exc.lineno, "column": exc.colno}
    elif act == "jwt_decode":
        tok = text.strip().removeprefix("Bearer ").strip()
        parts = tok.split(".")
        if len(parts) < 2:
            raise ValueError("Invalid JWT: expected header.payload[.signature]")
        header = json.loads(_b64url_decode(parts[0]).decode("utf-8"))
        payload = json.loads(_b64url_decode(parts[1]).decode("utf-8"))
        exp_info = None
        if isinstance(payload.get("exp"), (int, float)):
            exp_dt = datetime.fromtimestamp(float(payload["exp"]), tz=timezone.utc)
            exp_info = {"iso": exp_dt.isoformat(), "expired": exp_dt < datetime.now(timezone.utc)}
        result = {"header": header, "payload": payload, "hasSignature": len(parts) >= 3 and bool(parts[2]), "expiration": exp_info}
    elif act == "base64_encode":
        data = raw_bytes if raw_bytes is not None else text.encode("utf-8")
        result = base64.b64encode(data).decode("ascii")
    elif act == "base64_decode":
        cleaned = re.sub(r"\s+", "", text)
        pad = "=" * (-len(cleaned) % 4)
        decoded = base64.b64decode(cleaned + pad)
        result = decoded.decode("utf-8", errors="replace")
    elif act == "url_encode":
        result = urllib.parse.quote(text, safe="")
    elif act == "url_decode":
        result = urllib.parse.unquote(text)
    elif act == "hex_encode":
        data = raw_bytes if raw_bytes is not None else text.encode("utf-8")
        result = data.hex()
    elif act == "hex_decode":
        cleaned = re.sub(r"[^0-9a-fA-F]", "", text)
        result = bytes.fromhex(cleaned).decode("utf-8", errors="replace")
    elif act == "hash":
        algo = str(opts.get("algorithm") or "sha256").lower()
        data = raw_bytes if raw_bytes is not None else text.encode("utf-8")
        if algo == "all":
            result = {
                "md5": hashlib.md5(data).hexdigest(),
                "sha1": hashlib.sha1(data).hexdigest(),
                "sha256": hashlib.sha256(data).hexdigest(),
                "sha512": hashlib.sha512(data).hexdigest(),
                "bytes": len(data),
            }
        else:
            if algo not in ("md5", "sha1", "sha256", "sha512"):
                raise ValueError(f"Unsupported hash algorithm: {algo}")
            result = {"algorithm": algo, "digest": getattr(hashlib, algo)(data).hexdigest(), "bytes": len(data)}
    elif act == "diff":
        a_lines = text.splitlines(keepends=True)
        b_lines = str(input2 or "").splitlines(keepends=True)
        diff_lines = list(
            difflib.unified_diff(
                a_lines,
                b_lines,
                fromfile=str(opts.get("labelA") or "a"),
                tofile=str(opts.get("labelB") or "b"),
            )
        )
        added = sum(1 for ln in diff_lines if ln.startswith("+") and not ln.startswith("+++"))
        removed = sum(1 for ln in diff_lines if ln.startswith("-") and not ln.startswith("---"))
        result = {"changed": bool(diff_lines), "added": added, "removed": removed, "unifiedDiff": "".join(diff_lines)}
    elif act == "csv_to_json":
        reader = csv.DictReader(io.StringIO(text))
        rows = list(reader)
        result = {"rowCount": len(rows), "rows": rows, "json": json.dumps(rows, indent=2, ensure_ascii=False)}
    elif act == "json_to_csv":
        parsed = json.loads(text)
        if not isinstance(parsed, list) or not parsed or not isinstance(parsed[0], dict):
            raise ValueError("json_to_csv requires a non-empty JSON array of objects.")
        headers: list[str] = []
        for row in parsed:
            if isinstance(row, dict):
                for k in row.keys():
                    if k not in headers:
                        headers.append(k)
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=headers, extrasaction="ignore")
        writer.writeheader()
        for row in parsed:
            if isinstance(row, dict):
                writer.writerow(row)
        result = {"rowCount": len(parsed), "columns": headers, "csv": buf.getvalue()}
    elif act == "regex_test":
        pattern = str(opts.get("pattern") or input2 or "")
        if not pattern:
            raise ValueError("Provide regex pattern in options.pattern or input2.")
        flag_str = str(opts.get("flags") or "")
        flags = (re.I if "i" in flag_str else 0) | (re.M if "m" in flag_str else 0) | (re.S if "s" in flag_str else 0)
        matches = [
            {"match": m.group(0), "span": [m.start(), m.end()], "groups": list(m.groups())}
            for m in re.finditer(pattern, text, flags)
        ]
        result = {"pattern": pattern, "matchCount": len(matches), "matches": matches[:50]}
    elif act == "uuid":
        count = max(1, min(25, int(opts.get("count") or 1)))
        uuids = [str(uuid.uuid4()) for _ in range(count)]
        result = uuids[0] if count == 1 else uuids
    elif act == "password":
        length = max(8, min(128, int(opts.get("length") or 20)))
        count = max(1, min(10, int(opts.get("count") or 1)))
        alphabet = string.ascii_letters + string.digits + ("!@#$%^&*-_=+" if opts.get("symbols", True) else "")
        pwds = ["".join(secrets.choice(alphabet) for _ in range(length)) for _ in range(count)]
        result = pwds[0] if count == 1 else pwds
    elif act == "case_convert":
        words = _split_words(text)
        target = str(opts.get("style") or "all").lower()
        forms = {
            "camel": words[0].lower() + "".join(w.capitalize() for w in words[1:]) if words else "",
            "pascal": "".join(w.capitalize() for w in words),
            "snake": "_".join(w.lower() for w in words),
            "kebab": "-".join(w.lower() for w in words),
            "constant": "_".join(w.upper() for w in words),
            "title": " ".join(w.capitalize() for w in words),
        }
        result = forms[target] if target in forms else forms
    elif act == "chmod":
        result = _parse_chmod(text)
    elif act == "word_count":
        words = re.findall(r"\S+", text)
        lines = text.splitlines()
        result = {
            "words": len(words),
            "characters": len(text),
            "lines": len(lines),
            "bytes": len(text.encode("utf-8")),
            "estimatedTokens": max(0, (len(text) + 3) // 4),
        }
    else:
        raise ValueError(f"Unsupported JellyKit local action '{action}'. Available: {', '.join(LOCAL_ACTIONS)}")

    return {
        "ok": True,
        "action": act,
        "result": result,
        **links,
    }


_INTENT_RULES: list[tuple[re.Pattern[str], str, str]] = [
    (re.compile(r"\bdecode\b.*\bjwt\b|\bjwt\b.*\b(decode|inspect|claims|exp)\b", re.I), "backchannel_jellykit_run(action='jwt_decode')", "jwt-decoder"),
    (re.compile(r"\bbase64\b.*\b(encode|decode)\b|\b(encode|decode)\b.*\bbase64\b", re.I), "backchannel_jellykit_run(action='base64_encode|base64_decode')", "base64"),
    (re.compile(r"\bcsv\s+to\s+json\b|\bconvert\b.*\bcsv\b.*\bjson\b", re.I), "backchannel_jellykit_run(action='csv_to_json')", "csv-to-json"),
    (re.compile(r"\bjson\s+to\s+csv\b|\bconvert\b.*\bjson\b.*\bcsv\b", re.I), "backchannel_jellykit_run(action='json_to_csv')", "json-to-csv"),
    (re.compile(r"\b(format|minify|validate|prettify)\b.*\bjson\b|\bjson\b.*\b(format|minify|validate)\b", re.I), "backchannel_jellykit_run(action='json_format|json_minify|json_validate')", "json-studio"),
    (re.compile(r"\b(sha256|sha512|sha1|md5|checksum|file hash)\b", re.I), "backchannel_jellykit_run(action='hash')", "hash-generator"),
    (re.compile(r"\bchmod\b.*\b[0-7]{3,4}\b|\bpermissions?\b.*\b[0-7]{3,4}\b", re.I), "backchannel_jellykit_run(action='chmod')", "chmod-calculator"),
    (re.compile(r"\b(generate|create)\b.*\b(uuid|password|passphrase)\b", re.I), "backchannel_jellykit_run(action='uuid|password')", "password-generator"),
    (re.compile(r"\b(merge|split|compress)\b.*\bpdf\b|\bpdf\b.*\b(merge|split|compress)\b", re.I), "backchannel_jellykit_find(query='pdf')", "pdf-merge"),
    (re.compile(r"\b(compress|resize|convert)\b.*\b(image|png|jpg|jpeg|webp)\b|\bexif\b", re.I), "backchannel_jellykit_find(query='image')", "image-compress"),
    (re.compile(r"\b(curl\s+to|convert\s+curl|barcode|qr\s*code|cron\s+expression|cidr\s+subnet)\b", re.I), "backchannel_jellykit_find", "developer"),
    (re.compile(r"\bjelly\s*kit\b", re.I), "backchannel_jellykit_find", "developer"),
]


def detect_jellykit_intent(prompt_text: str, config: dict[str, Any] | None = None) -> str | None:
    text = str(prompt_text or "").strip()
    if len(text) < 4:
        return None
    cfg = config or {}
    base = str(cfg.get("jellykitUrl") or DEFAULT_JELLYKIT_URL)
    port = int(cfg.get("dashboardPort") or 4242)
    for rx, tool_hint, slug in _INTENT_RULES:
        if rx.search(text):
            links = build_jellykit_links(slug, base, port)
            return (
                f"[JellyKit via Backchannel] Use MCP tool `{tool_hint}` to handle this locally in Claude Code "
                f"(or open browser-local UI at {links['dashboardUrl']} / {links['jellykitUrl']})."
            )
    return None
