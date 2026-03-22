import Phaser from "phaser";
import { useEffect, useRef } from "react";
import { MainScene } from "./phaser/MainScene";
import type { EventStream, VisualizationComponents, VisualizationNetwork } from "./types";

type PhaserGameProps = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
  eventStream: EventStream;
};

export function PhaserGame({ network, components, eventStream }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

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
      },
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, [components, eventStream, network]);

  return <div ref={containerRef} className="phaser-host" />;
}
