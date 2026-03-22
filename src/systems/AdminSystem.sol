// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { CyberOasisBaseSystem } from "./CyberOasisBaseSystem.sol";

contract AdminSystem is CyberOasisBaseSystem {
  error NotAdmin(address caller);

  address public immutable admin;

  modifier onlyAdmin() {
    if (msg.sender != admin) revert NotAdmin(msg.sender);
    _;
  }

  constructor(address _world, address _admin) CyberOasisBaseSystem(_world) {
    admin = _admin;
  }

  function configureZone(
    uint32 zoneId,
    string calldata name,
    bool isSafeZone,
    uint32 energyCostMultiplier,
    address ruleContract
  ) external onlyAdmin {
    _store().setZoneConfig(zoneId, name, isSafeZone, energyCostMultiplier, ruleContract);
  }

  function setPosition(bytes32 entity, int32 x, int32 y, int32 z) external onlyAdmin {
    _store().setPosition(entity, x, y, z);
  }

  function setAction(bytes32 actionName, address systemAddress, bool isEnabled) external onlyAdmin {
    _store().setAction(actionName, systemAddress, isEnabled);
  }

  function setStat(bytes32 entity, bytes32 statKey, uint256 value) external onlyAdmin {
    _setStat(entity, statKey, value);
  }

  function setTag(bytes32 entity, bytes32 tagId, bool hasTag) external onlyAdmin {
    _setTag(entity, tagId, hasTag);
  }
}
