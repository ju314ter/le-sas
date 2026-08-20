// ============================================================================
// Le décor : cloison de coque percée du sas, cadre, tuyauterie, panneaux,
// gyrophares, éclairage — et la salle de contrôle cachée derrière la porte.
// ============================================================================
import * as THREE from 'three';
import {
  PAL, wallTexture, hazardTexture, warningSignTexture, posterTexture,
  gaugeTexture, duckTexture, victoryRoomTexture, floorTexture,
} from '../art/textures.js';

export const DOOR_W = 2.4;
export const DOOR_H = 3.0;
export const DOOR_CY = 0.35;          // centre vertical de la porte
export const OPEN_W = DOOR_W - 0.24;  // ouverture dans la cloison
export const OPEN_H = DOOR_H - 0.24;

const steelMat = new THREE.MeshLambertMaterial({ color: 0x46566a });
const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x2c3848 });

function plane(w, h, material) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
}

export class Environment {
  constructor() {
    this.group = new THREE.Group();
    this.beaconAngle = 0;
    this.beaconsActive = false;
    this.time = 0;

    this.#buildWall();
    this.#buildFrame();
    this.#buildRoom();
    this.#buildProps();
    this.#buildLights();
    this.#buildBeacons();
  }

  #wallPanel(w, h, x, y) {
    const texture = wallTexture();
    texture.repeat.set(w / 2, h / 2);
    const mesh = plane(w, h, new THREE.MeshLambertMaterial({ map: texture }));
    mesh.position.set(x, y, 0);
    this.group.add(mesh);
  }

  #buildWall() {
    const top = DOOR_CY + OPEN_H / 2;
    const bottom = DOOR_CY - OPEN_H / 2;
    const half = OPEN_W / 2;
    const X = 11, Y_TOP = 6.5, Y_BOT = -4.5;

    this.#wallPanel(X - half, Y_TOP - Y_BOT, -(half + (X - half) / 2), (Y_TOP + Y_BOT) / 2);
    this.#wallPanel(X - half, Y_TOP - Y_BOT, half + (X - half) / 2, (Y_TOP + Y_BOT) / 2);
    this.#wallPanel(OPEN_W, Y_TOP - top, 0, (Y_TOP + top) / 2);
    this.#wallPanel(OPEN_W, bottom - Y_BOT, 0, (bottom + Y_BOT) / 2);
  }

  #buildFrame() {
    // encadrement acier en relief autour de l'ouverture
    const t = 0.26, d = 0.42;
    const w = OPEN_W + t * 2, h = OPEN_H + t * 2;
    const mk = (sx, sy, x, y) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, d), darkSteelMat);
      mesh.position.set(x, y, 0);
      this.group.add(mesh);
    };
    mk(w, t, 0, DOOR_CY + OPEN_H / 2 + t / 2);
    mk(w, t, 0, DOOR_CY - OPEN_H / 2 - t / 2);
    mk(t, OPEN_H, -OPEN_W / 2 - t / 2, DOOR_CY);
    mk(t, OPEN_H, OPEN_W / 2 + t / 2, DOOR_CY);

    // bandes hazard sur la cloison, autour du cadre
    const hz = hazardTexture();
    const mkHz = (sw, sh, x, y, rotZ = 0) => {
      const texture = hz.clone();
      texture.needsUpdate = true;
      texture.repeat.set(Math.max(sw, sh) * 1.6, 1);
      const mesh = plane(sw, sh, new THREE.MeshLambertMaterial({ map: texture }));
      mesh.position.set(x, y, 0.03);
      mesh.rotation.z = rotZ;
      this.group.add(mesh);
    };
    const off = OPEN_W / 2 + t + 0.14;
    const offY = OPEN_H / 2 + t + 0.14;
    mkHz(OPEN_W + t * 2 + 0.56, 0.22, 0, DOOR_CY + offY);
    mkHz(OPEN_W + t * 2 + 0.56, 0.22, 0, DOOR_CY - offY);
    mkHz(OPEN_H + t * 2, 0.22, -off, DOOR_CY, Math.PI / 2);
    mkHz(OPEN_H + t * 2, 0.22, off, DOOR_CY, Math.PI / 2);
  }

  #buildRoom() {
    const room = new THREE.Group();
    const depth = 4.2;

    const back = plane(7.2, 5.2, new THREE.MeshLambertMaterial({ map: victoryRoomTexture() }));
    back.position.set(0, DOOR_CY + 0.35, -depth);
    room.add(back);

    const floorTx = floorTexture();
    floorTx.repeat.set(6, 5);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, depth + 0.6),
      new THREE.MeshLambertMaterial({ map: floorTx }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, DOOR_CY - OPEN_H / 2, -(depth - 0.6) / 2 - 0.3);
    room.add(floor);

    const mkSide = (x) => {
      const side = plane(depth, 5.2, new THREE.MeshLambertMaterial({ color: 0x0e1622 }));
      side.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      side.position.set(x, DOOR_CY + 0.35, -depth / 2);
      room.add(side);
    };
    mkSide(-3.6);
    mkSide(3.6);

    const ceiling = plane(7.2, depth + 0.6, new THREE.MeshLambertMaterial({ color: 0x0a111b }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, DOOR_CY + 2.9, -(depth - 0.6) / 2 - 0.3);
    room.add(ceiling);

    // lumière de la salle : éteinte tant que la porte est fermée
    this.roomLight = new THREE.PointLight(0x55ffaa, 0, 10, 1.4);
    this.roomLight.position.set(0, DOOR_CY + 1.4, -depth / 2);
    room.add(this.roomLight);

    this.group.add(room);
  }

  #buildProps() {
    // panneau ZONE SÉCURISÉE au-dessus de la porte
    const sign = plane(2.2, 0.8, new THREE.MeshLambertMaterial({ map: warningSignTexture() }));
    sign.position.set(0, DOOR_CY + OPEN_H / 2 + 0.95, 0.06);
    this.group.add(sign);

    // affiche rétro à droite
    const poster = plane(1.1, 1.52, new THREE.MeshLambertMaterial({ map: posterTexture() }));
    poster.position.set(3.05, DOOR_CY + 0.7, 0.04);
    poster.rotation.z = -0.02;
    this.group.add(poster);

    // jauges à gauche
    const g1 = plane(0.44, 0.44, new THREE.MeshLambertMaterial({ map: gaugeTexture(-0.7), transparent: true }));
    g1.position.set(-2.55, DOOR_CY + 1.05, 0.06);
    this.group.add(g1);
    const g2 = plane(0.36, 0.36, new THREE.MeshLambertMaterial({ map: gaugeTexture(2.4), transparent: true }));
    g2.position.set(-2.55, DOOR_CY + 0.45, 0.06);
    this.group.add(g2);

    // tuyauterie
    const pipe = (r, len, x, y, z, horizontal = false) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), steelMat);
      if (horizontal) mesh.rotation.z = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      return mesh;
    };
    const flange = (r, x, y, z, horizontal = false) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.09, 10), darkSteelMat);
      if (horizontal) mesh.rotation.z = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.group.add(mesh);
    };
    pipe(0.15, 11, -3.5, 1, 0.22);
    flange(0.21, -3.5, 1.6, 0.22);
    flange(0.21, -3.5, -0.9, 0.22);
    pipe(0.11, 11, -4.1, 1, 0.18);
    pipe(0.13, 11, 4.0, 1, 0.2);
    flange(0.19, 4.0, 0.4, 0.2);
    const topPipeY = DOOR_CY + OPEN_H / 2 + 1.62;
    pipe(0.12, 7.4, 0, topPipeY, 0.24, true);
    flange(0.18, -2.4, topPipeY, 0.24, true);
    flange(0.18, 2.4, topPipeY, 0.24, true);

    // volant de vanne sur le tuyau gauche
    const valve = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 10), new THREE.MeshLambertMaterial({ color: 0x8a3030 }));
    valve.position.set(-3.5, 0.25, 0.42);
    this.group.add(valve);

    // le canard (easter egg), perché sur la bride du tuyau de droite
    const duck = plane(0.18, 0.18, new THREE.MeshBasicMaterial({ map: duckTexture(), transparent: true }));
    duck.position.set(4.0, 0.53, 0.34);
    this.group.add(duck);
    this.duck = duck;
  }

  #buildLights() {
    this.group.add(new THREE.AmbientLight(0x5a6a7e, 2.2));

    const key = new THREE.DirectionalLight(0xbfd4e6, 3.1);
    key.position.set(2.5, 4, 6);
    this.group.add(key);

    const fill = new THREE.DirectionalLight(0x5a7a9a, 1.3);
    fill.position.set(-3, -1, 5);
    this.group.add(fill);

    // douche de lumière froide sur la porte elle-même
    const doorWash = new THREE.PointLight(0xa8c4de, 7, 9, 1.5);
    doorWash.position.set(0, DOOR_CY + 0.8, 3.2);
    this.group.add(doorWash);

    // lueur verte du terminal, en bas — grandit avec la progression
    this.terminalGlow = new THREE.PointLight(0x33ff66, 5, 8, 1.6);
    this.terminalGlow.position.set(0, -1.6, 2.6);
    this.group.add(this.terminalGlow);

    // petite lampe ambre vacillante en haut à gauche
    this.amberLight = new THREE.PointLight(0xffb347, 4, 7, 1.7);
    this.amberLight.position.set(-3.2, 3.4, 1.4);
    this.group.add(this.amberLight);
  }

  #buildBeacons() {
    this.beacons = [];
    for (const x of [-2.45, 2.45]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), darkSteelMat);
      base.position.set(x, DOOR_CY + OPEN_H / 2 + 0.62, 0.22);
      this.group.add(base);

      const domeMat = new THREE.MeshBasicMaterial({ color: 0x4a2f10 });
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 8), domeMat);
      dome.position.set(x, base.position.y + 0.13, 0.22);
      this.group.add(dome);

      const spot = new THREE.SpotLight(0xff8822, 0, 12, 0.7, 0.4, 1.2);
      spot.position.copy(dome.position);
      const target = new THREE.Object3D();
      this.group.add(target);
      spot.target = target;
      this.group.add(spot);

      this.beacons.push({ domeMat, spot, target, phase: x < 0 ? 0 : Math.PI });
    }
  }

  /** monte la tension lumineuse avec la progression (0..1) */
  setTension(p) {
    this.terminalGlow.intensity = 5 + p * 14;
    this.terminalGlow.color.setHSL(0.38 - p * 0.05, 1, 0.55);
  }

  beaconsOn() {
    this.beaconsActive = true;
    for (const b of this.beacons) {
      b.domeMat.color.set(0xffa030);
      b.spot.intensity = 40;
    }
  }

  revealRoom() {
    this.roomLight.intensity = 14;
  }

  update(dt) {
    this.time += dt;
    // vacillement de la lampe ambre
    this.amberLight.intensity = 4 + Math.sin(this.time * 13) * 0.5 + Math.sin(this.time * 3.7) * 0.4;

    if (this.beaconsActive) {
      this.beaconAngle += dt * 5;
      for (const b of this.beacons) {
        const a = this.beaconAngle + b.phase;
        b.target.position.set(
          b.spot.position.x + Math.cos(a) * 4,
          b.spot.position.y - 1.5,
          b.spot.position.z + Math.abs(Math.sin(a)) * 5,
        );
      }
    }
  }
}
