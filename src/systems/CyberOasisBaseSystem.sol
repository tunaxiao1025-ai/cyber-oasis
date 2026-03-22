// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { System } from "./System.sol";
import { IZoneRule } from "../interfaces/IZoneRule.sol";
import { CyberOasisStore } from "../storage/CyberOasisStore.sol";

abstract contract CyberOasisBaseSystem is System {
  error ActorMissingZone(bytes32 actor);
  error ActionBlocked(bytes32 actionName, bytes reason);
  error InsufficientStat(bytes32 actor, bytes32 statKey, uint256 required, uint256 currentValue);

  constructor(address _world) System(_world) {}

  function _store() internal view returns (CyberOasisStore) {
    return CyberOasisStore(world);
  }

  function _consumeStat(bytes32 entity, bytes32 statKey, uint256 amount) internal {
    uint256 currentValue = _store().getStat(entity, statKey);
    if (currentValue < amount) {
      revert InsufficientStat(entity, statKey, amount, currentValue);
    }
    _store().setStat(entity, statKey, currentValue - amount);
  }

  function _addStat(bytes32 entity, bytes32 statKey, uint256 amount) internal {
    _store().setStat(entity, statKey, _store().getStat(entity, statKey) + amount);
  }

  function _setStat(bytes32 entity, bytes32 statKey, uint256 value) internal {
    _store().setStat(entity, statKey, value);
  }

  function _setTag(bytes32 entity, bytes32 tagId, bool hasTag) internal {
    _store().setTag(entity, tagId, hasTag);
  }

  function _requireEnabledAction(bytes32 actionName) internal view returns (address systemAddress) {
    CyberOasisStore.ActionRegistryData memory action = _store().getAction(actionName);
    require(action.isEnabled, "action disabled");
    require(action.systemAddress != address(0), "action missing");
    return action.systemAddress;
  }

  function _enforceZoneRule(
    bytes32 actionName,
    bytes32 actor,
    bytes32 target,
    bytes calldata payload
  ) internal view {
    CyberOasisStore.PositionData memory position = _store().getPosition(actor);
    if (position.z < 0) revert ActorMissingZone(actor);

    CyberOasisStore.ZoneConfigData memory zone = _store().getZoneConfig(uint32(uint32(int32(position.z))));
    if (zone.ruleContract == address(0)) {
      return;
    }

    (bool allowed, bytes memory reason) = IZoneRule(zone.ruleContract).validateAction(actionName, actor, target, payload);
    if (!allowed) {
      revert ActionBlocked(actionName, reason);
    }
  }
}
