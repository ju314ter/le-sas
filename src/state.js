// Progression du joueur (verrous ouverts), persistée en localStorage.
import { CONFIG } from './config.js';

const STORAGE_KEY = 'le-sas-progress-v1';
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlocked: [], opened: false };
    const data = JSON.parse(raw);
    const validIds = new Set(CONFIG.flags.map((f) => f.id));
    return {
      unlocked: (data.unlocked || []).filter((id) => validIds.has(id)),
      opened: Boolean(data.opened),
    };
  } catch {
    return { unlocked: [], opened: false };
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // stockage indisponible (navigation privée...) : la session reste en mémoire
  }
}

const state = load();

export const gameState = {
  get unlockedIds() { return [...state.unlocked]; },
  get unlockedCount() { return state.unlocked.length; },
  get total() { return CONFIG.flags.length; },
  get allUnlocked() { return state.unlocked.length === CONFIG.flags.length; },
  get doorOpened() { return state.opened; },

  isUnlocked(id) { return state.unlocked.includes(id); },

  unlock(id) {
    if (state.unlocked.includes(id)) return false;
    state.unlocked.push(id);
    save();
    emit();
    return true;
  },

  markOpened() {
    state.opened = true;
    save();
    emit();
  },

  reset() {
    state.unlocked = [];
    state.opened = false;
    save();
    emit();
  },

  onChange(fn) { listeners.add(fn); },
};

function emit() {
  for (const fn of listeners) fn(gameState);
}

// Vérifie une saisie : renvoie l'entrée de flag correspondante ou null.
export async function checkFlag(input) {
  const normalized = input.trim();
  if (!normalized || !crypto.subtle) return null;
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return CONFIG.flags.find((f) => f.hash === hex) || null;
}
