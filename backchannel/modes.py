"""Compact active Claude Code prompt policy compiler (English-only Caveman + Ponytail + Graphify + Claude-Mem)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from .analyzer import estimate_tokens
from .memory import build_memory_recall_snippet


def build_voice_prompt(voice: str) -> str:
    if voice == "terse":
        return (
            "[Voice: terse] Write in clear, normal, everyday English like a real teammate. "
            "Put the main answer first in short, plain sentences. Skip stiff AI intros, bolded essay templates, "
            "filler transitions, and closing recaps. Keep exact paths, commands, numbers, errors, and negations accurate."
        )
    if voice == "ultra":
        return (
            "[Voice: ultra] Reply in short, plain, natural English — 2 to 4 simple sentences or bullets max unless "
            "showing code. Sound like a normal human engineer, never like an AI report. Keep code, paths, numbers, "
            "and errors exact."
        )
    if voice == "megacave":
        return (
            "[Voice: megacave] Maximum brevity in plain, easy-to-understand English: 1 to 3 short, natural lines with "
            "only the answer and next step. No AI fluff, no stiff phrasing, no filler. Keep code, commands, paths, "
            "numbers, and error text exact."
        )
    return ""


def build_policy_prompt(
    config: dict[str, Any],
    *,
    cwd: str | Path | None = None,
    project: str = "",
    data_dir: str | Path | None = None,
    has_local_graph: bool | None = None,
    preview: bool = False,
) -> dict[str, Any]:
    sections: list[str] = []

    voice = str(config.get("voice", "terse"))
    voice_rule = build_voice_prompt(voice)
    if voice_rule:
        sections.append(voice_rule)

    minimalism = config.get("minimalism", "full")
    if minimalism == "lite":
        sections.append(
            "[Minimalism: lite] Reuse existing code, stdlib, and installed dependencies before adding new "
            "abstractions or packages. Keep security, validation, error handling, and accessibility intact."
        )
    elif minimalism == "full":
        sections.append(
            "[Minimalism: full] Before writing code, check in order: (1) already in codebase, (2) stdlib, "
            "(3) native platform feature, (4) existing dependency, (5) one-liner, (6) minimum new code. "
            "Never skip validation, error handling, security, or accessibility."
        )
    elif minimalism == "ultra":
        sections.append(
            "[Minimalism: ultra] Challenge whether the change needs to exist before editing. Follow the 7-step "
            "ladder (skip -> reuse -> stdlib -> platform -> existing dep -> one-liner -> minimum code). "
            "Preserve safety, error handling, and trust-boundary checks."
        )

    if config.get("graphAssist"):
        if has_local_graph is not None:
            has_graph = bool(has_local_graph)
        else:
            has_graph = bool(cwd and (Path(cwd) / ".backchannel" / "graph.json").exists())
        if has_graph:
            sections.append(
                "[Graphify] Local knowledge graph exists at .backchannel/graph.json. "
                "Call MCP tool `backchannel_graph_query` (or `backchannel graph query <symbol>`) "
                "before brute-force Grep/Glob scans."
            )
        elif preview:
            sections.append(
                "[Graphify] Enabled: when .backchannel/graph.json exists in a repo, Claude is routed "
                "to `backchannel_graph_query` before brute-force scanning."
            )

    memory_count = 0
    if config.get("memoryAssist"):
        recall = build_memory_recall_snippet(project, data_dir, 4)
        memory_count = recall["count"]
        if recall["text"]:
            sections.append(recall["text"])
        elif preview:
            sections.append(
                "[Claude-Mem] Enabled: recalls top project observations on SessionStart, exposes MCP "
                "`backchannel_memory_search`/`save`, and auto-summarizes sessions on SessionEnd."
            )

    sections.append(
        "[JellyKit] Attached via MCP: use `backchannel_jellykit_run` for local JSON/JWT/Base64/hash/diff/CSV/regex/chmod/UUID utilities, "
        "and `backchannel_jellykit_find` for any of JellyKit's 500+ browser-local PDF/image/dev tools."
    )

    text = "\n".join(sections)
    return {
        "text": text,
        "estimatedTokens": estimate_tokens(text) if text else 0,
        "memoryCount": memory_count,
        "activeEngines": {
            "backchannel": True,
            "caveman": voice != "off",
            "ponytail": minimalism != "off",
            "headroom": config.get("compression", "on") != "off",
            "graphify": bool(config.get("graphAssist")),
            "memory": bool(config.get("memoryAssist")),
            "jellykit": True,
        },
    }
