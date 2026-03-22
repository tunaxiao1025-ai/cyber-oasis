import { keccak256, stringToHex } from "viem";

const tagAgent = keccak256(stringToHex("TAG_AGENT")).toLowerCase();
const tagPlayer = keccak256(stringToHex("TAG_PLAYER")).toLowerCase();
const tagItem = keccak256(stringToHex("TAG_ITEM")).toLowerCase();
const statEnergy = keccak256(stringToHex("STAT_ENERGY")).toLowerCase();
const statHealth = keccak256(stringToHex("STAT_HEALTH")).toLowerCase();

export function decodeTagKey(value: unknown) {
  if (typeof value !== "string") return null;
  const normalized = value.toLowerCase();
  if (normalized === tagAgent || normalized === tagPlayer || normalized.includes("player")) return "Player";
  if (normalized === tagItem || normalized.includes("item")) return "Item";
  return null;
}

export function decodeStatKey(value: unknown) {
  if (typeof value !== "string") return null;
  const normalized = value.toLowerCase();
  if (normalized === statEnergy || normalized.includes("energy")) return "energy";
  if (normalized === statHealth || normalized.includes("health")) return "health";
  return null;
}

export function shortAddress(value: string) {
  if (value.length < 10) return value;
  return `${value.slice(0, 6)}..${value.slice(-4)}`;
}
