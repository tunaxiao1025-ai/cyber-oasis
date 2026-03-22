import { createEventStream } from "../lib/createEventStream";
import { createStore } from "../lib/createStore";
import { isPrototypeLiveConfig } from "../common";
import { createMockVisualizationContext } from "../mock/createMockVisualizationContext";
import { createPrototypeVisualizationContext } from "../prototype/createPrototypeVisualizationContext";
import type {
  AgentProfileRecord,
  PositionRecord,
  StatRecord,
  TagRecord,
  VisualizationComponents,
  VisualizationContext,
  VisualizationEvent,
  ZoneConfigRecord,
} from "../types";
import { decodeStatKey, decodeTagKey, shortAddress } from "./knownKeys";

type LiveComponent = {
  update$?: {
    subscribe: (listener: (value: unknown) => void) => { unsubscribe?: () => void } | (() => void);
  };
  subscribe?: (listener: (value: unknown) => void) => { unsubscribe?: () => void } | (() => void);
  values?: Iterable<unknown> | (() => Iterable<unknown>);
  entityToValue?: Map<unknown, unknown>;
  getAllRecords?: () => unknown[];
};

type LiveContext = NonNullable<Window["__CYBER_OASIS_MUD__"]>;

function toNumber(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string") return Number(value);
  return 0;
}

function toIterable(component: LiveComponent): unknown[] {
  if (typeof component.getAllRecords === "function") return component.getAllRecords();
  if (component.entityToValue instanceof Map) {
    return Array.from(component.entityToValue.entries()).map(([entity, value]) =>
      typeof value === "object" && value !== null ? { entity, ...(value as object) } : { entity, value }
    );
  }
  if (typeof component.values === "function") return Array.from(component.values());
  if (component.values && Symbol.iterator in Object(component.values)) return Array.from(component.values);
  return [];
}

function normalizeEnvelope(input: unknown) {
  if (typeof input !== "object" || input === null) return null;
  const record = input as Record<string, unknown>;
  if (record.value && typeof record.value === "object") {
    return {
      entity: record.entity ?? record.key ?? (record.value as Record<string, unknown>).entity,
      value: record.value as Record<string, unknown>,
    };
  }
  return {
    entity: record.entity ?? record.key,
    value: record,
  };
}

function normalizePosition(input: unknown): PositionRecord | null {
  const envelope = normalizeEnvelope(input);
  if (!envelope) return null;
  const source = envelope.value;
  const entity = String(envelope.entity ?? source.entity ?? "");
  if (!entity) return null;
  const x = toNumber(source.x);
  const y = toNumber(source.y);
  const z = toNumber(source.z ?? source.zoneId ?? 0);
  return { entity, x, y, z };
}

function normalizeZone(input: unknown): ZoneConfigRecord | null {
  const envelope = normalizeEnvelope(input);
  if (!envelope) return null;
  const source = envelope.value;
  const zoneId = toNumber(envelope.entity ?? source.zoneId ?? source.z ?? 0);
  return {
    zoneId,
    name: String(source.name ?? `Zone ${zoneId}`),
    isSafeZone: Boolean(source.isSafeZone),
    energyCostMultiplier: toNumber(source.energyCostMultiplier ?? 1),
    ruleContract: String(source.ruleContract ?? "0x0"),
  };
}

function normalizeStat(input: unknown): StatRecord | null {
  const envelope = normalizeEnvelope(input);
  if (!envelope) return null;
  const source = envelope.value;
  const entity = String(source.entity ?? envelope.entity ?? "");
  if (!entity) return null;
  const statKey = decodeStatKey(source.statKey ?? source.key ?? source.id);
  if (!statKey) return null;
  return { entity, statKey, value: toNumber(source.value ?? source.amount ?? 0) };
}

function normalizeTag(input: unknown): TagRecord | null {
  const envelope = normalizeEnvelope(input);
  if (!envelope) return null;
  const source = envelope.value;
  const entity = String(source.entity ?? envelope.entity ?? "");
  if (!entity) return null;
  const tag = decodeTagKey(source.tagId ?? source.tag ?? source.key ?? source.id);
  const enabled = source.hasTag ?? source.value ?? true;
  if (!tag || !enabled) return null;
  return { entity, tag };
}

function normalizeProfile(input: unknown): AgentProfileRecord | null {
  const envelope = normalizeEnvelope(input);
  if (!envelope) return null;
  const source = envelope.value;
  const entity = String(source.entity ?? envelope.entity ?? "");
  if (!entity) return null;
  const name = String(source.name ?? shortAddress(entity));
  return { entity, name };
}

