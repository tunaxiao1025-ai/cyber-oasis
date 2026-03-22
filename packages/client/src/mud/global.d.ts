import type { VisualizationContext } from "../types";

declare global {
  interface Window {
    __CYBER_OASIS_MUD__?: {
      network?: {
        label?: string;
        worldAddress?: string;
      };
      components?: Record<string, unknown>;
    };
    __CYBER_OASIS_VISUALIZATION__?: VisualizationContext;
  }
}

export {};
