export const liveSource = import.meta.env.VITE_LIVE_SOURCE ?? "mock";
export const chainId = Number(import.meta.env.VITE_CHAIN_ID ?? import.meta.env.CHAIN_ID ?? 31337);
export const worldAddress = import.meta.env.VITE_WORLD_ADDRESS ?? import.meta.env.WORLD_ADDRESS ?? "";
export const startBlock = BigInt(import.meta.env.VITE_START_BLOCK ?? import.meta.env.START_BLOCK ?? 0);
export const rpcUrl = import.meta.env.VITE_RPC_URL ?? import.meta.env.RPC_URL ?? "http://127.0.0.1:8545";
export const storeAddress = import.meta.env.VITE_STORE_ADDRESS ?? "";
export const routerAddress = import.meta.env.VITE_ROUTER_ADDRESS ?? "";

export function hasLiveWorldConfig() {
  return Boolean(worldAddress) && worldAddress !== "0x0000000000000000000000000000000000000000";
}

export function isMudLiveConfig() {
  return liveSource === "mud" && hasLiveWorldConfig();
}

export function isPrototypeLiveConfig() {
  return liveSource === "prototype" && Boolean(storeAddress) && Boolean(routerAddress);
}
