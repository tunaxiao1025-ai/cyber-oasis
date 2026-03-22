export const chainId = Number(import.meta.env.VITE_CHAIN_ID ?? import.meta.env.CHAIN_ID ?? 31337);
export const worldAddress = import.meta.env.VITE_WORLD_ADDRESS ?? import.meta.env.WORLD_ADDRESS ?? "";
export const startBlock = BigInt(import.meta.env.VITE_START_BLOCK ?? import.meta.env.START_BLOCK ?? 0);

export function hasLiveWorldConfig() {
  return Boolean(worldAddress) && worldAddress !== "0x0000000000000000000000000000000000000000";
}
