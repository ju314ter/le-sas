// ============================================================================
// Les verrous hydrauliques : un par flag, répartis autour de la porte.
// Chaque verrou = boîtier + piston qui traverse jusqu'à la porte + voyant.
// ============================================================================
import * as THREE from 'three';
import { lockPlateTexture, PAL } from '../art/textures.js';
import { DOOR_W, DOOR_H, DOOR_CY } from './environment.js';
import { tween, ease } from '../utils/tween.js';

const HOUSING_Z = 0.3;

export class Locks {
  /** @param {Array<{id:string,label:string}>} flags */
  constructor(flags) {
    this.group = new THREE.Group();
    this.locks = new Map();

    const plateTx = lockPlateTexture();
    const housingSide = new THREE.MeshLambertMaterial({ color: 0x2c3644 });
    const housingFront = new THREE.MeshLambertMaterial({ map: plateTx });
    const pistonMat = new THREE.MeshLambertMaterial({ color: 0x7c8ea6 });

    const n = flags.length;
    const rx = DOOR_W / 2 + 0.42; // demi-axes de l'anneau des verrous
    const ry = DOOR_H / 2 + 0.32;

    flags.forEach((flag, i) => {
      // répartition régulière, premier verrou en haut
      const a = Math.PI / 2 + (i / n) * Math.PI * 2;
      // super-ellipse pour suivre la forme de la porte
      const x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.7) * rx;
      const y = DOOR_CY + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.7) * ry;

      const lock = new THREE.Group();
      lock.position.set(x, y, HOUSING_Z);

      // direction du piston : vers le centre de la porte
      const dir = new THREE.Vector2(-x, DOOR_CY - y).normalize();
      const angle = Math.atan2(dir.y, dir.x);

      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.3, 0.2),
        [housingSide, housingSide, housingSide, housingSide, housingFront, housingSide],
      );
      housing.rotation.z = angle;
      lock.add(housing);

      // piston : dépasse du boîtier et s'enfonce vers la porte
      const piston = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.1), pistonMat);
      rod.position.x = 0.31;
      piston.add(rod);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.14),
        new THREE.MeshLambertMaterial({ color: 0x4a5a70 }));
      tip.position.x = 0.62;
      piston.add(tip);
      piston.rotation.z = angle;
      piston.position.z = -0.04;
      lock.add(piston);

      // voyant
      const lampMat = new THREE.MeshBasicMaterial({ color: PAL.red });
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.06), lampMat);
      lamp.position.set(-dir.x * 0.12, -dir.y * 0.12 + 0.16, 0.11);
      lock.add(lamp);
      const lampGlow = new THREE.PointLight(0xff3b3b, 1.5, 2, 1.8);
      lampGlow.position.copy(lamp.position).z = 0.3;
      lock.add(lampGlow);

      this.group.add(lock);
      this.locks.set(flag.id, { lock, piston, lampMat, lampGlow, angle, unlocked: false });
    });
  }

  worldPosition(id) {
    const entry = this.locks.get(id);
    const v = new THREE.Vector3();
    entry.lock.getWorldPosition(v);
    return v;
  }

  /** rétracte le piston et passe le voyant au vert */
  unlock(id, { instant = false } = {}) {
    const entry = this.locks.get(id);
    if (!entry || entry.unlocked) return Promise.resolve();
    entry.unlocked = true;

    const setLamp = () => {
      entry.lampMat.color.set(PAL.green);
      entry.lampGlow.color.set(0x33ff66);
      entry.lampGlow.intensity = 2.2;
    };

    const retract = (p) => {
      // le piston recule le long de son axe
      const d = -0.34 * p;
      entry.piston.position.set(Math.cos(entry.angle) * d, Math.sin(entry.angle) * d, -0.04);
    };

    if (instant) {
      retract(1);
      setLamp();
      return Promise.resolve();
    }
    setLamp();
    return tween(0.7, retract, { ease: ease.outBack });
  }

  reset() {
    for (const entry of this.locks.values()) {
      entry.unlocked = false;
      entry.piston.position.set(0, 0, -0.04);
      entry.lampMat.color.set(PAL.red);
      entry.lampGlow.color.set(0xff3b3b);
      entry.lampGlow.intensity = 1.5;
    }
  }
}
