import { useEffect, useMemo, useRef, useState } from "react";
import type {
  PositionRecord,
  StatRecord,
  TagRecord,
  VisualizationComponents,
  VisualizationNetwork,
  ZoneConfigRecord,
} from "../types";

type ObserverHudProps = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
};

function useAnimatedNumber(value: number, duration = 550) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    const startValue = previousValue.current;
    const delta = value - startValue;
    if (delta === 0) return;

    let frame = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(startValue + delta * eased);

      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        previousValue.current = value;
      }
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [duration, value]);

  useEffect(() => {
    previousValue.current = value;
    setDisplayValue(value);
  }, []);

  return Math.round(displayValue);
}

function formatRelativeTime(timestamp: number, now: number) {
  const elapsedSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (elapsedSeconds < 5) return "just now";
  if (elapsedSeconds < 60) return `${elapsedSeconds}s ago`;

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  return `${elapsedHours}h ago`;
}

function buildZoneBar(count: number, max: number) {
  const width = max === 0 ? 1 : Math.max(1, Math.round((count / max) * 8));
  return `${"█".repeat(width)}${"░".repeat(8 - width)}`;
}

function AnimatedNumber({ value }: { value: number }) {
  const animatedValue = useAnimatedNumber(value);
  return <>{animatedValue}</>;
}

export function ObserverHud({ network, components }: ObserverHudProps) {
  const [positions, setPositions] = useState<PositionRecord[]>(() =>
    components.Position.getAll(),
  );
  const [zones, setZones] = useState<ZoneConfigRecord[]>(() =>
    components.ZoneConfig.getAll(),
  );
  const [stats, setStats] = useState<StatRecord[]>(() =>
    components.Stat.getAll(),
  );
  const [tags, setTags] = useState<TagRecord[]>(() => components.Tag.getAll());
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());

  useEffect(
    () =>
      components.Position.subscribe((next) => {
        setPositions(next);
        setLastUpdatedAt(Date.now());
      }),
    [components],
  );

  useEffect(
    () =>
      components.ZoneConfig.subscribe((next) => {
        setZones(next);
        setLastUpdatedAt(Date.now());
      }),
    [components],
  );

  useEffect(
    () =>
      components.Stat.subscribe((next) => {
        setStats(next);
        setLastUpdatedAt(Date.now());
      }),
    [components],
  );

  useEffect(
    () =>
      components.Tag.subscribe((next) => {
        setTags(next);
        setLastUpdatedAt(Date.now());
      }),
    [components],
  );

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const onCommand = (event: Event) => {
      const command = (event as CustomEvent<{ command?: string }>).detail
        ?.command;
      if (command === "toggle-advanced-stats") {
        setIsAdvancedOpen((open) => !open);
      }
    };

    window.addEventListener("cyber:ui-command", onCommand as EventListener);
    return () =>
      window.removeEventListener(
        "cyber:ui-command",
        onCommand as EventListener,
      );
  }, []);

  const zoneSummary = useMemo(
    () =>
      zones.map((zone) => ({
        ...zone,
        count: positions.filter((position) => position.z === zone.zoneId)
          .length,
      })),
    [positions, zones],
  );

  const maxZoneCount = useMemo(
    () => Math.max(0, ...zoneSummary.map((zone) => zone.count)),
    [zoneSummary],
  );
  const playerCount = tags.filter((tag) => tag.tag === "Player").length;
  const itemCount = tags.filter((tag) => tag.tag === "Item").length;
  const energyStats = stats.filter((stat) => stat.statKey === "energy");
  const healthStats = stats.filter((stat) => stat.statKey === "health");
  const averageEnergy =
    energyStats.length > 0
      ? Math.round(
          energyStats.reduce((sum, stat) => sum + stat.value, 0) /
            energyStats.length,
        )
      : 0;
  const averageHealth =
    healthStats.length > 0
      ? Math.round(
          healthStats.reduce((sum, stat) => sum + stat.value, 0) /
            healthStats.length,
        )
      : 0;
  const safeZones = zoneSummary.filter((zone) => zone.isSafeZone).length;
  const activeZone = zoneSummary.reduce<(typeof zoneSummary)[number] | null>(
    (current, zone) =>
      !current || zone.count > current.count ? zone : current,
    null,
  );
  const tagByEntity = useMemo(
    () => new Map(tags.map((tag) => [tag.entity, tag.tag])),
    [tags],
  );

  const trackedEntities = useAnimatedNumber(positions.length);
  const subtitle =
    network.source === "mud"
      ? "Real-time world sync"
      : network.source === "prototype"
        ? "Live contract polling on deployed city state"
        : "Preview mode with mock telemetry";
  const showSkeleton = positions.length === 0 && zones.length === 0;

  return (
    <div className="observer-hud">
      <div className="observer-stack">
        <div className="hud-card observer-card">
          <div className="panel-title">City Snapshot</div>
          <div className="panel-subtitle">{subtitle}</div>

          <div className="metric-row hero">
            <span>Tracked entities</span>
            <strong>{trackedEntities}</strong>
          </div>

          {showSkeleton ? (
            <div className="skeleton-stack">
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
              <div className="skeleton-line medium" />
            </div>
          ) : (
            <>
              <div className="zone-chart">
                {zoneSummary.map((zone) => {
                  return (
                    <div className="zone-chart-row" key={zone.zoneId}>
                      <span className="zone-chart-label">{zone.name}</span>
                      <span className="zone-chart-bars">
                        {buildZoneBar(zone.count, maxZoneCount)}
                      </span>
                      <strong>
                        <AnimatedNumber value={zone.count} />
                      </strong>
                    </div>
                  );
                })}
              </div>

              <div className="metric-meta">
                <span>
                  Last updated {formatRelativeTime(lastUpdatedAt, now)}
                </span>
                <button
                  className="ghost-button"
                  onClick={() => setIsAdvancedOpen((open) => !open)}
                  type="button"
                >
                  {isAdvancedOpen ? "Hide advanced" : "Show advanced"}
                </button>
              </div>

              {isAdvancedOpen ? (
                <div className="advanced-stats">
                  <div className="metric-row">
                    <span>Agents / items</span>
                    <strong>
                      {playerCount} / {itemCount}
                    </strong>
                  </div>
                  <div className="metric-row">
                    <span>Avg energy</span>
                    <strong>{averageEnergy}</strong>
                  </div>
                  <div className="metric-row">
                    <span>Avg health</span>
                    <strong>{averageHealth}</strong>
                  </div>
                  <div className="metric-row">
                    <span>Safe zones</span>
                    <strong>{safeZones}</strong>
                  </div>
                  <div className="metric-row">
                    <span>Peak activity</span>
                    <strong>{activeZone?.name ?? "None"}</strong>
                  </div>
                </div>
              ) : null}
            </>
          )}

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

        <div className="hud-card minimap-card">
          <div className="panel-title">Minimap</div>
          <div className="panel-subtitle">
            Live agent positions across city sectors
          </div>
          <div className="minimap-shell">
            <div className="minimap-grid" />
            {positions.map((position) => {
              const left = `${Math.max(6, Math.min(94, ((position.z * 50 + position.x) / 150) * 100))}%`;
              const top = `${Math.max(8, Math.min(92, (position.y / 50) * 100))}%`;
              const tag = tagByEntity.get(position.entity) ?? "Item";
              return (
                <span
                  className={`minimap-point ${tag === "Player" ? "player" : "item"}`}
                  key={position.entity}
                  style={{ left, top }}
                  title={`${position.entity} @ (${position.x}, ${position.y}, z:${position.z})`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
