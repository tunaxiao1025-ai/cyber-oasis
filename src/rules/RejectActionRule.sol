// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { IZoneRule } from "../interfaces/IZoneRule.sol";

contract RejectActionRule is IZoneRule {
  bytes32 public immutable blockedAction;
  bytes private rejectionReason;

  constructor(bytes32 _blockedAction, bytes memory _rejectionReason) {
    blockedAction = _blockedAction;
    rejectionReason = _rejectionReason;
  }

  function validateAction(
    bytes32 actionName,
    bytes32,
    bytes32,
    bytes calldata
  ) external view override returns (bool allowed, bytes memory reason) {
    if (actionName == blockedAction) {
      return (false, rejectionReason);
    }

    return (true, bytes(""));
  }
}
