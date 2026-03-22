import { createEventStream } from "../lib/createEventStream";
import { createStore } from "../lib/createStore";
import type {
  AgentProfileRecord,
  PositionRecord,
  StatRecord,
  TagRecord,
  VisualizationContext,
  VisualizationComponents,
  VisualizationEvent,
  ZoneConfigRecord,
} from "../types";

const positions: PositionRecord[] = [
  { entity: "0xA1", x: 6, y: 8, z: 0 },
  { entity: "0xB2", x: 17, y: 14, z: 1 },
  { entity: "0xC3", x: 22, y: 19, z: 2 },
  { entity: "0xI9", x: 11, y: 10, z: 1 },
];

const zones: ZoneConfigRecord[] = [
  { zoneId: 0, name: "Neon Hub", isSafeZone: true, energyCostMultiplier: 1, ruleContract: "0x0" },
  { zoneId: 1, name: "Hacker Grid", isSafeZone: false, energyCostMultiplier: 2, ruleContract: "0x0" },
  { zoneId: 2, name: "Bounty Guild", isSafeZone: false, energyCostMultiplier: 3, ruleContract: "0x0" },
];

const stats: StatRecord[] = [
  { entity: "0xA1", statKey: "energy", value: 82 },
  { entity: "0xA1", statKey: "health", value: 95 },
  { entity: "0xB2", statKey: "energy", value: 54 },
  { entity: "0xB2", statKey: "health", value: 88 },
  { entity: "0xC3", statKey: "energy", value: 71 },
  { entity: "0xC3", statKey: "health", value: 61 },
];

const tags: TagRecord[] = [
  { entity: "0xA1", tag: "Player" },
  { entity: "0xB2", tag: "Player" },
  { entity: "0xC3", tag: "Player" },
  { entity: "0xI9", tag: "Item" },
];

const profiles: AgentProfileRecord[] = [
  { entity: "0xA1", name: "Agent Bob" },
  { entity: "0xB2", name: "Agent Alice" },
  { entity: "0xC3", name: "Agent Nyx" },
];

const initialEvents: VisualizationEvent[] = [
  {
    type: "spawned",
    timestamp: "10:45:01",
    entity: "0xA1",
    zoneName: "Neon Hub",
    message: "Agent Bob (0xA1) spawned in Neon Hub.",
  },
  {
    type: "action",
    timestamp: "10:45:05",
    entity: "0xB2",
    action: "broadcast",
    message: 'Agent Alice (0xB2) broadcast "Signal synced."',
  },
];

let singleton: VisualizationContext | null = null;

export function createMockVisualizationContext(): VisualizationContext {
  if (singleton) return singleton;

  const components: VisualizationComponents = {
    Position: createStore(positions, (record) => record.entity),
    ZoneConfig: createStore(zones, (record) => String(record.zoneId)),
    Stat: createStore(stats, (record) => `${record.entity}:${record.statKey}`),
    Tag: createStore(tags, (record) => `${record.entity}:${record.tag}`),
    AgentProfile: createStore(profiles, (record) => record.entity),
  };

  const eventStream = createEventStream(initialEvents);
  const network = {
    label: "Mock MUD Observer Feed",
    source: "mock" as const,
    status: "fallback" as const,
  };

  let phase = 0;
  window.setInterval(() => {
    phase = (phase + 1) % 3;
    const nextPositions: Record<number, PositionRecord> = {
      0: { entity: "0xA1", x: 8, y: 10, z: 0 },
      1: { entity: "0xA1", x: 12, y: 12, z: 1 },
      2: { entity: "0xA1", x: 16, y: 9, z: 2 },
    };

    const next = nextPositions[phase];
    const zoneName = zones.find((zone) => zone.zoneId === next.z)?.name ?? `Zone ${next.z}`;
    components.Position.upsert(next);
    components.Stat.upsert({
      entity: "0xA1",
      statKey: "energy",
      value: Math.max(24, 82 - phase * 11),
    });
    eventStream.push({
      type: "action",
      timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
      entity: "0xA1",
      action: "move",
      message: `Agent Bob (0xA1) moved into ${zoneName}.`,
    });
  }, 2800);

  singleton = { components, eventStream, network };
  return singleton;
}
