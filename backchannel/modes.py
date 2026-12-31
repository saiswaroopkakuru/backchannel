"""Compact active Claude Code prompt policy compiler (English-only Caveman + Ponytail + Graphify + Claude-Mem)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from .analyzer import estimate_tokens
from .memory import build_memory_recall_snippet


def build_voice_prompt(voice: str) -> str:
    if voice == "terse":
        return "[Voice: terse] Plain, normal English. Answer first, short sentences, no AI filler or recaps. Exact paths/code/errors."
    if voice == "ultra":
        return "[Voice: ultra] Plain English, 2-4 short lines max unless code. No AI fluff. Exact paths/code/errors."
    if voice == "megacave":
        return "[Voice: megacave] Max brevity, plain English: 1-3 short lines, answer + next step only. No fluff. Exact code/paths/errors."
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
        sections.append("[Minimalism: lite] Reuse repo code/stdlib/deps before new code. Keep safety checks.")
    elif minimalism == "full":
        sections.append("[Minimalism: full] Order: reuse -> stdlib -> platform -> existing dep -> one-liner -> min code. Keep safety/validation.")
    elif minimalism == "ultra":
        sections.append("[Minimalism: ultra] Question if needed first; reuse -> stdlib -> platform -> dep -> one-liner -> min code. Keep safety.")

    if config.get("graphAssist"):
        if has_local_graph is not None:
            has_graph = bool(has_local_graph)
        else:
            has_graph = bool(cwd and (Path(cwd) / ".backchannel" / "graph.json").exists())
        if has_graph:
            sections.append("[Graphify] Use MCP `backchannel_graph_query` before Grep/Glob (.backchannel/graph.json).")
        elif preview:
            sections.append("[Graphify] On: routes to `backchannel_graph_query` when .backchannel/graph.json exists.")

    memory_count = 0
    if config.get("memoryAssist"):
        recall = build_memory_recall_snippet(project, data_dir, 4)
        memory_count = recall["count"]
        if recall["text"]:
            sections.append(recall["text"])
        elif preview:
            sections.append("[Claude-Mem] On: auto-recalls notes; MCP `backchannel_memory_search`/`save`.")

    sections.append("[JellyKit] MCP: `backchannel_jellykit_run` (local utils) / `backchannel_jellykit_find` (500+ tools).")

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
            "autoAgentsMd": bool(config.get("autoAgentsMd")),
            "localMirror": bool(config.get("localMirror")),
            "jellykit": True,
        },
    }
