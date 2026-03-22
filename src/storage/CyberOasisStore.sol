// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21;

contract CyberOasisStore {
  error NotOwner(address caller);
  error NotAuthorizedWriter(address caller);

  struct PositionData {
    int32 x;
    int32 y;
    int32 z;
  }

  struct ZoneConfigData {
    string name;
    bool isSafeZone;
    uint32 energyCostMultiplier;
    address ruleContract;
  }

  struct ActionRegistryData {
    address systemAddress;
    bool isEnabled;
  }

  mapping(bytes32 entity => PositionData data) internal positions;
  mapping(uint32 zoneId => ZoneConfigData data) internal zoneConfigs;
  mapping(bytes32 entity => mapping(bytes32 statKey => uint256 value)) internal stats;
  mapping(bytes32 entity => mapping(bytes32 tagId => bool hasTag)) internal tags;
  mapping(bytes32 actionName => ActionRegistryData data) internal actionRegistry;
  mapping(address account => bool allowed) public authorizedWriters;

  address public immutable owner;

  constructor(address _owner) {
    owner = _owner;
    authorizedWriters[_owner] = true;
  }

  modifier onlyOwner() {
    if (msg.sender != owner) revert NotOwner(msg.sender);
    _;
  }

  modifier onlyAuthorizedWriter() {
    if (!authorizedWriters[msg.sender]) revert NotAuthorizedWriter(msg.sender);
    _;
  }

  function setWriter(address account, bool allowed) external onlyOwner {
    authorizedWriters[account] = allowed;
  }

  function getPosition(bytes32 entity) external view returns (PositionData memory) {
    return positions[entity];
  }

  function setPosition(bytes32 entity, int32 x, int32 y, int32 z) external onlyAuthorizedWriter {
    positions[entity] = PositionData({ x: x, y: y, z: z });
  }

  function getZoneConfig(uint32 zoneId) external view returns (ZoneConfigData memory) {
    return zoneConfigs[zoneId];
  }

  function setZoneConfig(
    uint32 zoneId,
    string calldata name,
    bool isSafeZone,
    uint32 energyCostMultiplier,
    address ruleContract
  ) external onlyAuthorizedWriter {
    zoneConfigs[zoneId] = ZoneConfigData({
      name: name,
      isSafeZone: isSafeZone,
      energyCostMultiplier: energyCostMultiplier,
      ruleContract: ruleContract
    });
  }

  function getStat(bytes32 entity, bytes32 statKey) external view returns (uint256) {
    return stats[entity][statKey];
  }

  function setStat(bytes32 entity, bytes32 statKey, uint256 value) external onlyAuthorizedWriter {
    stats[entity][statKey] = value;
  }

  function getTag(bytes32 entity, bytes32 tagId) external view returns (bool) {
    return tags[entity][tagId];
  }

  function setTag(bytes32 entity, bytes32 tagId, bool hasTag) external onlyAuthorizedWriter {
    tags[entity][tagId] = hasTag;
  }

  function getAction(bytes32 actionName) external view returns (ActionRegistryData memory) {
    return actionRegistry[actionName];
  }

  function setAction(bytes32 actionName, address systemAddress, bool isEnabled) external onlyAuthorizedWriter {
    actionRegistry[actionName] = ActionRegistryData({ systemAddress: systemAddress, isEnabled: isEnabled });
  }
}
