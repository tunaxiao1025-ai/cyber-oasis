// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

interface IZoneRule {
  function validateAction(
    bytes32 actionName,
    bytes32 actor,
    bytes32 target,
    bytes calldata payload
  ) external view returns (bool allowed, bytes memory reason);
}
