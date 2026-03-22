import { createEventStream } from "../lib/createEventStream";
import { createStore } from "../lib/createStore";
import type {
  AgentProfileRecord,
  PositionRecord,
  StatRecord,
  TagRecord,
  VisualizationContext,
  VisualizationEvent,
  VisualizationNetwork,
  ZoneConfigRecord,
} from "../types";

let singleton: VisualizationContext | null = null;
const seenEntities = new Set<string>();

export function ensureLiveBridgeContext(network: VisualizationNetwork): VisualizationContext {
  if (singleton) return singleton;

  singleton = {
    network,
    components: {
      Position: createStore<PositionRecord>([], (record) => record.entity),
      ZoneConfig: createStore<ZoneConfigRecord>([], (record) => String(record.zoneId)),
      Stat: createStore<StatRecord>([], (record) => `${record.entity}:${record.statKey}`),
      Tag: createStore<TagRecord>([], (record) => `${record.entity}:${record.tag}`),
      AgentProfile: createStore<AgentProfileRecord>([], (record) => record.entity),
    },
    eventStream: createEventStream(),
  };

  window.__CYBER_OASIS_VISUALIZATION__ = singleton;
  return singleton;
}

export function pushLiveEvent(event: VisualizationEvent) {
  singleton?.eventStream.push(event);
}

export function hasSeenEntity(entity: string) {
  return seenEntities.has(entity);
}

export function markSeenEntity(entity: string) {
  seenEntities.add(entity);
}
