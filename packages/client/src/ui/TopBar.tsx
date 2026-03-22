import type { VisualizationNetwork } from "../types";

type TopBarProps = {
  network: VisualizationNetwork;
};

export function TopBar({ network }: TopBarProps) {
  const sourceLabel =
    network.source === "mud" ? "Live RECS" : network.source === "prototype" ? "Live Chain" : "Mock Feed";

  return (
    <div className="topbar">
      <div className="topbar-brand">
        <div className="brand-kicker">Cyber-OASIS</div>
        <div className="brand-title">Agent City Observer</div>
      </div>
      <div className="topbar-meta">
        <div className={`status-pill ${network.status}`}>
          <span className="status-dot" />
          {sourceLabel}
        </div>
        <div className="hint-pill">Drag to pan</div>
        <div className="hint-pill">Wheel to zoom</div>
      </div>
    </div>
  );
}
