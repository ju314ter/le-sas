// ============================================================================
// « LE SAS » — point d'entrée : assemble la scène, orchestre les séquences
// d'unlock et la boucle de rendu.
// ============================================================================
import * as THREE from 'three';
import '@fontsource/press-start-2p';
import './style.css';

import { CONFIG } from './config.js';
import { gameState } from './state.js';
import { PixelPipeline } from './render/pixelPipeline.js';
import { Environment, DOOR_CY } from './scene/environment.js';
import { Door } from './scene/door.js';
import { Locks } from './scene/locks.js';
import { Particles } from './scene/particles.js';
import { Terminal } from './ui/terminal.js';
import { initCursor } from './ui/cursor.js';
import { SFX } from './audio/sfx.js';
import { tween, wait, updateTweens, ease } from './utils/tween.js';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function init() {
  // la police doit être chargée avant de dessiner les textures qui l'utilisent
  try {
    await document.fonts.load('16px "Press Start 2P"');
    await document.fonts.load('8px "Press Start 2P"');
  } catch { /* fallback monospace */ }

  document.getElementById('hud-title').innerHTML =
    `${CONFIG.hudTitle}<span class="dim">${CONFIG.hudSubtitle}</span>`;

  initCursor();

  // --- rendu ---------------------------------------------------------------
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const pipeline = new PixelPipeline(renderer);
  if (REDUCED) pipeline.crtAmount = 0.3;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40);

  // --- monde ---------------------------------------------------------------
  const env = new Environment();
  const door = new Door();
  const locks = new Locks(CONFIG.flags);
  const particles = new Particles();
  scene.add(env.group, door.pivot, locks.group, particles.group);

  const sfx = new SFX();

  // --- caméra : houle + parallaxe souris + secousses + dolly ---------------
  const cam = {
    base: new THREE.Vector3(0, DOOR_CY + 0.2, 6.4),
    look: new THREE.Vector3(0, DOOR_CY + 0.1, 0),
    mouse: new THREE.Vector2(),
    mouseTarget: new THREE.Vector2(),
    shake: 0,
    swayAmount: REDUCED ? 0 : 1,
    parallax: 1,
    time: 0,
  };

  window.addEventListener('pointermove', (e) => {
    cam.mouseTarget.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      (e.clientY / window.innerHeight) * 2 - 1,
    );
  });

  function shake(amp) { cam.shake = Math.max(cam.shake, amp); }

  function updateCamera(dt) {
    cam.time += dt;
    cam.mouse.lerp(cam.mouseTarget, 1 - Math.exp(-dt * 4));
    const sway = cam.swayAmount;
    const sx = (Math.sin(cam.time * 0.5) * 0.06 + Math.sin(cam.time * 0.23) * 0.04) * sway;
    const sy = (Math.sin(cam.time * 0.7) * 0.04 + Math.cos(cam.time * 0.31) * 0.03) * sway;
    const px = cam.mouse.x * 0.22 * cam.parallax;
    const py = -cam.mouse.y * 0.14 * cam.parallax;

    camera.position.set(
      cam.base.x + sx + px + (Math.random() - 0.5) * cam.shake,
      cam.base.y + sy + py + (Math.random() - 0.5) * cam.shake,
      cam.base.z + (Math.random() - 0.5) * cam.shake * 0.4,
    );
    camera.lookAt(cam.look);
    cam.shake *= Math.exp(-dt * 6);
  }

  // --- terminal + séquences --------------------------------------------------
  const victoryEl = document.getElementById('victory');
  document.getElementById('victory-title').textContent = CONFIG.victory.title;
  document.getElementById('victory-msg').textContent = CONFIG.victory.message;

  const D = (s) => (REDUCED ? s * 0.4 : s); // durées réduites si reduced-motion

  function applyTension() {
    const p = gameState.unlockedCount / gameState.total;
    env.setTension(p);
    sfx.setTension(p);
    door.rumble = p * 0.008;
  }

  async function unlockSequence(flag, isLast) {
    terminal.setBusy(true);
    sfx.accept();
    await wait(D(0.35));

    const pos = locks.worldPosition(flag.id);
    sfx.unlockLock();
    particles.burst(pos, 16, 0.4, 1.2);
    shake(0.05);
    locks.unlock(flag.id);
    await door.jolt();
    applyTension();

    if (isLast) {
      await finale();
    } else {
      const remaining = gameState.total - gameState.unlockedCount;
      terminal.print(`Pression hydraulique en baisse. ${remaining} verrou${remaining > 1 ? 's' : ''} restant${remaining > 1 ? 's' : ''}.`, 'sys');
      terminal.setBusy(false);
    }
  }

  async function finale() {
    terminal.print('TOUS LES VERROUS SONT LEVÉS.', 'ok');
    terminal.print('>> SÉQUENCE D\'OUVERTURE ENGAGÉE <<', 'warn');

    sfx.klaxon(4);
    env.beaconsOn();
    door.rumble = 0.02;
    shake(0.03);
    await wait(D(1.8));

    // le volant tourne tout seul
    sfx.wheelSpin(D(3));
    const steamLoop = setInterval(() => {
      particles.burst(new THREE.Vector3((Math.random() - 0.5) * 2.4, DOOR_CY + (Math.random() - 0.5) * 3, 0.4), 6, 0.3, 1);
      shake(0.02);
    }, 350);
    await door.spin(2.5, D(3));
    clearInterval(steamLoop);
    await wait(D(0.3));

    // ouverture
    sfx.doorGroan(D(3.6));
    env.revealRoom();
    door.rumble = 0;
    particles.burst(new THREE.Vector3(-1.1, DOOR_CY - 1, 0.5), 20, 0.5, 1.6);
    particles.burst(new THREE.Vector3(1.1, DOOR_CY + 1, 0.5), 20, 0.5, 1.6);
    tween(D(3.4), (p) => { pipeline.glow = Math.sin(p * Math.PI) * 0.45; });
    await door.open(D(3.4));
    terminal.flashScreen('white');

    // travelling à travers le sas, jusqu'au seuil de la salle
    const from = cam.base.clone();
    const fromLook = cam.look.clone();
    const to = new THREE.Vector3(0, DOOR_CY + 0.4, -0.7);
    const toLook = new THREE.Vector3(0, DOOR_CY + 0.7, -4.2);
    cam.swayAmount = 0;
    cam.parallax = 0.25;
    await tween(D(4.2), (p) => {
      cam.base.lerpVectors(from, to, p);
      cam.look.lerpVectors(fromLook, toLook, p);
    }, { ease: ease.inOut });

    // victoire
    particles.celebrate(new THREE.Vector3(0, DOOR_CY, -2.6));
    sfx.fanfare();
    victoryEl.hidden = false;
    void victoryEl.offsetWidth; // force le reflow pour que la transition démarre
    victoryEl.classList.add('show');
    gameState.markOpened();
    terminal.print('SAS OUVERT. Bienvenue à bord.', 'ok');
    terminal.setBusy(false);
  }

  function resetAll() {
    gameState.reset();
    locks.reset();
    door.pivot.rotation.y = 0;
    door.rumble = 0;
    env.roomLight.intensity = 0;
    env.beaconsActive = false;
    for (const b of env.beacons) { b.domeMat.color.set(0x4a2f10); b.spot.intensity = 0; }
    victoryEl.classList.remove('show');
    victoryEl.hidden = true;
    cam.base.set(0, DOOR_CY + 0.2, 6.4);
    cam.look.set(0, DOOR_CY + 0.1, 0);
    cam.swayAmount = REDUCED ? 0 : 1;
    cam.parallax = 1;
    pipeline.glow = 0;
    applyTension();
    terminal.updateProgress();
  }

  const terminal = new Terminal({
    onAccepted: (flag, isLast) => unlockSequence(flag, isLast),
    onDenied: () => { sfx.deny(); shake(0.035); },
    onReset: () => resetAll(),
    onKey: () => sfx.key(),
    onSonar: () => sfx.ping(0.25),
  });

  // --- restauration de session ------------------------------------------------
  for (const id of gameState.unlockedIds) locks.unlock(id, { instant: true });
  applyTension();
  terminal.updateProgress();
  if (gameState.doorOpened && gameState.allUnlocked) {
    // porte déjà ouverte : on reprend directement dans la salle
    door.pivot.rotation.y = -1.92;
    env.beaconsOn();
    env.revealRoom();
    cam.base.set(0, DOOR_CY + 0.4, -0.7);
    cam.look.set(0, DOOR_CY + 0.7, -4.2);
    cam.swayAmount = 0;
    cam.parallax = 0.25;
    victoryEl.hidden = false;
    victoryEl.classList.add('show');
    particles.celebrate(new THREE.Vector3(0, DOOR_CY, -2.6));
    terminal.print('Le sas est déjà ouvert. Tapez « reset » pour le reverrouiller.', 'warn');
  }
  terminal.boot();

  // --- bouton son ---------------------------------------------------------------
  const btnSound = document.getElementById('btn-sound');
  btnSound.addEventListener('click', () => {
    const on = sfx.toggle();
    btnSound.textContent = on ? 'SND ON' : 'SND OFF';
    btnSound.classList.toggle('on', on);
    if (on) { sfx.ping(0.15); applyTension(); }
  });

  // --- resize + boucle ------------------------------------------------------------
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    pipeline.setSize(w, h, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  function frame(dt = Math.min(clock.getDelta(), 0.05)) {
    updateTweens(dt);
    env.update(dt);
    door.update(dt);
    particles.update(dt);
    updateCamera(dt);
    pipeline.render(scene, camera, clock.elapsedTime);
  }
  renderer.setAnimationLoop(() => frame());

  // Hook de test : avance la simulation à la main quand l'onglet est caché
  // (Chrome gèle requestAnimationFrame en arrière-plan). Sans effet en usage normal.
  window.__lesasStep = async (seconds = 1, fps = 30) => {
    const n = Math.max(1, Math.round(seconds * fps));
    for (let i = 0; i < n; i++) {
      frame(1 / fps);
      await null; // laisse les continuations des tweens s'exécuter entre les frames
    }
  };
}

init();
