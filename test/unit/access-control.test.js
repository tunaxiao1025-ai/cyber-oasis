import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import { deployFixture, actor, statEnergy, zeroEntity, coder } from "../helpers/fixture.js";

describe("Cyber-OASIS Unit: Access Control", function () {
  it("only owner can authorize store writers", async function () {
    const { store, outsider } = await loadFixture(deployFixture);

    await expect(store.connect(outsider).setWriter(outsider.address, true))
      .to.be.revertedWithCustomError(store, "NotOwner")
      .withArgs(outsider.address);
  });

  it("rejects writes from unauthorized callers", async function () {
    const { store, outsider } = await loadFixture(deployFixture);

    await expect(store.connect(outsider).setStat(actor, statEnergy, 99))
      .to.be.revertedWithCustomError(store, "NotAuthorizedWriter")
      .withArgs(outsider.address);
  });

  it("restricts admin operations to the configured admin", async function () {
    const { adminSystem, outsider } = await loadFixture(deployFixture);

    await expect(adminSystem.connect(outsider).setStat(actor, statEnergy, 100))
      .to.be.revertedWithCustomError(adminSystem, "NotAdmin")
      .withArgs(outsider.address);
  });

  it("rejects direct calls to router-only action systems", async function () {
    const { moveSystem, outsider } = await loadFixture(deployFixture);
    const movePayload = coder.encode(["tuple(int32 dx,int32 dy,int32 dz)"], [[1, 0, 0]]);

    await expect(moveSystem.connect(outsider).execute(actor, zeroEntity, movePayload))
      .to.be.revertedWithCustomError(moveSystem, "NotRouter")
      .withArgs(outsider.address);
  });
});
