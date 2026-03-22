import { defineWorld } from "@latticexyz/world";

export default defineWorld({
  namespace: "cyberoasis",
  excludeSystems: ["CyberOasisBaseSystem"],
  enums: {},
  tables: {
    Position: {
      key: ["entity"],
      schema: {
        entity: "bytes32",
        x: "int32",
        y: "int32",
        z: "int32",
      },
    },
    ZoneConfig: {
      key: ["zoneId"],
      schema: {
        zoneId: "uint32",
        isSafeZone: "bool",
        energyCostMultiplier: "uint32",
        ruleContract: "address",
        name: "string",
      },
    },
    Stat: {
      key: ["entity", "statKey"],
      schema: {
        entity: "bytes32",
        statKey: "bytes32",
        value: "uint256",
      },
    },
    Tag: {
      key: ["entity", "tagId"],
      schema: {
        entity: "bytes32",
        tagId: "bytes32",
        hasTag: "bool",
      },
    },
    ActionRegistry: {
      key: ["actionName"],
      schema: {
        actionName: "bytes32",
        systemAddress: "address",
        isEnabled: "bool",
      },
    },
  },
});
