import { useEffect, useMemo, useState } from "react";
import type { PositionRecord, VisualizationComponents, VisualizationNetwork, ZoneConfigRecord } from "../types";

type ObserverHudProps = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
};

export function ObserverHud({ network, components }: ObserverHudProps) {
  const [positions, setPositions] = useState<PositionRecord[]>(() => components.Position.getAll());
  const [zones, setZones] = useState<ZoneConfigRecord[]>(() => components.ZoneConfig.getAll());

  useEffect(() => components.Position.subscribe(setPositions), [components]);
  useEffect(() => components.ZoneConfig.subscribe(setZones), [components]);

  const zoneSummary = useMemo(
    () =>
      zones.map((zone) => ({
        ...zone,
        count: positions.filter((position) => position.z === zone.zoneId).length,
      })),
    [positions, zones]
  );

  return (
    <div className="observer-hud">
      <div className="hud-card">
        <div className="panel-title">City Snapshot</div>
        <div className="panel-subtitle">
          {network.source === "mud" ? "Real-time world sync" : "Preview mode with mock telemetry"}
        </div>
        <div className="metric-row">
          <span>Tracked entities</span>
          <strong>{positions.length}</strong>
        </div>
        {zoneSummary.map((zone) => (
          <div className="metric-row" key={zone.zoneId}>
            <span>{zone.name}</span>
            <strong>{zone.count}</strong>
          </div>
        ))}
        <div className="legend-list">
          <div className="legend-item">
            <span className="legend-dot player" />
            AI Agent
          </div>
          <div className="legend-item">
            <span className="legend-dot item" />
            Item
          </div>
        </div>
      </div>
    </div>
  );
}
