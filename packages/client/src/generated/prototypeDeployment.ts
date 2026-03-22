export type PrototypeDeployment = {
  chainId: number;
  rpcUrl: string;
  startBlock: number;
  contracts: {
    store: `0x${string}` | "";
    router: `0x${string}` | "";
    adminSystem: `0x${string}` | "";
    moveAction: `0x${string}` | "";
    transferEnergyAction: `0x${string}` | "";
    setTagAction: `0x${string}` | "";
  };
  trackedEntities: Array<{
    entity: `0x${string}`;
    name: string;
  }>;
  zones: number[];
};

export const prototypeDeployment: PrototypeDeployment = {
  "chainId": 31337,
  "rpcUrl": "http://127.0.0.1:8545",
  "startBlock": 58,
  "contracts": {
    "store": "0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e",
    "router": "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0",
    "adminSystem": "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82",
    "moveAction": "0x9A676e781A523b5d0C0e43731313A708CB607508",
    "transferEnergyAction": "0x0B306BF915C4d645ff596e518fAf3F9669b97016",
    "setTagAction": "0x959922bE3CAee4b8Cd9a407cc3ac1C251C2007B1"
  },
  "trackedEntities": [
    {
      "entity": "0x6167656e742d616c696365000000000000000000000000000000000000000000",
      "name": "Agent Alice"
    },
    {
      "entity": "0x6167656e742d626f620000000000000000000000000000000000000000000000",
      "name": "Agent Bob"
    },
    {
      "entity": "0x6167656e742d6369706865720000000000000000000000000000000000000000",
      "name": "Agent Cipher"
    }
  ],
  "zones": [
    0,
    1,
    2
  ]
};
