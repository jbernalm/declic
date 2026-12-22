/* Déclic · petits outils partagés : texte sûr, icônes, stockage. */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Tout texte passe par esc() ou md() avant d'entrer dans la page. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/\*\*\*(.+?)\*\*/g, '*<b>$1</b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const ic = (n, plat) => { const p = ICONES[n]; return `<svg class="i" viewBox="0 0 256 256" aria-hidden="true">${plat || !p[1] ? '' : `<path class="duo" d="${p[1]}"/>`}<path d="${p[0]}"/></svg>`; };
const maj1 = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
/* Les clés commencent par « declic- » : d'autres applications partagent la même adresse. */
const Coffre = {
  lire(k, d = null) { try { return JSON.parse(localStorage.getItem('declic-' + k)) ?? d; } catch { return d; } },
  ecrire(k, v) { try { v === null || v === undefined ? localStorage.removeItem('declic-' + k) : localStorage.setItem('declic-' + k, JSON.stringify(v)); return true; } catch { return false; } },
  vider() { try { Object.keys(localStorage).filter(k => k.startsWith('declic-')).forEach(k => localStorage.removeItem(k)); } catch {} }
};
/* Espaces insécables du français, pour l'affichage seulement. */
const nb = s => s.replace(/ ([;:?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const txt = s => nb(esc(s)), mdt = s => nb(md(s));
/* Les boutons portent data-a="nom" : chaque fichier ajoute ses actions ici. */
const Actions = {};
