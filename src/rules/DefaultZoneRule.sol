// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { IZoneRule } from "../interfaces/IZoneRule.sol";

contract DefaultZoneRule is IZoneRule {
  function validateAction(
    bytes32,
    bytes32,
    bytes32,
    bytes calldata
  ) external pure override returns (bool allowed, bytes memory reason) {
    return (true, bytes(""));
  }
}
