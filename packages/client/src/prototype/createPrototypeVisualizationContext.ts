import { createPublicClient, http, keccak256, parseAbi, toHex } from "viem";
import { createEventStream } from "../lib/createEventStream";
import { createStore } from "../lib/createStore";
import { chainId, rpcUrl, routerAddress, storeAddress } from "../common";
import { prototypeDeployment } from "../generated/prototypeDeployment";
import type {
  AgentProfileRecord,
  PositionRecord,
  StatRecord,
  TagRecord,
  VisualizationContext,
  VisualizationEvent,
  ZoneConfigRecord,
} from "../types";

const storeAbi = parseAbi([
  "function getPosition(bytes32 entity) view returns ((int32 x, int32 y, int32 z))",
  "function getZoneConfig(uint32 zoneId) view returns ((string name, bool isSafeZone, uint32 energyCostMultiplier, address ruleContract))",
  "function getStat(bytes32 entity, bytes32 statKey) view returns (uint256)",
  "function getTag(bytes32 entity, bytes32 tagId) view returns (bool)",
]);

const routerAbi = parseAbi([
  "event ActionRouted(bytes32 indexed actionName, bytes32 indexed actor, bytes32 indexed target, address systemAddress, bool success, bytes result)",
]);

const actionLabels: Record<string, string> = {
  [keccak256(toHex("ACTION_MOVE"))]: "move",
  [keccak256(toHex("ACTION_TRANSFER_ENERGY"))]: "transfer",
  [keccak256(toHex("ACTION_SET_TAG"))]: "tag",
};

const statKeys = {
  energy: keccak256(toHex("STAT_ENERGY")),
  health: keccak256(toHex("STAT_HEALTH")),
};

const tagKeys = {
  agent: keccak256(toHex("TAG_AGENT")),
};

function timestamp() {
  return new Date().toLocaleTimeString("en-US", { hour12: false });
}

export async function createPrototypeVisualizationContext(): Promise<VisualizationContext> {
  const resolvedStoreAddress = (storeAddress || prototypeDeployment.contracts.store) as `0x${string}` | undefined;
  const resolvedRouterAddress = (routerAddress || prototypeDeployment.contracts.router) as `0x${string}` | undefined;
  const deployment = {
    chainId,
    rpcUrl,
    startBlock: prototypeDeployment.startBlock,
    contracts: {
      ...prototypeDeployment.contracts,
      store: resolvedStoreAddress,
      router: resolvedRouterAddress,
    },
    trackedEntities: prototypeDeployment.trackedEntities,
    zones: prototypeDeployment.zones,
  };

  const client = createPublicClient({
    transport: http(deployment.rpcUrl),
  });

  const Position = createStore<PositionRecord>([], (record) => record.entity);
  const ZoneConfig = createStore<ZoneConfigRecord>([], (record) => String(record.zoneId));
  const Stat = createStore<StatRecord>([], (record) => `${record.entity}:${record.statKey}`);
  const Tag = createStore<TagRecord>([], (record) => `${record.entity}:${record.tag}`);
  const AgentProfile = createStore<AgentProfileRecord>([], (record) => record.entity);
  const eventStream = createEventStream();
  const previousPositions = new Map<string, PositionRecord>();

  deployment.trackedEntities.forEach((entity) => {
    AgentProfile.upsert({ entity: entity.entity, name: entity.name });
  });

  const sync = async () => {
    const store = deployment.contracts.store;
    if (!store) return;

    const zoneReads = deployment.zones.map(async (zoneId) => {
      const zone = await client.readContract({
        address: store,
        abi: storeAbi,
        functionName: "getZoneConfig",
        args: [zoneId],
      });

      ZoneConfig.upsert({
        zoneId,
        name: zone.name || `Zone ${zoneId}`,
        isSafeZone: zone.isSafeZone,
        energyCostMultiplier: Number(zone.energyCostMultiplier),
        ruleContract: zone.ruleContract,
      });
    });

    const entityReads = deployment.trackedEntities.map(async ({ entity }) => {
      const [position, energy, health, isAgent] = await Promise.all([
        client.readContract({
          address: store,
          abi: storeAbi,
          functionName: "getPosition",
          args: [entity],
        }),
        client.readContract({
          address: store,
          abi: storeAbi,
          functionName: "getStat",
          args: [entity, statKeys.energy],
        }),
        client.readContract({
          address: store,
          abi: storeAbi,
          functionName: "getStat",
          args: [entity, statKeys.health],
        }),
        client.readContract({
          address: store,
          abi: storeAbi,
          functionName: "getTag",
          args: [entity, tagKeys.agent],
        }),
      ]);

      const nextPosition: PositionRecord = {
        entity,
        x: Number(position.x),
        y: Number(position.y),
        z: Number(position.z),
      };
      const previous = previousPositions.get(entity);
      previousPositions.set(entity, nextPosition);
      Position.upsert(nextPosition);

      Stat.upsert({ entity, statKey: "energy", value: Number(energy) });
      Stat.upsert({ entity, statKey: "health", value: Number(health) });
      Tag.upsert({ entity, tag: isAgent ? "Player" : "Item" });

      if (!previous) {
        eventStream.push({
          type: "spawned",
          timestamp: timestamp(),
          entity,
          zoneName: `Zone ${nextPosition.z}`,
          message: `${entity} synchronized from deployed Cyber-OASIS.`,
        });
        return;
      }

      if (previous.x !== nextPosition.x || previous.y !== nextPosition.y || previous.z !== nextPosition.z) {
        eventStream.push({
          type: "action",
          timestamp: timestamp(),
          entity,
          action: "move",
          message: `${entity} moved to (${nextPosition.x}, ${nextPosition.y}, z:${nextPosition.z}).`,
        });
      }
    });

    await Promise.all([...zoneReads, ...entityReads]);
  };

  await sync();

  const stopWatching = deployment.contracts.router
    ? client.watchContractEvent({
      address: deployment.contracts.router,
      abi: routerAbi,
      eventName: "ActionRouted",
      pollingInterval: 1500,
      onLogs: (logs) => {
        logs.forEach((log) => {
          const actor = log.args.actor;
          if (!actor) return;
          const actionName = log.args.actionName ? actionLabels[log.args.actionName] ?? "action" : "action";
          eventStream.push({
            type: "action",
            timestamp: timestamp(),
            entity: actor,
            action: actionName,
            message: `${actor} executed ${actionName} on the deployed city.`,
          });
        });
        void sync();
      },
    })
    : undefined;

  const interval = window.setInterval(() => {
    void sync();
  }, 2500);

  return {
    network: {
      label: "Cyber-OASIS Live Chain",
      source: "prototype",
      worldAddress: deployment.contracts.store,
      status: "connected",
    },
    components: {
      Position,
      ZoneConfig,
      Stat,
      Tag,
      AgentProfile,
    },
    eventStream,
    cleanup: () => {
      window.clearInterval(interval);
      stopWatching?.();
    },
  };
}
