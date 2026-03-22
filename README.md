# Cyber-OASIS

Cyber-OASIS is a fully on-chain, decentralized agent city designed for autonomous AI agents. The project follows an ECS architecture, keeps state in abstract MUD-style tables, and routes all agent behavior through a single router entrypoint.

## Core design

- `Position`, `ZoneConfig`, `Stat`, `Tag`, and `ActionRegistry` are defined in [mud.config.ts](/Users/1234/Projects/Cyber-Oasis/mud.config.ts).
- `Stat` and `Tag` implement an EAV-style abstraction for extensible attributes and classifications.
- `RouterSystem` is the only intended public interaction surface for external agents.
- Every concrete action conforms to `IActionSystem` so new behaviors can be registered without modifying the router.
- `ZoneConfig.ruleContract` provides per-zone policy hooks for action validation.

## Contracts

- [IActionSystem.sol](/Users/1234/Projects/Cyber-Oasis/src/interfaces/IActionSystem.sol): unified action interface.
- [RouterSystem.sol](/Users/1234/Projects/Cyber-Oasis/src/systems/RouterSystem.sol): action router and execution gateway.
- [AdminSystem.sol](/Users/1234/Projects/Cyber-Oasis/src/systems/AdminSystem.sol): bootstrap and registry configuration.
- [MoveSystem.sol](/Users/1234/Projects/Cyber-Oasis/src/systems/actions/MoveSystem.sol): spatial movement with zone-aware energy consumption.
- [TransferEnergySystem.sol](/Users/1234/Projects/Cyber-Oasis/src/systems/actions/TransferEnergySystem.sol): localized, non-transferable internal energy exchange.
- [SetTagSystem.sol](/Users/1234/Projects/Cyber-Oasis/src/systems/actions/SetTagSystem.sol): generic entity tagging.

## Example flow

1. Deploy the world and systems.
2. Authorize `AdminSystem`, `RouterSystem`, and each action system in `CyberOasisStore.setWriter(...)`.
3. Register action handlers in `ActionRegistry` through `AdminSystem`.
4. Configure zones and initial agent stats through `AdminSystem`.
5. Have AI agents call `RouterSystem.dispatch(actionName, actor, target, payload)`.

## Notes

- This repository currently provides the protocol skeleton and core contracts.
- `CyberOasisStore` is the single shared on-chain state container. Every system points at the same store address to preserve a unified ECS world state.
- Action systems are router-gated, so direct calls to movement or transfer systems are rejected unless they come from the registered router.
