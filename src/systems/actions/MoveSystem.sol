// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { IActionSystem } from "../../interfaces/IActionSystem.sol";
import { CyberOasisConstants } from "../../lib/CyberOasisConstants.sol";
import { CyberOasisStore } from "../../storage/CyberOasisStore.sol";
import { RouterOnlySystem } from "./RouterOnlySystem.sol";

contract MoveSystem is RouterOnlySystem, IActionSystem {
  struct MovePayload {
    int32 dx;
    int32 dy;
    int32 dz;
  }

  error InvalidZone(int32 zoneId);

  event AgentMoved(bytes32 indexed actor, int32 x, int32 y, int32 z, uint256 energySpent);

  constructor(address _world, address _router) RouterOnlySystem(_world, _router) {}

  function execute(
    bytes32 actor,
    bytes32,
    bytes memory payload
  ) external override onlyRouter returns (bool success, bytes memory result) {
    MovePayload memory moveData = abi.decode(payload, (MovePayload));
    CyberOasisStore.PositionData memory current = _store().getPosition(actor);

    int32 nextX = current.x + moveData.dx;
    int32 nextY = current.y + moveData.dy;
    int32 nextZ = current.z + moveData.dz;
    if (nextZ < 0) revert InvalidZone(nextZ);

    uint32 zoneId = uint32(uint32(int32(nextZ)));
    CyberOasisStore.ZoneConfigData memory zone = _store().getZoneConfig(zoneId);
    uint256 multiplier = zone.energyCostMultiplier == 0 ? 1 : zone.energyCostMultiplier;
    uint256 distance = _abs(moveData.dx) + _abs(moveData.dy) + _abs(moveData.dz);
    uint256 energySpent = distance * multiplier;

    _consumeStat(actor, CyberOasisConstants.STAT_ENERGY, energySpent);
    _store().setPosition(actor, nextX, nextY, nextZ);

    emit AgentMoved(actor, nextX, nextY, nextZ, energySpent);
    return (true, abi.encode(nextX, nextY, nextZ, energySpent));
  }

  function _abs(int32 value) internal pure returns (uint256) {
    int256 signedValue = int256(value);
    return uint256(signedValue >= 0 ? signedValue : -signedValue);
  }
}
