// Global (non-game) profile: language, volumes, graphics quality. Persisted separately from the save slots.
import { loadProfile, saveProfile } from '../sim/save.js';
import { L } from './dom.js';
import { setVolumes } from './audio.js';
import { MON } from '../sim/monetization.js';

function defaultQuality() {
  try {
    const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
    if (c <= 4 || m <= 2) return 'low';
    if (c >= 8 && m >= 6) return 'high';
  } catch (e) { /* ignore */ }
  return 'medium';
}
export const PROFILE = { lang: 'fa', music: 0.5, sfx: 0.8, quality: defaultQuality(), noAds: false, seenHelp: false, tags: false, pauseMenus: true };

export function initProfile() {
  const p = loadProfile();
  for (const k in PROFILE) if (p[k] !== undefined) PROFILE[k] = p[k];
  if (!p.lang) { try { PROFILE.lang = /^fa/i.test(navigator.language || '') ? 'fa' : 'en'; } catch (e) { PROFILE.lang = 'fa'; } }
  applyLang();
  setVolumes(PROFILE.music, PROFILE.sfx);
  MON.profile.noAds = !!PROFILE.noAds;
  MON.onProfile = (pr) => { PROFILE.noAds = !!pr.noAds; save(); };
  return PROFILE;
}
export function save() { saveProfile(PROFILE); }
export function applyLang() {
  L.lang = PROFILE.lang;
  const d = document.documentElement;
  d.lang = PROFILE.lang; d.dir = PROFILE.lang === 'fa' ? 'rtl' : 'ltr';
  d.classList.toggle('fa', PROFILE.lang === 'fa'); d.classList.toggle('en', PROFILE.lang !== 'fa');
}
export function setLang(l) { PROFILE.lang = l; applyLang(); save(); }