function subscribeComponent(component: LiveComponent | undefined, listener: (value: unknown) => void) {
  if (!component) return () => {};
  if (component.update$?.subscribe) {
    const subscription = component.update$.subscribe(listener);
    if (typeof subscription === "function") return subscription;
    return () => subscription.unsubscribe?.();
  }
  if (component.subscribe) {
    const subscription = component.subscribe(listener);
    if (typeof subscription === "function") return subscription;
    return () => subscription.unsubscribe?.();
  }
  return () => {};
}

function inferZoneName(components: VisualizationComponents, z: number) {
  return components.ZoneConfig.getAll().find((zone) => zone.zoneId === z)?.name ?? `Zone ${z}`;
}

function createLiveVisualizationContext(live: LiveContext): VisualizationContext {
  const eventStream = createEventStream();
  const components: VisualizationComponents = {
    Position: createStore<PositionRecord>([], (record) => record.entity),
    ZoneConfig: createStore<ZoneConfigRecord>([], (record) => String(record.zoneId)),
    Stat: createStore<StatRecord>([], (record) => `${record.entity}:${record.statKey}`),
    Tag: createStore<TagRecord>([], (record) => `${record.entity}:${record.tag}`),
    AgentProfile: createStore<AgentProfileRecord>([], (record) => record.entity),
  };

  const seenPositions = new Map<string, PositionRecord>();
  const unsubscribers: Array<() => void> = [];
  const sourceComponents = live.components ?? {};

  const seed = <T>(
    component: LiveComponent | undefined,
    normalizer: (value: unknown) => T | null,
    writer: (record: T) => void
  ) => {
    if (!component) return;
    for (const record of toIterable(component)) {
      const normalized = normalizer(record);
      if (normalized) writer(normalized);
    }
    unsubscribers.push(
      subscribeComponent(component, (update) => {
        const normalized = normalizer(update);
        if (normalized) writer(normalized);
      })
    );
  };

  seed(sourceComponents.ZoneConfig as LiveComponent, normalizeZone, (record) => {
    components.ZoneConfig.upsert(record);
  });

  seed(sourceComponents.AgentProfile as LiveComponent, normalizeProfile, (record) => {
    components.AgentProfile.upsert(record);
  });

  seed(sourceComponents.Tag as LiveComponent, normalizeTag, (record) => {
    components.Tag.upsert(record);
  });

  seed(sourceComponents.Stat as LiveComponent, normalizeStat, (record) => {
    components.Stat.upsert(record);
  });

  seed(sourceComponents.Position as LiveComponent, normalizePosition, (record) => {
    const previous = seenPositions.get(record.entity);
    seenPositions.set(record.entity, record);
    components.Position.upsert(record);

    const timestamp = new Date().toLocaleTimeString("en-US", { hour12: false });
    if (!previous) {
      eventStream.push({
        type: "spawned",
        timestamp,
        entity: record.entity,
        zoneName: inferZoneName(components, record.z),
        message: `${shortAddress(record.entity)} spawned in ${inferZoneName(components, record.z)}.`,
      });
      return;
    }

    if (previous.x !== record.x || previous.y !== record.y || previous.z !== record.z) {
      eventStream.push({
        type: "action",
        timestamp,
        entity: record.entity,
        action: "move",
        message: `${shortAddress(record.entity)} moved to (${record.x}, ${record.y}, z:${record.z}).`,
      });
    }
  });

  return {
    network: {
      label: live.network?.label ?? "Live MUD RECS Feed",
      source: "mud",
      worldAddress: live.network?.worldAddress,
      status: "connected",
    },
    components,
    eventStream,
    cleanup: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    },
  };
}

export async function createVisualizationContext(): Promise<VisualizationContext> {
  if (window.__CYBER_OASIS_VISUALIZATION__) {
    return window.__CYBER_OASIS_VISUALIZATION__;
  }

  if (isPrototypeLiveConfig()) {
    return createPrototypeVisualizationContext();
  }

  const live = window.__CYBER_OASIS_MUD__;
  if (live?.components?.Position) {
    return createLiveVisualizationContext(live);
  }

  const fallback = createMockVisualizationContext();
  fallback.eventStream.push({
    type: "action",
    timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
    entity: "system",
    action: "fallback",
    message: "Live MUD RECS not found. Observer is using mock telemetry.",
  });
  return fallback;
}
