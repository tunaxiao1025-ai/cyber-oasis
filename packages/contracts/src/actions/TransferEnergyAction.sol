// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { IActionSystem } from "../interfaces/IActionSystem.sol";
import { CyberOasisConstants } from "../lib/CyberOasisConstants.sol";
import { CyberOasisStore } from "../storage/CyberOasisStore.sol";
import { RouterOnlyAction } from "./RouterOnlyAction.sol";

contract TransferEnergyAction is RouterOnlyAction, IActionSystem {
  struct TransferPayload {
    uint256 amount;
  }

  error InvalidTransferZone(int32 zoneId);
  error TransferForbiddenInSafeZone(int32 zoneId);

  event EnergyTransferred(bytes32 indexed actor, bytes32 indexed target, uint256 amount);

  constructor(address _world, address _router) RouterOnlyAction(_world, _router) {}

  function execute(
    bytes32 actor,
    bytes32 target,
    bytes memory payload
  ) external override onlyRouter returns (bool success, bytes memory result) {
    TransferPayload memory transferData = abi.decode(payload, (TransferPayload));
    CyberOasisStore.PositionData memory actorPosition = _store().getPosition(actor);
    CyberOasisStore.PositionData memory targetPosition = _store().getPosition(target);

    require(actorPosition.z == targetPosition.z, "cross-zone transfer disabled");
    if (actorPosition.z < 0) revert InvalidTransferZone(actorPosition.z);

    CyberOasisStore.ZoneConfigData memory zone = _store().getZoneConfig(uint32(uint32(int32(actorPosition.z))));
    if (zone.isSafeZone) {
      revert TransferForbiddenInSafeZone(actorPosition.z);
    }

    _consumeStat(actor, CyberOasisConstants.STAT_ENERGY, transferData.amount);
    _addStat(target, CyberOasisConstants.STAT_ENERGY, transferData.amount);

    emit EnergyTransferred(actor, target, transferData.amount);
    return (true, abi.encode(transferData.amount));
  }
}
