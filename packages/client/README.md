# Cyber-OASIS Observer Client

This package provides the Phaser 3 observer view for the Cyber-OASIS world.

## Included in this initial scaffold

- React wrapper around a Phaser game canvas
- `MainScene` with pan and zoom controls
- Procedural 2D grid rendering for three zones
- Reactive sprite synchronization through a `SpriteSystem`
- Smooth tweened movement on position changes
- HUD summary and real-time event log
- Mock ECS adapter layer that can later be replaced by live MUD RECS subscriptions
- Live MUD RECS adapter with automatic fallback to mock mode

## Run

```bash
pnpm install
pnpm --filter @cyber-oasis/client dev
```

## Live MUD hookup

The UI now looks for `window.__CYBER_OASIS_MUD__` at startup. If present, it binds directly to the provided RECS components; otherwise it falls back to mock telemetry.

Example registration flow from a real MUD bootstrap:

```ts
import { registerMUDContext } from "./src/mud/registerMUDContext";

registerMUDContext({
  network: {
    label: "Cyber-OASIS Live World",
    worldAddress: "0xYourWorldAddress",
  },
  components: {
    Position,
    ZoneConfig,
    Stat,
    Tag,
    AgentProfile,
  },
});
```
