import hre from "hardhat";

const { ethers } = hre;

export const actor = ethers.encodeBytes32String("agent-alpha");
export const target = ethers.encodeBytes32String("agent-beta");
export const outsiderEntity = ethers.encodeBytes32String("outsider");
export const zeroEntity = ethers.ZeroHash;

export const actionMove = ethers.keccak256(ethers.toUtf8Bytes("ACTION_MOVE"));
export const actionTransferEnergy = ethers.keccak256(ethers.toUtf8Bytes("ACTION_TRANSFER_ENERGY"));
export const actionSetTag = ethers.keccak256(ethers.toUtf8Bytes("ACTION_SET_TAG"));
export const statEnergy = ethers.keccak256(ethers.toUtf8Bytes("STAT_ENERGY"));
export const tagAgent = ethers.keccak256(ethers.toUtf8Bytes("TAG_AGENT"));

export const coder = ethers.AbiCoder.defaultAbiCoder();

export async function deployFixture() {
  const [owner, admin, outsider] = await ethers.getSigners();

  const store = await ethers.deployContract("CyberOasisStore", [owner.address]);
  const router = await ethers.deployContract("RouterSystem", [await store.getAddress()]);
  const adminSystem = await ethers.deployContract("AdminSystem", [await store.getAddress(), admin.address]);
  const moveSystem = await ethers.deployContract("MoveSystem", [await store.getAddress(), await router.getAddress()]);
  const transferSystem = await ethers.deployContract("TransferEnergySystem", [
    await store.getAddress(),
    await router.getAddress(),
  ]);
  const setTagSystem = await ethers.deployContract("SetTagSystem", [await store.getAddress(), await router.getAddress()]);
  const defaultRule = await ethers.deployContract("DefaultZoneRule");
  const rejectMoveRule = await ethers.deployContract("RejectActionRule", [
    actionMove,
    ethers.toUtf8Bytes("MOVE_BLOCKED"),
  ]);

  await store.setWriter(await adminSystem.getAddress(), true);
  await store.setWriter(await moveSystem.getAddress(), true);
  await store.setWriter(await transferSystem.getAddress(), true);
  await store.setWriter(await setTagSystem.getAddress(), true);

  await adminSystem.connect(admin).configureZone(1, "Commons", false, 2, await defaultRule.getAddress());
  await adminSystem.connect(admin).configureZone(2, "Sanctuary", true, 1, await defaultRule.getAddress());
  await adminSystem.connect(admin).setAction(actionMove, await moveSystem.getAddress(), true);
  await adminSystem.connect(admin).setAction(actionTransferEnergy, await transferSystem.getAddress(), true);
  await adminSystem.connect(admin).setAction(actionSetTag, await setTagSystem.getAddress(), true);

  return {
    owner,
    admin,
    outsider,
    store,
    router,
    adminSystem,
    moveSystem,
    transferSystem,
    setTagSystem,
    defaultRule,
    rejectMoveRule,
  };
}
