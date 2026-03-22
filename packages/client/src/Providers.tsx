import { ReactNode } from "react";
import { SyncProvider } from "@latticexyz/store-sync/react";
import { createSyncAdapter } from "@latticexyz/store-sync/internal";
import { hasLiveWorldConfig, chainId, startBlock, worldAddress } from "./common";
import { stash } from "./mud/stash";

type ProvidersProps = {
  children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  if (!hasLiveWorldConfig()) {
    return <>{children}</>;
  }

  return (
    <SyncProvider chainId={chainId} address={worldAddress as `0x${string}`} startBlock={startBlock} adapter={createSyncAdapter({ stash })}>
      {children}
    </SyncProvider>
  );
}
