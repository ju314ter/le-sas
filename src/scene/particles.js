// ============================================================================
// Particules : vapeur (jets hydrauliques + volutes ambiantes), gouttes d'eau,
// confettis pixel de la victoire. Pool de sprites, zéro allocation par frame.
// ============================================================================
import * as THREE from 'three';
import { steamTexture } from '../art/textures.js';

const STEAM_POOL = 90;
const CONFETTI_POOL = 120;
const CONFETTI_COLORS = [0x33ff66, 0xffb347, 0x4fc3f7, 0xff6b9d, 0xfff176];

export class Particles {
  constructor() {
    this.group = new THREE.Group();
    this.time = 0;

    // --- vapeur ---
    const steamTx = steamTexture();
    this.steam = [];
    for (let i = 0; i < STEAM_POOL; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: steamTx, transparent: true, opacity: 0, depthWrite: false,
      }));
      sprite.visible = false;
      this.group.add(sprite);
      this.steam.push({ sprite, vel: new THREE.Vector3(), life: 0, maxLife: 1, size: 0.3 });
    }

    // --- gouttes ---
    this.drips = [];
    const dripGeo = new THREE.PlaneGeometry(0.02, 0.09);
    const dripMat = new THREE.MeshBasicMaterial({ color: 0x9fc8e8, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(dripGeo, dripMat);
      this.#resetDrip(mesh, true);
      this.group.add(mesh);
      this.drips.push(mesh);
    }

    // --- confettis ---
    this.confetti = [];
    const confGeo = new THREE.PlaneGeometry(0.05, 0.05);
    for (let i = 0; i < CONFETTI_POOL; i++) {
      const mesh = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], side: THREE.DoubleSide,
      }));
      mesh.visible = false;
      this.group.add(mesh);
      this.confetti.push({ mesh, vel: new THREE.Vector3(), spin: 0, life: 0 });
    }
  }

  #resetDrip(mesh, randomY = false) {
    mesh.position.set(
      -3.6 + Math.random() * 7.2,
      randomY ? -1 + Math.random() * 5 : 3.6 + Math.random(),
      0.5 + Math.random() * 0.4,
    );
    mesh.userData.speed = 2.4 + Math.random() * 1.4;
  }

  /** jet de vapeur ponctuel (ouverture d'un verrou, finale) */
  burst(pos, count = 14, spread = 0.35, speed = 1.1) {
    let emitted = 0;
    for (const p of this.steam) {
      if (emitted >= count) break;
      if (p.life > 0) continue;
      emitted++;
      p.maxLife = 0.7 + Math.random() * 0.7;
      p.life = p.maxLife;
      p.size = 0.2 + Math.random() * 0.3;
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + (Math.random() - 0.5) * spread,
        pos.z + Math.random() * 0.2,
      );
      const a = Math.random() * Math.PI * 2;
      p.vel.set(Math.cos(a) * speed * (0.4 + Math.random() * 0.6),
        0.6 + Math.random() * speed,
        0.3 * Math.random());
      p.sprite.visible = true;
    }
  }

  /** pluie de confettis dans la salle de la victoire */
  celebrate(center) {
    for (const c of this.confetti) {
      c.life = 3.5 + Math.random() * 3;
      c.mesh.position.set(
        center.x + (Math.random() - 0.5) * 3.4,
        center.y + 1.6 + Math.random() * 1.2,
        center.z + (Math.random() - 0.5) * 2.4,
      );
      c.vel.set((Math.random() - 0.5) * 0.7, -0.5 - Math.random() * 0.7, (Math.random() - 0.5) * 0.4);
      c.spin = (Math.random() - 0.5) * 9;
      c.mesh.visible = true;
    }
  }

  update(dt) {
    this.time += dt;

    for (const p of this.steam) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.sprite.visible = false; p.sprite.material.opacity = 0; continue; }
      const t = p.life / p.maxLife; // 1 -> 0
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(1 - dt * 1.6);
      p.vel.y += dt * 0.5; // la vapeur monte
      const s = p.size * (1.6 - t * 0.8);
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = 0.75 * t;
    }

    for (const d of this.drips) {
      d.position.y -= d.userData.speed * dt;
      if (d.position.y < -2.2) this.#resetDrip(d);
    }

    for (const c of this.confetti) {
      if (c.life <= 0) continue;
      c.life -= dt;
      if (c.life <= 0) { c.mesh.visible = false; continue; }
      c.mesh.position.addScaledVector(c.vel, dt);
      c.vel.x += Math.sin(this.time * 3 + c.spin) * dt * 0.4;
      c.mesh.rotation.x += c.spin * dt;
      c.mesh.rotation.z += c.spin * 0.7 * dt;
    }
  }
}
