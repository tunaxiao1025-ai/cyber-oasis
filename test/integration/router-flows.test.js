import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import {
  deployFixture,
  actor,
  target,
  outsiderEntity,
  zeroEntity,
  actionMove,
  actionTransferEnergy,
  actionSetTag,
  statEnergy,
  tagAgent,
  coder,
} from "../helpers/fixture.js";
import hre from "hardhat";

const { ethers } = hre;

describe("Cyber-OASIS Integration: Router Flows", function () {
  it("routes movement, spends energy, and updates position", async function () {
    const { store, router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 20);

    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[2, -1, 0]]);
    await expect(router.dispatch(actionMove, actor, zeroEntity, movePayload)).to.emit(router, "ActionRouted");

    const position = await store.getPosition(actor);
    const energy = await store.getStat(actor, statEnergy);

    expect(position.x).to.equal(2);
    expect(position.y).to.equal(-1);
    expect(position.z).to.equal(1);
    expect(energy).to.equal(14n);
  });

  it("routes localized internal energy transfer inside a non-safe zone", async function () {
    const { store, router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);
    await adminSystem.connect(admin).setPosition(target, 1, 0, 1);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 9);
    await adminSystem.connect(admin).setStat(target, statEnergy, 1);

    const transferPayload = coder.encode(["tuple(uint256 amount)"], [[4]]);
    await router.dispatch(actionTransferEnergy, actor, target, transferPayload);

    expect(await store.getStat(actor, statEnergy)).to.equal(5n);
    expect(await store.getStat(target, statEnergy)).to.equal(5n);
  });

  it("falls back to actor when set-tag target is zero", async function () {
    const { store, router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 5, 5, 1);

    const tagPayload = coder.encode(["tuple(bytes32 tagId,bool hasTag)"], [[tagAgent, true]]);
    await router.dispatch(actionSetTag, actor, zeroEntity, tagPayload);

    expect(await store.getTag(actor, tagAgent)).to.equal(true);
  });

  it("can tag another target entity via the router", async function () {
    const { router, store, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 5, 5, 1);
    await adminSystem.connect(admin).setPosition(outsiderEntity, 4, 4, 1);

    const tagPayload = coder.encode(["tuple(bytes32 tagId,bool hasTag)"], [[tagAgent, true]]);
    await router.dispatch(actionSetTag, actor, outsiderEntity, tagPayload);

    expect(await store.getTag(outsiderEntity, tagAgent)).to.equal(true);
  });

  it("blocks actions through zone rules before action execution", async function () {
    const { router, adminSystem, admin, rejectMoveRule, store } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).configureZone(1, "Firewall", false, 3, await rejectMoveRule.getAddress());
    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 20);

    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[1, 0, 0]]);
    await expect(router.dispatch(actionMove, actor, zeroEntity, movePayload))
      .to.be.revertedWithCustomError(router, "ActionBlocked")
      .withArgs(actionMove, ethers.toUtf8Bytes("MOVE_BLOCKED"));

    const position = await store.getPosition(actor);
    expect(position.x).to.equal(0);
    expect(await store.getStat(actor, statEnergy)).to.equal(20n);
  });
});
