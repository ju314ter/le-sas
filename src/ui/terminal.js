// ============================================================================
// Le terminal CRT (overlay DOM) : saisie des flags, log à effet machine à
// écrire, commandes cachées et easter eggs.
// ============================================================================
import { CONFIG } from '../config.js';
import { gameState, checkFlag } from '../state.js';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft',
  'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

export class Terminal {
  /**
   * @param handlers {{ onAccepted:(flag,isLast)=>void, onDenied:()=>void,
   *                    onReset:()=>void, onKey:()=>void }}
   */
  constructor(handlers) {
    this.handlers = handlers;
    this.log = document.getElementById('term-log');
    this.input = document.getElementById('term-input');
    this.form = document.getElementById('term-form');
    this.progress = document.getElementById('term-progress');
    this.terminal = document.getElementById('terminal');
    this.flash = document.getElementById('flash');
    document.getElementById('term-title').textContent = CONFIG.terminalTitle;

    this.queue = [];
    this.typing = false;
    this.denyCount = 0;
    this.konamiIdx = 0;
    this.busy = false;

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.#submit();
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.key.length === 1) this.handlers.onKey?.();
    });
    document.addEventListener('keydown', (e) => this.#konami(e.key));
    // re-focus permanent (sauf pendant les séquences)
    document.addEventListener('click', () => {
      if (!this.busy) this.input.focus();
    });

    this.updateProgress();
    this.input.focus();
  }

  // -- affichage ---------------------------------------------------------------

  /** ajoute une ligne avec effet machine à écrire */
  print(text, cls = 'sys', { instant = false } = {}) {
    this.queue.push({ text, cls, instant });
    if (!this.typing) this.#drain();
  }

  async #drain() {
    this.typing = true;
    while (this.queue.length) {
      const { text, cls, instant } = this.queue.shift();
      const line = document.createElement('div');
      line.className = cls;
      this.log.appendChild(line);
      if (instant) {
        line.textContent = text;
      } else {
        for (let i = 0; i < text.length; i++) {
          line.textContent += text[i];
          if (i % 2 === 0) await new Promise((r) => setTimeout(r, 9));
        }
      }
      this.log.scrollTop = this.log.scrollHeight;
      while (this.log.children.length > 60) this.log.firstChild.remove();
    }
    this.typing = false;
  }

  updateProgress() {
    const n = gameState.unlockedCount;
    const total = gameState.total;
    const bar = '█'.repeat(n) + '░'.repeat(total - n);
    this.progress.textContent = `[${bar}] ${n}/${total}`;
  }

  setBusy(b) {
    this.busy = b;
    this.input.disabled = b;
    if (!b) this.input.focus();
  }

  flashScreen(color) {
    this.flash.className = color;
    // force le redémarrage de l'animation
    void this.flash.offsetWidth;
    this.flash.classList.add('blink');
  }

  denyEffect() {
    this.terminal.classList.remove('denied');
    void this.terminal.offsetWidth;
    this.terminal.classList.add('denied');
    this.terminal.addEventListener('animationend',
      () => this.terminal.classList.remove('denied'), { once: true });
    this.flashScreen('red');
  }

  boot() {
    // {N} dans les textes de boot = nombre de verrous, pour que la config
    // reste cohérente quand on ajoute ou retire des flags
    for (const line of CONFIG.boot) {
      this.print(line.replaceAll('{N}', String(gameState.total)), 'sys');
    }
    if (gameState.unlockedCount > 0 && !gameState.allUnlocked) {
      this.print(`Session restaurée : ${gameState.unlockedCount}/${gameState.total} verrous déjà levés.`, 'warn');
    }
  }

  // -- saisie -------------------------------------------------------------------

  async #submit() {
    const raw = this.input.value;
    const value = raw.trim();
    this.input.value = '';
    if (!value || this.busy) return;

    this.print(`> ${value}`, 'echo', { instant: true });

    if (this.#command(value)) return;

    // sinon : tentative de flag
    const flag = await checkFlag(value);
    if (!flag) {
      this.denyCount++;
      const msg = CONFIG.denials[Math.min(this.denyCount - 1, CONFIG.denials.length - 1)];
      this.print(msg, 'err');
      this.denyEffect();
      this.handlers.onDenied?.();
      return;
    }
    if (gameState.isUnlocked(flag.id)) {
      this.print(`Verrou ${flag.label} déjà levé. Il en reste ${gameState.total - gameState.unlockedCount}.`, 'warn');
      return;
    }
    gameState.unlock(flag.id);
    this.updateProgress();
    const n = gameState.unlockedCount;
    this.print(`ACCESS TOKEN ${n}/${gameState.total} — ACCEPTED. Verrou ${flag.label} levé.`, 'ok');
    this.handlers.onAccepted?.(flag, gameState.allUnlocked);
  }

  // -- commandes / easter eggs ----------------------------------------------------

  #command(value) {
    const lower = value.toLowerCase();
    const cmds = {
      help: () => {
        this.print('Commandes : help · status · sonar · clear · reset', 'sys');
        this.print('Sinon, saisissez un code d\'accès au format FLAG{...}.', 'sys');
      },
      status: () => {
        for (const f of CONFIG.flags) {
          const open = gameState.isUnlocked(f.id);
          this.print(`  ${open ? '[OUVERT]' : '[SCELLÉ]'} verrou ${f.label}`, open ? 'ok' : 'sys', { instant: true });
        }
      },
      clear: () => { this.log.innerHTML = ''; },
      reset: () => {
        this.print('Reverrouillage du sas... hydraulique réarmée.', 'warn');
        this.handlers.onReset?.();
      },
      whoami: () => this.print('guest (habilitation : AUCUNE)', 'sys'),
      ls: () => this.print('flags/  torpilles/  cafetiere.cfg  ne_pas_ouvrir/', 'sys'),
      pwd: () => this.print('/sas-07/tribord/coursive-C', 'sys'),
      sonar: () => {
        this.print('~ ~ ~  PING  ~ ~ ~', 'ok');
        this.handlers.onSonar?.();
      },
      exit: () => this.print('On ne quitte pas un sous-marin par la porte. Enfin... pas celle-ci.', 'warn'),
      cat: () => this.print('cat: aucun chat à bord. Le canard, peut-être.', 'sys'),
      duck: () => this.print('coin coin. (il vous observe, quelque part en haut à droite)', 'warn'),
      'open door': () => this.print('La porte reste fermée. Il faudra les flags.', 'err'),
      xyzzy: () => this.print('Rien ne se passe. (bel essai)', 'warn'),
    };

    if (cmds[lower]) { cmds[lower](); return true; }
    if (lower.startsWith('sudo')) {
      this.print('guest n\'apparaît pas dans le fichier sudoers. Cet incident sera signalé à l\'amirauté.', 'err');
      return true;
    }
    if (lower === 'shall we play a game?' || lower === 'joshua') {
      this.#wopr();
      return true;
    }
    return false;
  }

  #konami(key) {
    const expected = KONAMI[this.konamiIdx];
    this.konamiIdx = (key === expected) ? this.konamiIdx + 1
      : (key === KONAMI[0] ? 1 : 0);
    if (this.konamiIdx === KONAMI.length) {
      this.konamiIdx = 0;
      this.#wopr();
    }
  }

  #wopr() {
    const overlay = document.getElementById('wopr');
    const text = document.getElementById('wopr-text');
    overlay.hidden = false;
    text.textContent = '';
    const msg = 'GREETINGS PROFESSOR FALKEN.\n\nSHALL WE PLAY A GAME?\n\n' +
      '> GLOBAL THERMONUCLEAR WAR....... NON.\n' +
      '> UNE PARTIE D\'ÉCHECS............ PLUS TARD.\n' +
      '> OUVRIR LE SAS N°7.............. IL VOUS FAUT LES FLAGS.\n\n' +
      'A STRANGE GAME. THE ONLY WINNING MOVE IS... TO CAPTURE THE FLAG.\n\n' +
      '[ cliquez pour reprendre ]';
    let i = 0;
    const iv = setInterval(() => {
      text.textContent += msg[i++];
      if (i >= msg.length) clearInterval(iv);
    }, 18);
    overlay.onclick = () => {
      clearInterval(iv);
      overlay.hidden = true;
      if (!this.busy) this.input.focus();
    };
  }
}
