import Phaser from "phaser";
import { SpriteSystem } from "./SpriteSystem";
import type { EventStream, VisualizationComponents, VisualizationNetwork, ZoneConfigRecord } from "../types";

const GRID_SIZE = 50;
const TILE_SIZE = 32;
const ZONE_COUNT = 3;

const zonePalette: Record<number, { background: number; grid: number; accent: number }> = {
  0: { background: 0x081322, grid: 0x6d7cff, accent: 0xcf6eff },
  1: { background: 0x1a0d0d, grid: 0xff6b35, accent: 0xffb067 },
  2: { background: 0x19140a, grid: 0xf2c14e, accent: 0xffef9f },
};

type SceneDeps = {
  network: VisualizationNetwork;
  components: VisualizationComponents;
  eventStream: EventStream;
};

export class MainScene extends Phaser.Scene {
  private readonly deps: SceneDeps;
  private spriteSystem?: SpriteSystem;
  private zoneConfigs: ZoneConfigRecord[] = [];
  private worldLayer?: Phaser.GameObjects.Graphics;
  private dragOrigin?: Phaser.Math.Vector2;
  private cameraOrigin?: Phaser.Math.Vector2;

  constructor(deps: SceneDeps) {
    super("MainScene");
    this.deps = deps;
  }

  create() {
    this.cameras.main.setBackgroundColor("#050816");
    this.cameras.main.centerOn((GRID_SIZE * TILE_SIZE * ZONE_COUNT) / 2, (GRID_SIZE * TILE_SIZE) / 2);
    this.cameras.main.setZoom(0.82);

    this.worldLayer = this.add.graphics();
    this.drawWorld();
    this.installCameraControls();
    this.installHeader();

    this.deps.components.ZoneConfig.subscribe((records) => {
      this.zoneConfigs = records;
      this.drawWorld();
    });

    this.spriteSystem = new SpriteSystem(this, this.deps.components, this.deps.eventStream);
    this.spriteSystem.start();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shutdown();
    });

    this.scale.on("resize", (gameSize: Phaser.Structs.Size) => {
      this.cameras.main.setSize(gameSize.width, gameSize.height);
    });
  }

  shutdown() {
    this.spriteSystem?.destroy();
  }

  private installHeader() {
    const header = this.add.text(18, 78, `${this.deps.network.label}  |  Phaser Observer Layer`, {
      fontFamily: "Courier New",
      fontSize: "14px",
      color: "#cae7ff",
      stroke: "#08111d",
      strokeThickness: 4,
    });
    header.setScrollFactor(0);
    header.setDepth(100);
  }

  private installCameraControls() {
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _go: unknown, _dx: number, dy: number) => {
      const nextZoom = Phaser.Math.Clamp(this.cameras.main.zoom - dy * 0.001, 0.4, 2.4);
      this.cameras.main.setZoom(nextZoom);
    });

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.rightButtonDown() && !pointer.leftButtonDown()) return;
      this.dragOrigin = new Phaser.Math.Vector2(pointer.x, pointer.y);
      this.cameraOrigin = new Phaser.Math.Vector2(this.cameras.main.scrollX, this.cameras.main.scrollY);
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!this.dragOrigin || !this.cameraOrigin || !pointer.isDown) return;
      const dx = (pointer.x - this.dragOrigin.x) / this.cameras.main.zoom;
      const dy = (pointer.y - this.dragOrigin.y) / this.cameras.main.zoom;
      this.cameras.main.setScroll(this.cameraOrigin.x - dx, this.cameraOrigin.y - dy);
    });

    this.input.on("pointerup", () => {
      this.dragOrigin = undefined;
      this.cameraOrigin = undefined;
    });
  }

  private drawWorld() {
    if (!this.worldLayer) return;

    this.worldLayer.clear();
    this.children.list
      .filter((child) => child instanceof Phaser.GameObjects.Text && child.getData("zoneLabel"))
      .forEach((child) => child.destroy());

    for (let z = 0; z < ZONE_COUNT; z += 1) {
      const palette = zonePalette[z];
      const offsetX = z * GRID_SIZE * TILE_SIZE;

      this.worldLayer.fillStyle(palette.background, 0.92);
      this.worldLayer.fillRect(offsetX, 0, GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);
      this.worldLayer.fillStyle(palette.accent, 0.025);
      this.worldLayer.fillRect(offsetX, 0, GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);

      for (let x = 0; x <= GRID_SIZE; x += 1) {
        const px = offsetX + x * TILE_SIZE;
        this.worldLayer.lineStyle(x % 5 === 0 ? 2 : 1, palette.grid, x % 5 === 0 ? 0.55 : 0.25);
        this.worldLayer.lineBetween(px, 0, px, GRID_SIZE * TILE_SIZE);
      }

      for (let y = 0; y <= GRID_SIZE; y += 1) {
        const py = y * TILE_SIZE;
        this.worldLayer.lineStyle(y % 5 === 0 ? 2 : 1, palette.accent, y % 5 === 0 ? 0.4 : 0.16);
        this.worldLayer.lineBetween(offsetX, py, offsetX + GRID_SIZE * TILE_SIZE, py);
      }

      this.worldLayer.lineStyle(3, palette.accent, 0.42);
      this.worldLayer.strokeRect(offsetX + 2, 2, GRID_SIZE * TILE_SIZE - 4, GRID_SIZE * TILE_SIZE - 4);

      if (z < ZONE_COUNT - 1) {
        this.worldLayer.lineStyle(6, 0xffffff, 0.06);
        this.worldLayer.lineBetween(offsetX + GRID_SIZE * TILE_SIZE, 0, offsetX + GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);
      }

      const zone = this.zoneConfigs.find((record) => record.zoneId === z);
      this.add
        .text(offsetX + 28, 26, zone?.name ?? `Zone ${z}`, {
          fontFamily: "Courier New",
          fontSize: "18px",
          color: "#f5fbff",
        })
        .setData("zoneLabel", true)
        .setDepth(3);

      this.add
        .text(offsetX + 28, 50, `z=${z}  ${zone?.isSafeZone ? "safe" : "contested"}  x${zone?.energyCostMultiplier ?? 1}`, {
          fontFamily: "Courier New",
          fontSize: "12px",
          color: "#c7d8ea",
        })
        .setData("zoneLabel", true)
        .setDepth(3);
    }
  }
}
