import { Suspense, lazy, startTransition, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { createVisualizationContext } from "./mud/createVisualizationContext";
import type { VisualizationContext } from "./types";
import { EventLog } from "./ui/EventLog";
import { ObserverHud } from "./ui/ObserverHud";
import { TopBar } from "./ui/TopBar";

const PhaserGame = lazy(async () => {
  const module = await import("./PhaserGame");
  return { default: module.PhaserGame };
});

export function App() {
  const [context, setContext] = useState<VisualizationContext | null>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const load = () => {
      createVisualizationContext().then((nextContext) => {
        if (cancelled) {
          nextContext.cleanup?.();
          return;
        }

        cleanup = nextContext.cleanup;
        startTransition(() => {
          setContext(nextContext);
        });
        if (nextContext.network.source === "mud") {
          toast.success(`Connected to live MUD RECS${nextContext.network.worldAddress ? `: ${nextContext.network.worldAddress}` : ""}`);
        } else {
          toast.info("Live MUD RECS not found. Mock observer feed is active.");
        }
      });
    };

    load();
    const onReady = () => load();
    window.addEventListener("cyber:oasis:mud-ready", onReady);

    return () => {
      cancelled = true;
      window.removeEventListener("cyber:oasis:mud-ready", onReady);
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
        <Suspense fallback={<div className="phaser-loading">Streaming observer viewport...</div>}>
          <PhaserGame
            network={context.network}
            components={context.components}
            eventStream={context.eventStream}
          />
        </Suspense>
        <ObserverHud network={context.network} components={context.components} />
      </div>
      <EventLog eventStream={context.eventStream} network={context.network} />
    </div>
  );
}
