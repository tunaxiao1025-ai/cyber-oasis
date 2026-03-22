// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

library CyberOasisConstants {
  bytes32 internal constant TAG_AGENT = keccak256("TAG_AGENT");
  bytes32 internal constant TAG_ZONE_ADMIN = keccak256("TAG_ZONE_ADMIN");

  bytes32 internal constant STAT_ENERGY = keccak256("STAT_ENERGY");
  bytes32 internal constant STAT_HEALTH = keccak256("STAT_HEALTH");
  bytes32 internal constant STAT_SKILL = keccak256("STAT_SKILL");

  bytes32 internal constant ACTION_MOVE = keccak256("ACTION_MOVE");
  bytes32 internal constant ACTION_TRANSFER_ENERGY = keccak256("ACTION_TRANSFER_ENERGY");
  bytes32 internal constant ACTION_SET_TAG = keccak256("ACTION_SET_TAG");
}
