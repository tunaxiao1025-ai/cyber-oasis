import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { PhaserGame } from "./PhaserGame";
import { createVisualizationContext } from "./mud/createVisualizationContext";
import type { VisualizationContext } from "./types";
import { EventLog } from "./ui/EventLog";
import { ObserverHud } from "./ui/ObserverHud";
import { TopBar } from "./ui/TopBar";

export function App() {
  const [context, setContext] = useState<VisualizationContext | null>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    createVisualizationContext().then((nextContext) => {
      if (cancelled) {
        nextContext.cleanup?.();
        return;
      }

      cleanup = nextContext.cleanup;
      setContext(nextContext);
      if (nextContext.network.source === "mud") {
        toast.success(`Connected to live MUD RECS${nextContext.network.worldAddress ? `: ${nextContext.network.worldAddress}` : ""}`);
      } else {
        toast.info("Live MUD RECS not found. Mock observer feed is active.");
      }
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  if (!context) {
    return <div className="loading-screen">Initializing Cyber-OASIS observer...</div>;
  }

  return (
    <div className="app-shell">
      <div className="viewport-shell">
        <TopBar network={context.network} />
        <PhaserGame
          network={context.network}
          components={context.components}
          eventStream={context.eventStream}
        />
        <ObserverHud network={context.network} components={context.components} />
      </div>
      <EventLog eventStream={context.eventStream} network={context.network} />
    </div>
  );
}
