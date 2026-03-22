import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import {
  deployFixture,
  actor,
  target,
  zeroEntity,
  actionMove,
  actionTransferEnergy,
  statEnergy,
  coder,
} from "../helpers/fixture.js";
import hre from "hardhat";

const { ethers } = hre;

describe("Cyber-OASIS Integration: Failure Paths", function () {
  it("blocks transfers in safe zones", async function () {
    const { router, adminSystem, admin, transferSystem } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, 2);
    await adminSystem.connect(admin).setPosition(target, 1, 0, 2);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 9);

    const transferPayload = coder.encode(["tuple(uint256 amount)"], [[4]]);
    await expect(router.dispatch(actionTransferEnergy, actor, target, transferPayload))
      .to.be.revertedWithCustomError(transferSystem, "TransferForbiddenInSafeZone")
      .withArgs(2);
  });

  it("rejects actions for actors missing a valid zone", async function () {
    const { router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, -1);

    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[1, 0, 0]]);
    await expect(router.dispatch(actionMove, actor, zeroEntity, movePayload))
      .to.be.revertedWithCustomError(router, "ActorMissingZone")
      .withArgs(actor);
  });

  it("rejects movement when the actor lacks enough energy", async function () {
    const { router, adminSystem, admin, moveSystem } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 1);

    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[1, 1, 0]]);
    await expect(router.dispatch(actionMove, actor, zeroEntity, movePayload))
      .to.be.revertedWithCustomError(moveSystem, "InsufficientStat")
      .withArgs(actor, statEnergy, 4, 1);
  });

  it("rejects disabled actions", async function () {
    const { router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setAction(actionMove, ethers.ZeroAddress, false);
    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);

    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[1, 0, 0]]);
    await expect(router.dispatch(actionMove, actor, zeroEntity, movePayload)).to.be.revertedWith("action disabled");
  });

  it("rejects cross-zone internal transfers", async function () {
    const { router, adminSystem, admin } = await loadFixture(deployFixture);

    await adminSystem.connect(admin).setPosition(actor, 0, 0, 1);
    await adminSystem.connect(admin).setPosition(target, 1, 0, 2);
    await adminSystem.connect(admin).setStat(actor, statEnergy, 10);

    const transferPayload = coder.encode(["tuple(uint256 amount)"], [[2]]);
    await expect(router.dispatch(actionTransferEnergy, actor, target, transferPayload)).to.be.revertedWith(
      "cross-zone transfer disabled"
    );
  });
});
