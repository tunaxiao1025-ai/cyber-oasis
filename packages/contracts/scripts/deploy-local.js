import fs from "node:fs";
import path from "node:path";
import hre from "hardhat";

const { ethers, network } = hre;

const actionMove = ethers.keccak256(ethers.toUtf8Bytes("ACTION_MOVE"));
const actionTransferEnergy = ethers.keccak256(ethers.toUtf8Bytes("ACTION_TRANSFER_ENERGY"));
const actionSetTag = ethers.keccak256(ethers.toUtf8Bytes("ACTION_SET_TAG"));
const statEnergy = ethers.keccak256(ethers.toUtf8Bytes("STAT_ENERGY"));
const statHealth = ethers.keccak256(ethers.toUtf8Bytes("STAT_HEALTH"));
const tagAgent = ethers.keccak256(ethers.toUtf8Bytes("TAG_AGENT"));

const trackedAgents = [
  {
    entity: ethers.encodeBytes32String("agent-alice"),
    name: "Agent Alice",
    position: { x: 10, y: 16, z: 0 },
    energy: 88,
    health: 72,
  },
  {
    entity: ethers.encodeBytes32String("agent-bob"),
    name: "Agent Bob",
    position: { x: 62, y: 12, z: 1 },
    energy: 74,
    health: 83,
  },
  {
    entity: ethers.encodeBytes32String("agent-cipher"),
    name: "Agent Cipher",
    position: { x: 108, y: 18, z: 2 },
    energy: 96,
    health: 67,
  },
];

const zones = [
  { zoneId: 0, name: "Neon Hub", isSafeZone: false, energyCostMultiplier: 1 },
  { zoneId: 1, name: "Hacker Grid", isSafeZone: false, energyCostMultiplier: 2 },
  { zoneId: 2, name: "Bounty Guild", isSafeZone: true, energyCostMultiplier: 1 },
];

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function writeText(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, value);
}

async function main() {
  const [owner, admin] = await ethers.getSigners();

  const store = await ethers.deployContract("CyberOasisStore", [owner.address]);
  await store.waitForDeployment();

  const router = await ethers.deployContract("RouterSystem", [await store.getAddress()]);
  const adminSystem = await ethers.deployContract("AdminSystem", [await store.getAddress(), admin.address]);
  const moveAction = await ethers.deployContract("MoveAction", [await store.getAddress(), await router.getAddress()]);
  const transferEnergyAction = await ethers.deployContract("TransferEnergyAction", [
    await store.getAddress(),
    await router.getAddress(),
  ]);
  const setTagAction = await ethers.deployContract("SetTagAction", [await store.getAddress(), await router.getAddress()]);
  const defaultZoneRule = await ethers.deployContract("DefaultZoneRule");

  await Promise.all([
    router.waitForDeployment(),
    adminSystem.waitForDeployment(),
    moveAction.waitForDeployment(),
    transferEnergyAction.waitForDeployment(),
    setTagAction.waitForDeployment(),
    defaultZoneRule.waitForDeployment(),
  ]);

  await (await store.setWriter(await adminSystem.getAddress(), true)).wait();
  await (await store.setWriter(await moveAction.getAddress(), true)).wait();
  await (await store.setWriter(await transferEnergyAction.getAddress(), true)).wait();
  await (await store.setWriter(await setTagAction.getAddress(), true)).wait();

  for (const zone of zones) {
    await (
      await adminSystem
        .connect(admin)
        .configureZone(zone.zoneId, zone.name, zone.isSafeZone, zone.energyCostMultiplier, await defaultZoneRule.getAddress())
    ).wait();
  }

  await (await adminSystem.connect(admin).setAction(actionMove, await moveAction.getAddress(), true)).wait();
  await (
    await adminSystem.connect(admin).setAction(actionTransferEnergy, await transferEnergyAction.getAddress(), true)
  ).wait();
  await (await adminSystem.connect(admin).setAction(actionSetTag, await setTagAction.getAddress(), true)).wait();

  for (const agent of trackedAgents) {
    await (
      await adminSystem
        .connect(admin)
        .setPosition(agent.entity, agent.position.x, agent.position.y, agent.position.z)
    ).wait();
    await (await adminSystem.connect(admin).setStat(agent.entity, statEnergy, agent.energy)).wait();
    await (await adminSystem.connect(admin).setStat(agent.entity, statHealth, agent.health)).wait();
    await (await adminSystem.connect(admin).setTag(agent.entity, tagAgent, true)).wait();
  }

  const startBlock = await ethers.provider.getBlockNumber();
  const chainId = Number(network.config.chainId ?? 31337);
  const manifest = {
    chainId,
    rpcUrl: "http://127.0.0.1:8545",
    startBlock,
    contracts: {
      store: await store.getAddress(),
      router: await router.getAddress(),
      adminSystem: await adminSystem.getAddress(),
      moveAction: await moveAction.getAddress(),
      transferEnergyAction: await transferEnergyAction.getAddress(),
      setTagAction: await setTagAction.getAddress(),
    },
    trackedEntities: trackedAgents.map(({ entity, name }) => ({ entity, name })),
    zones: zones.map(({ zoneId }) => zoneId),
  };

  writeJson(path.resolve("worlds.json"), {
    [chainId]: {
      address: manifest.contracts.store,
      router: manifest.contracts.router,
    },
  });

  writeJson(path.resolve("deployments/local/latest.json"), manifest);

  const clientGeneratedPath = path.resolve("../client/src/generated/prototypeDeployment.ts");
  const clientEnvPath = path.resolve("../client/.env.local");
  writeText(
    clientGeneratedPath,
    `export type PrototypeDeployment = {
  chainId: number;
  rpcUrl: string;
  startBlock: number;
  contracts: {
    store: \`0x\${string}\` | "";
    router: \`0x\${string}\` | "";
    adminSystem: \`0x\${string}\` | "";
    moveAction: \`0x\${string}\` | "";
    transferEnergyAction: \`0x\${string}\` | "";
    setTagAction: \`0x\${string}\` | "";
  };
  trackedEntities: Array<{
    entity: \`0x\${string}\`;
    name: string;
  }>;
  zones: number[];
};

export const prototypeDeployment: PrototypeDeployment = ${JSON.stringify(manifest, null, 2)};\n`
  );

  writeText(
    clientEnvPath,
    `VITE_LIVE_SOURCE=prototype
VITE_CHAIN_ID=${manifest.chainId}
VITE_RPC_URL=${manifest.rpcUrl}
VITE_STORE_ADDRESS=${manifest.contracts.store}
VITE_ROUTER_ADDRESS=${manifest.contracts.router}
VITE_START_BLOCK=${manifest.startBlock}
`
  );

  console.log("Cyber-OASIS local deployment completed:");
  console.log(JSON.stringify(manifest, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
