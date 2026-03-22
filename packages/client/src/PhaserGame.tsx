import { useEffect, useRef } from "react";
import type { EventStream, VisualizationComponents, VisualizationNetwork } from "./types";

type PhaserGameProps = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
  eventStream: EventStream;
};

export function PhaserGame({ network, components, eventStream }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<import("phaser").Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    let cancelled = false;

    const bootGame = async () => {
      const [{ default: Phaser }, { MainScene }] = await Promise.all([import("phaser"), import("./phaser/MainScene")]);
      if (cancelled || !containerRef.current || gameRef.current) return;

      const scene = new MainScene({ network, components, eventStream });
      gameRef.current = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        backgroundColor: "#070b16",
        scale: {
          mode: Phaser.Scale.RESIZE,
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        },
        scene: [scene],
        render: {
          antialias: true,
          pixelArt: false,
          powerPreference: "high-performance",
        },
      });
    };

    void bootGame();

    return () => {
      cancelled = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, [components, eventStream, network]);

  return <div ref={containerRef} className="phaser-host" />;
}
