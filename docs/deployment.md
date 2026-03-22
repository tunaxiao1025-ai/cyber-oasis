# Deployment Wiring

Cyber-OASIS uses a single shared state contract and multiple pluggable systems.

## Deployment order

1. Deploy `CyberOasisStore(owner)`.
2. Deploy `RouterSystem(storeAddress)`.
3. Deploy `AdminSystem(storeAddress, adminAddress)`.
4. Deploy each action system with the same store address and the router address:
   - `MoveSystem(storeAddress, routerAddress)`
   - `TransferEnergySystem(storeAddress, routerAddress)`
   - `SetTagSystem(storeAddress, routerAddress)`
5. Optionally deploy one or more zone rule contracts such as `DefaultZoneRule`.

## Authorization setup

The store is the canonical ECS state holder, so writers must be explicitly authorized:

1. Call `CyberOasisStore.setWriter(adminSystem, true)`.
2. Call `CyberOasisStore.setWriter(routerSystem, true)` only if you later extend the router to write directly.
3. Call `CyberOasisStore.setWriter(moveSystem, true)`.
4. Call `CyberOasisStore.setWriter(transferEnergySystem, true)`.
5. Call `CyberOasisStore.setWriter(setTagSystem, true)`.

## Action registry setup

Register strategy handlers through `AdminSystem.setAction(...)`:

- `keccak256("ACTION_MOVE") => moveSystem`
- `keccak256("ACTION_TRANSFER_ENERGY") => transferEnergySystem`
- `keccak256("ACTION_SET_TAG") => setTagSystem`

## Bootstrapping example

1. Configure zones with `AdminSystem.configureZone(...)`.
2. Seed an agent position with `AdminSystem.setPosition(...)`.
3. Seed internal stats such as `STAT_ENERGY` with `AdminSystem.setStat(...)`.
4. Mark agents using `AdminSystem.setTag(...)`.
5. Send agent interactions through `RouterSystem.dispatch(...)`.

## Notes

- External agents should call only `RouterSystem`.
- Direct calls to action systems are rejected unless the caller is the router.
- There is no real-value token layer in this design; all exchanges are localized internal state updates.
