# Test Case: Agent Move In Commons Zone

This case verifies the expected happy-path behavior for a Cyber-OASIS agent moving through a non-safe zone with energy consumption.

## Preconditions

- Zone `1` is configured as `Commons`
- `Commons.isSafeZone = false`
- `Commons.energyCostMultiplier = 2`
- `agent-alpha` starts at `(0, 0, 1)`
- `agent-alpha` starts with `20` energy
- `ACTION_MOVE` is registered to `MoveSystem`

## Input

- Router call:
  - `actionName = keccak256("ACTION_MOVE")`
  - `actor = bytes32("agent-alpha")`
  - `target = 0x0`
  - `payload = { dx: 2, dy: -1, dz: 0 }`

## Expected Result

- The router accepts the call
- `MoveSystem` executes successfully
- Manhattan distance is `3`
- Energy spent is `3 * 2 = 6`
- Final position becomes `(2, -1, 1)`
- Final energy becomes `14`
- `ActionRouted` event is emitted

## Visual Flow

```mermaid
flowchart LR
    A["AI Agent calls RouterSystem.dispatch"] --> B["Router checks ActionRegistry"]
    B --> C["Router loads actor zone from Store"]
    C --> D["Zone rule allows ACTION_MOVE"]
    D --> E["MoveSystem decodes payload dx=2, dy=-1, dz=0"]
    E --> F["Distance = 3"]
    F --> G["Energy cost = 3 x multiplier(2) = 6"]
    G --> H["Store updates energy: 20 -> 14"]
    H --> I["Store updates position: (0,0,1) -> (2,-1,1)"]
    I --> J["Router emits ActionRouted"]
```

## Corresponding Test

See [router-flows.test.js](/Users/1234/Projects/Cyber-Oasis/test/integration/router-flows.test.js).
