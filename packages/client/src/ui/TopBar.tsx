import { useEffect, useMemo, useState } from "react";
import type { VisualizationNetwork } from "../types";

type TopBarProps = {
  network: VisualizationNetwork;
};

type CommandId =
  | "toggle-event-log"
  | "toggle-event-autoscroll"
  | "toggle-advanced-stats"
  | "focus-event-search";

type CommandAction = {
  id: CommandId;
  label: string;
  hint: string;
};

const COMMANDS: CommandAction[] = [
  {
    id: "toggle-event-log",
    label: "Toggle event log",
    hint: "Open or collapse the sidebar/drawer",
  },
  {
    id: "focus-event-search",
    label: "Search events",
    hint: "Jump straight to the event filter input",
  },
  {
    id: "toggle-event-autoscroll",
    label: "Toggle auto-scroll",
    hint: "Pin the stream to the latest event",
  },
  {
    id: "toggle-advanced-stats",
    label: "Toggle advanced stats",
    hint: "Expand or collapse deep HUD metrics",
  },
];

function dispatchCommand(command: CommandId) {
  window.dispatchEvent(
    new CustomEvent("cyber:ui-command", { detail: { command } }),
  );
}

function getConnectionQuality(network: VisualizationNetwork) {
  if (network.status === "fallback") {
    return { label: "degraded", bars: 1, tone: "weak" as const };
  }

  if (network.source === "mud") {
    return { label: "ultra", bars: 4, tone: "strong" as const };
  }

  return { label: "stable", bars: 3, tone: "medium" as const };
}

export function TopBar({ network }: TopBarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");

  const sourceLabel =
    network.source === "mud"
      ? "Live RECS"
      : network.source === "prototype"
        ? "Live Chain"
        : "Mock Feed";
  const connection = getConnectionQuality(network);

  const filteredCommands = useMemo(() => {
    const query = paletteQuery.trim().toLowerCase();
    if (!query) return COMMANDS;
    return COMMANDS.filter(
      (command) =>
        command.label.toLowerCase().includes(query) ||
        command.hint.toLowerCase().includes(query) ||
        command.id.toLowerCase().includes(query),
    );
  }, [paletteQuery]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }

      if (event.key === "Escape") {
        setPaletteOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!paletteOpen) {
      setPaletteQuery("");
    }
  }, [paletteOpen]);

  return (
    <>
      <div className="topbar">
        <div className="topbar-brand">
          <div className="brand-kicker">Cyber-OASIS</div>
          <div className="brand-title">Agent City Observer</div>
        </div>
        <div className="topbar-meta">
          <div className={`status-pill ${network.status}`}>
            <span className="status-dot" />
            <span>{sourceLabel}</span>
            <span className="status-separator" />
            <span className="status-text">{network.status}</span>
          </div>
          <div className={`quality-pill ${connection.tone}`}>
            <span className="quality-label">Link {connection.label}</span>
            <span className="quality-bars" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <span
                  className={`quality-bar ${index < connection.bars ? "active" : ""}`}
                  key={`${connection.label}-${index}`}
                />
              ))}
            </span>
          </div>
          <button
            className="hint-pill action-pill"
            onClick={() => setPaletteOpen(true)}
            type="button"
          >
            Cmd/Ctrl+K
          </button>
          <div className="hint-pill">Drag to pan</div>
          <div className="hint-pill">Wheel to zoom</div>
        </div>
      </div>

      {paletteOpen ? (
        <div
          className="command-palette-backdrop"
          onClick={() => setPaletteOpen(false)}
          role="presentation"
        >
          <div
            aria-label="Command palette"
            className="command-palette"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="command-palette-header">
              <div>
                <div className="panel-title">Quick Actions</div>
                <div className="panel-subtitle">
                  Dispatch observer HUD commands without leaving the viewport.
                </div>
              </div>
              <div className="command-palette-kbd">ESC</div>
            </div>

            <input
              autoFocus
              className="command-search"
              onChange={(event) => setPaletteQuery(event.target.value)}
              placeholder="Search commands"
              value={paletteQuery}
            />

            <div className="command-list">
              {filteredCommands.map((command) => (
                <button
                  className="command-item"
                  key={command.id}
                  onClick={() => {
                    dispatchCommand(command.id);
                    setPaletteOpen(false);
                  }}
                  type="button"
                >
                  <span>
                    <strong>{command.label}</strong>
                    <small>{command.hint}</small>
                  </span>
                  <span className="command-arrow">↵</span>
                </button>
              ))}
              {filteredCommands.length === 0 ? (
                <div className="command-empty">No matching commands.</div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
