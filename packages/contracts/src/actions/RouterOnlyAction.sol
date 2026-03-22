// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

import { CyberOasisBaseSystem } from "../systems/CyberOasisBaseSystem.sol";

abstract contract RouterOnlyAction is CyberOasisBaseSystem {
  error NotRouter(address caller);

  address public immutable router;

  constructor(address _world, address _router) CyberOasisBaseSystem(_world) {
    router = _router;
  }

  modifier onlyRouter() {
    if (msg.sender != router) revert NotRouter(msg.sender);
    _;
  }
}
