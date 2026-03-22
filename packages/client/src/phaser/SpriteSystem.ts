import Phaser from "phaser";
import type {
  AgentProfileRecord,
  EventStream,
  PositionRecord,
  StatRecord,
  TagKind,
  TagRecord,
  VisualizationComponents,
} from "../types";

type SpriteBundle = {
  entity: string;
  tag: TagKind;
  container: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Arc | Phaser.GameObjects.Rectangle;
  glow: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  statBarBg: Phaser.GameObjects.Rectangle;
  statBar: Phaser.GameObjects.Rectangle;
};

const TILE_SIZE = 32;
const GRID_SIZE = 50;

export class SpriteSystem {
  private readonly scene: Phaser.Scene;
  private readonly components: VisualizationComponents;
  private readonly eventStream: EventStream;
  private readonly sprites = new Map<string, SpriteBundle>();
  private readonly positions = new Map<string, PositionRecord>();
  private readonly tags = new Map<string, TagRecord>();
  private readonly stats = new Map<string, Map<string, number>>();
  private readonly profiles = new Map<string, AgentProfileRecord>();
  private readonly unsubscribers: Array<() => void> = [];

  constructor(scene: Phaser.Scene, components: VisualizationComponents, eventStream: EventStream) {
    this.scene = scene;
    this.components = components;
    this.eventStream = eventStream;
  }

  start() {
    this.unsubscribers.push(
      this.components.Position.subscribe((records) => {
        records.forEach((record) => {
          this.syncPosition(record);
        });
      }),
      this.components.Tag.subscribe((records) => {
        this.tags.clear();
        records.forEach((record) => {
          this.tags.set(record.entity, record);
        });
        this.refreshAll();
      }),
      this.components.Stat.subscribe((records) => {
        this.stats.clear();
        records.forEach((record) => {
          const statMap = this.stats.get(record.entity) ?? new Map<string, number>();
          statMap.set(record.statKey, record.value);
          this.stats.set(record.entity, statMap);
        });
        this.refreshAll();
      }),
      this.components.AgentProfile.subscribe((records) => {
        this.profiles.clear();
        records.forEach((record) => {
          this.profiles.set(record.entity, record);
        });
        this.refreshAll();
      }),
      this.eventStream.subscribe((events) => {
        const latest = events[0];
        if (!latest || latest.type !== "action") return;
        this.showActionBubble(latest.entity, latest.action);
      })
    );
  }

  destroy() {
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.sprites.forEach((bundle) => bundle.container.destroy(true));
    this.sprites.clear();
  }

  private refreshAll() {
    this.positions.forEach((record) => {
      const bundle = this.ensureSprite(record.entity, this.tags.get(record.entity)?.tag ?? "Item");
      this.updateAppearance(bundle);
    });
  }

  private syncPosition(position: PositionRecord) {
    const existing = this.positions.get(position.entity);
    this.positions.set(position.entity, position);

    const bundle = this.ensureSprite(position.entity, this.tags.get(position.entity)?.tag ?? "Item");
    this.updateAppearance(bundle);

    const pixel = this.toPixels(position);
    if (!existing) {
      bundle.container.setPosition(pixel.x, pixel.y);
      this.eventStream.push({
        type: "spawned",
        timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
        entity: position.entity,
        zoneName: `Zone ${position.z}`,
        message: `${this.displayName(position.entity)} (${position.entity}) spawned in Zone ${position.z}.`,
      });
      return;
    }

    this.scene.tweens.add({
      targets: bundle.container,
      x: pixel.x,
      y: pixel.y,
      duration: 300,
      ease: "Sine.easeInOut",
    });
  }

  private ensureSprite(entity: string, tag: TagKind) {
    const existing = this.sprites.get(entity);
    if (existing) return existing;

    const glow = this.scene.add.circle(0, 0, tag === "Player" ? 18 : 10, 0x63f3ff, tag === "Player" ? 0.2 : 0.12);
    const body =
      tag === "Player"
        ? this.scene.add.circle(0, 0, 11, 0x7ef9ff, 1)
        : this.scene.add.rectangle(0, 0, 14, 14, 0xffd166, 1);
    const label = this.scene.add.text(0, -28, entity, {
      fontFamily: "Courier New",
      fontSize: "11px",
      color: "#e6fbff",
      stroke: "#09121f",
      strokeThickness: 4,
      align: "center",
    }).setOrigin(0.5);
    const statBarBg = this.scene.add.rectangle(0, -12, 40, 6, 0x102136, 0.95);
    const statBar = this.scene.add.rectangle(-20, -12, 40, 6, 0x4fffb0, 1).setOrigin(0, 0.5);

    const container = this.scene.add.container(0, 0, [glow, body, label, statBarBg, statBar]);
    container.setDepth(10);

    this.scene.tweens.add({
      targets: glow,
      alpha: { from: glow.alpha, to: tag === "Player" ? 0.32 : 0.16 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    const bundle: SpriteBundle = {
      entity,
      tag,
      container,
      body,
      glow,
      label,
      statBarBg,
      statBar,
    };
    this.sprites.set(entity, bundle);
    return bundle;
  }

  private updateAppearance(bundle: SpriteBundle) {
    const tag = this.tags.get(bundle.entity)?.tag ?? bundle.tag;
    const statMap = this.stats.get(bundle.entity);
    const health = statMap?.get("health") ?? 60;
    const energy = statMap?.get("energy") ?? 50;
    const profile = this.profiles.get(bundle.entity);

    bundle.label.setText(`${profile?.name ?? bundle.entity}\nE ${energy}  H ${health}`);
    const ratio = Phaser.Math.Clamp(energy / 100, 0, 1);
    bundle.statBar.width = Math.max(4, 40 * ratio);

    if (bundle.body instanceof Phaser.GameObjects.Arc && tag === "Player") {
      bundle.body.setFillStyle(0x7ef9ff, 1);
      bundle.glow.setFillStyle(0x63f3ff, 0.18);
    } else if (bundle.body instanceof Phaser.GameObjects.Rectangle && tag === "Item") {
      bundle.body.setFillStyle(0xffd166, 1);
      bundle.glow.setFillStyle(0xffcf5a, 0.12);
    }
  }

  private showActionBubble(entity: string, message: string) {
    const bundle = this.sprites.get(entity);
    if (!bundle) return;

    const bubble = this.scene.add
      .text(bundle.container.x, bundle.container.y - 56, `* ${message} *`, {
        fontFamily: "Courier New",
        fontSize: "12px",
        color: "#fff2c9",
        backgroundColor: "#09121fcc",
        padding: { left: 8, right: 8, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.scene.tweens.add({
      targets: bubble,
      y: bubble.y - 20,
      alpha: 0,
      duration: 1200,
      ease: "Quad.easeOut",
      onComplete: () => bubble.destroy(),
    });
  }

  private displayName(entity: string) {
    return this.profiles.get(entity)?.name ?? entity;
  }

  private toPixels(position: PositionRecord) {
    return {
      x: (position.z * GRID_SIZE + position.x) * TILE_SIZE + TILE_SIZE / 2,
      y: position.y * TILE_SIZE + TILE_SIZE / 2,
    };
  }
}
