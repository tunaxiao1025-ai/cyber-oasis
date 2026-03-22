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
  "startBlock": 29,
  "contracts": {
    "store": "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    "router": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    "adminSystem": "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    "moveAction": "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
    "transferEnergyAction": "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9",
    "setTagAction": "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707"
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
