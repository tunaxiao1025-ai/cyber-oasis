// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { CyberOasisBaseSystem } from "./CyberOasisBaseSystem.sol";
import { IActionSystem } from "../interfaces/IActionSystem.sol";
import { CyberOasisStore } from "../storage/CyberOasisStore.sol";

contract RouterSystem is CyberOasisBaseSystem {
  event ActionRouted(
    bytes32 indexed actionName,
    bytes32 indexed actor,
    bytes32 indexed target,
    address systemAddress,
    bool success,
    bytes result
  );

  constructor(address _world) CyberOasisBaseSystem(_world) {}

  function dispatch(
    bytes32 actionName,
    bytes32 actor,
    bytes32 target,
    bytes calldata payload
  ) external returns (bool success, bytes memory result) {
    _enforceZoneRule(actionName, actor, target, payload);

    CyberOasisStore.ActionRegistryData memory action = _store().getAction(actionName);
    require(action.isEnabled, "action disabled");
    require(action.systemAddress != address(0), "action missing");

    (success, result) = IActionSystem(action.systemAddress).execute(actor, target, payload);
    require(success, "action failed");

    emit ActionRouted(actionName, actor, target, action.systemAddress, success, result);
  }
}
