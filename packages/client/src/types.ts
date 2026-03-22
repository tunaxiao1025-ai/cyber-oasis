export type EntityId = string;

export type PositionRecord = {
  entity: EntityId;
  x: number;
  y: number;
  z: number;
};

export type ZoneConfigRecord = {
  zoneId: number;
  name: string;
  isSafeZone: boolean;
  energyCostMultiplier: number;
  ruleContract: string;
};

export type StatKey = "energy" | "health";

export type StatRecord = {
  entity: EntityId;
  statKey: StatKey;
  value: number;
};

export type TagKind = "Player" | "Item";

export type TagRecord = {
  entity: EntityId;
  tag: TagKind;
};

export type AgentProfileRecord = {
  entity: EntityId;
  name: string;
};

export type VisualizationEvent =
  | {
      type: "spawned";
      timestamp: string;
      entity: EntityId;
      zoneName: string;
      message: string;
    }
  | {
      type: "action";
      timestamp: string;
      entity: EntityId;
      action: string;
      message: string;
    };

export type MutableStore<T> = {
  getAll(): T[];
  upsert(record: T): void;
  subscribe(listener: (records: T[]) => void): () => void;
};

export type VisualizationComponents = {
  Position: MutableStore<PositionRecord>;
  ZoneConfig: MutableStore<ZoneConfigRecord>;
  Stat: MutableStore<StatRecord>;
  Tag: MutableStore<TagRecord>;
  AgentProfile: MutableStore<AgentProfileRecord>;
};

export type VisualizationNetwork = {
  label: string;
  source: "mock" | "mud" | "prototype";
  worldAddress?: string;
  status: "connected" | "fallback";
};

export type EventStream = {
  getAll(): VisualizationEvent[];
  push(event: VisualizationEvent): void;
  subscribe(listener: (events: VisualizationEvent[]) => void): () => void;
};

export type VisualizationContext = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
  eventStream: EventStream;
  cleanup?: () => void;
};
