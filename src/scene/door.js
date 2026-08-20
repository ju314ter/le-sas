// ============================================================================
// La porte blindée : plaque arrondie texturée + volant central à rayons.
// Pivot sur charnière gauche pour l'ouverture finale.
// ============================================================================
import * as THREE from 'three';
import { doorTexture, doorBackTexture } from '../art/textures.js';
import { DOOR_W, DOOR_H, DOOR_CY } from './environment.js';
import { tween, ease } from '../utils/tween.js';

export class Door {
  constructor() {
    // pivot placé sur la charnière (bord gauche de la porte)
    this.pivot = new THREE.Group();
    this.pivot.position.set(-DOOR_W / 2, DOOR_CY, 0.16);

    this.body = new THREE.Group();
    this.body.position.set(DOOR_W / 2, 0, 0);
    this.pivot.add(this.body);

    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(DOOR_W, DOOR_H),
      new THREE.MeshLambertMaterial({ map: doorTexture(), transparent: true, alphaTest: 0.5 }),
    );
    front.position.z = 0.05;
    this.body.add(front);

    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(DOOR_W, DOOR_H),
      new THREE.MeshLambertMaterial({ map: doorBackTexture(), transparent: true, alphaTest: 0.5 }),
    );
    back.rotation.y = Math.PI;
    back.position.z = -0.05;
    this.body.add(back);

    // charnières visibles côté gauche
    const hingeMat = new THREE.MeshLambertMaterial({ color: 0x232c38 });
    for (const y of [DOOR_H * 0.3, -DOOR_H * 0.3]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.3), hingeMat);
      hinge.position.set(-DOOR_W / 2 + 0.02, y, 0);
      this.body.add(hinge);
    }

    this.#buildWheel();

    this.rumble = 0; // amplitude de vibration (montée en tension / finale)
    this.time = 0;
  }

  #buildWheel() {
    this.wheel = new THREE.Group();
    this.wheel.position.set(0, 0, 0.22);

    const rimMat = new THREE.MeshLambertMaterial({ color: 0x74889e });
    const hubMat = new THREE.MeshLambertMaterial({ color: 0x53667c });

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 6, 18), rimMat);
    this.wheel.add(rim);

    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.06, 0.07), hubMat);
      spoke.rotation.z = (i / 6) * Math.PI;
      this.wheel.add(spoke);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 10), rimMat);
    hub.rotation.x = Math.PI / 2;
    this.wheel.add(hub);

    // poignée sur la jante
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8), hubMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.56, 0, 0.05);
    this.wheel.add(knob);

    this.body.add(this.wheel);
  }

  /** petit à-coup du volant quand un verrou s'ouvre */
  jolt() {
    const start = this.wheel.rotation.z;
    return tween(0.5, (p) => {
      this.wheel.rotation.z = start + Math.sin(p * Math.PI) * 0.22;
    }, { ease: ease.out });
  }

  /** rotation complète du volant (séquence finale) */
  spin(turns = 2.5, duration = 3) {
    const start = this.wheel.rotation.z;
    return tween(duration, (p) => {
      this.wheel.rotation.z = start + p * turns * Math.PI * 2;
    }, { ease: ease.inOut });
  }

  /** ouverture : la porte pivote vers l'intérieur du sas */
  open(duration = 3.2) {
    return tween(duration, (p) => {
      this.pivot.rotation.y = -p * 1.92;
    }, { ease: ease.inOut });
  }

  update(dt) {
    this.time += dt;
    if (this.rumble > 0.001) {
      this.pivot.position.x = -DOOR_W / 2 + (Math.random() - 0.5) * this.rumble;
      this.pivot.position.y = DOOR_CY + (Math.random() - 0.5) * this.rumble;
    }
  }
}
