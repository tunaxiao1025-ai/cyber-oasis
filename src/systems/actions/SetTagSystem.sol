// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { IActionSystem } from "../../interfaces/IActionSystem.sol";
import { RouterOnlySystem } from "./RouterOnlySystem.sol";

contract SetTagSystem is RouterOnlySystem, IActionSystem {
  struct SetTagPayload {
    bytes32 tagId;
    bool hasTag;
  }

  event TagUpdated(bytes32 indexed actor, bytes32 indexed target, bytes32 indexed tagId, bool hasTag);

  constructor(address _world, address _router) RouterOnlySystem(_world, _router) {}

  function execute(
    bytes32 actor,
    bytes32 target,
    bytes memory payload
  ) external override onlyRouter returns (bool success, bytes memory result) {
    SetTagPayload memory tagData = abi.decode(payload, (SetTagPayload));
    bytes32 subject = target == bytes32(0) ? actor : target;

    _setTag(subject, tagData.tagId, tagData.hasTag);

    emit TagUpdated(actor, subject, tagData.tagId, tagData.hasTag);
    return (true, abi.encode(subject, tagData.tagId, tagData.hasTag));
  }
}
