import { useEffect } from "react";
import mudConfig from "contracts/mud.config";
import { useRecords } from "@latticexyz/stash/react";
import { hasLiveWorldConfig, worldAddress } from "../common";
import { decodeStatKey, decodeTagKey, shortAddress } from "./knownKeys";
import { ensureLiveBridgeContext, hasSeenEntity, markSeenEntity, pushLiveEvent } from "./liveBridge";
import { stash } from "./stash";

type LooseRecord = Record<string, unknown>;
type LooseRecords = readonly LooseRecord[];

function toNumber(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string") return Number(value);
  return 0;
}

export function MUDRegistrar() {
  const tables = mudConfig.tables as Record<string, unknown>;
  const positions = useRecords({ stash, table: tables.cyberoasis__Position as never });
  const zones = useRecords({ stash, table: tables.cyberoasis__ZoneConfig as never });
  const stats = useRecords({ stash, table: tables.cyberoasis__Stat as never });
  const tags = useRecords({ stash, table: tables.cyberoasis__Tag as never });

  useEffect(() => {
    if (!hasLiveWorldConfig()) return;

    const context = ensureLiveBridgeContext({
      label: "Cyber-OASIS Live World",
      source: "mud",
      worldAddress,
      status: "connected",
    });

    for (const zone of zones as unknown as LooseRecords) {
      const zoneId = toNumber(zone.zoneId ?? zone.key ?? 0);
      context.components.ZoneConfig.upsert({
        zoneId,
        name: String(zone.name ?? `Zone ${zoneId}`),
        isSafeZone: Boolean(zone.isSafeZone),
        energyCostMultiplier: toNumber(zone.energyCostMultiplier ?? 1),
        ruleContract: String(zone.ruleContract ?? "0x0"),
      });
    }

    for (const tag of tags as unknown as LooseRecords) {
      const entity = String(tag.entity ?? "");
      const decoded = decodeTagKey(tag.tagId ?? tag.tag ?? tag.key);
      if (!entity || !decoded || tag.hasTag === false) continue;
      context.components.Tag.upsert({ entity, tag: decoded });
    }

    for (const stat of stats as unknown as LooseRecords) {
      const entity = String(stat.entity ?? "");
      const statKey = decodeStatKey(stat.statKey ?? stat.key);
      if (!entity || !statKey) continue;
      context.components.Stat.upsert({
        entity,
        statKey,
        value: toNumber(stat.value ?? 0),
      });
    }

    for (const position of positions as unknown as LooseRecords) {
      const entity = String(position.entity ?? "");
      if (!entity) continue;

      context.components.Position.upsert({
        entity,
        x: toNumber(position.x),
        y: toNumber(position.y),
        z: toNumber(position.z),
      });
      context.components.AgentProfile.upsert({
        entity,
        name: shortAddress(entity),
      });

      if (!hasSeenEntity(entity)) {
        markSeenEntity(entity);
        pushLiveEvent({
          type: "spawned",
          timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
          entity,
          zoneName: `Zone ${toNumber(position.z)}`,
          message: `${shortAddress(entity)} synced from live world.`,
        });
      }
    }

    window.dispatchEvent(new CustomEvent("cyber:oasis:mud-ready"));
  }, [positions, zones, stats, tags]);

  return null;
}
