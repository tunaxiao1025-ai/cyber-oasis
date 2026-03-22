import { defineWorld } from "@latticexyz/world";

export default defineWorld({
  namespace: "cyberoasis",
  enums: {},
  tables: {
    Position: {
      keySchema: {
        entity: "bytes32",
      },
      schema: {
        x: "int32",
        y: "int32",
        z: "int32",
      },
    },
    ZoneConfig: {
      keySchema: {
        zoneId: "uint32",
      },
      schema: {
        name: "string",
        isSafeZone: "bool",
        energyCostMultiplier: "uint32",
        ruleContract: "address",
      },
    },
    Stat: {
      keySchema: {
        entity: "bytes32",
        statKey: "bytes32",
      },
      schema: {
        value: "uint256",
      },
    },
    Tag: {
      keySchema: {
        entity: "bytes32",
        tagId: "bytes32",
      },
      schema: {
        hasTag: "bool",
      },
    },
    ActionRegistry: {
      keySchema: {
        actionName: "bytes32",
      },
      schema: {
        systemAddress: "address",
        isEnabled: "bool",
      },
    },
  },
});
