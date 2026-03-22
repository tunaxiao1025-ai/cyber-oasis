// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

interface IActionSystem {
  function execute(
    bytes32 actor,
    bytes32 target,
    bytes memory payload
  ) external returns (bool success, bytes memory result);
}
