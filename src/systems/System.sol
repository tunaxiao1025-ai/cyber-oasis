// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

contract System {
  address public immutable world;

  constructor(address _world) {
    world = _world;
  }
}
