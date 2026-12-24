/* Déclic · application : progression, navigation, voix, sons et écrans. */
'use strict';
const VERSION_APP = 'v2';

/* ---------- progression ---------- */
let E = Moteur.propre(Coffre.lire('etat'));
const M_ = { etape: c => typeof c === 'string' && Object.hasOwn(Moteur.ETAPES, c) ? Moteur.ETAPES[c] : null };
const voyage = () => Catalogue.voyages.find(v => v.id === E.voyage), art = () => Catalogue.art[E.voyage];
const suivi = c => E.e[c] ||= { n: {}, h: '', t: 0 };
const gagner = n => { const j = Moteur.jour(); E.jours[j] = (E.jours[j] || 0) + n; };
function sauver() { E.maj = Date.now(); if (!Coffre.ecrire('etat', E) && !sauver.dit) { sauver.dit = true; info('Le téléphone est plein', "Tes progrès ne s'enregistrent plus. Exporte une sauvegarde depuis les réglages."); } }
const iro = () => E.set.ironie;
const pretes = () => voyage().etapes.filter(e => !e.bientot);
const finies = () => voyage().etapes.filter(e => Moteur.finie(E, e.code));

/* ---------- images : un dessin = une adresse, réutilisée partout ---------- */
const adresses = {};
const image = (type, code) => adresses[type + code] ||= URL.createObjectURL(new Blob([Catalogue.art[Moteur.ETAPES[code].voyage.id][type][code]], { type: 'image/svg+xml' }));

/* ---------- voix et sons ---------- */
const Voix = {
  liste: () => { try { return speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)); } catch { return []; } },
  fr() { const l = this.liste(); return l.find(v => v.localService && /fr.FR/i.test(v.lang)) || l.find(v => v.localService) || l.find(v => /fr.FR/i.test(v.lang)) || l[0] || null; },
  dire(t, lent) { const v = this.fr(); if (!v) return dire('Voix française indisponible'); speechSynthesis.cancel(); const s = new SpeechSynthesisUtterance(t); s.voice = v; s.lang = v.lang; s.rate = lent ? .6 : .95; speechSynthesis.speak(s); },
  taire() { try { speechSynthesis.cancel(); } catch {} }
};
const Son = {
  notes: { bon: [[523, 0], [784, .09]], faux: [[220, 0], [185, .1]], tic: [[660, 0, .05]], fin: [[523, 0], [659, .1], [784, .2], [1047, .32, .4]], colle: [[180, 0, .08], [520, .06, .1]], sifflet: [[880, 0, .28], [1108, 0, .28], [880, .36, .4], [1108, .36, .4]] },
  jouer(n) {
    if (E.set.vibre && n !== 'tic') try { navigator.vibrate?.(n === 'faux' ? [30, 50, 30] : n === 'fin' ? [20, 40, 20, 40, 60] : 18); } catch {}
    if (!E.set.sons) return; try {
      const c = this.ctx ||= new AudioContext(); if (c.state === 'suspended') c.resume();
      this.notes[n].forEach(([f, d, l = .22]) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + d; o.type = n === 'sifflet' ? 'square' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(n === 'sifflet' ? .018 : .09, t); g.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(g).connect(c.destination); o.start(t); o.stop(t + l + .02); });
    } catch {}
  }
};
const hp = t => Voix.fr() ? `<button class="ico" data-a="dire" data-t="${esc(t)}" aria-label="Écouter">${ic('speaker-high')}</button>` : '';
const dire = t => { $('#annonce').textContent = t; };

/* ---------- navigation : des couches au-dessus des onglets, fermées par le bouton « retour » du téléphone ---------- */
const PAGES = { carte: ['Carte', 'map-trifold'], entrainer: ["S'entraîner", 'barbell'], carnet: ['Carnet', 'notebook'], valise: ['Valise', 'suitcase-rolling'] };
const couches = []; let page = 'carte', suiteSaut = null, forcer = false, aRecharger = false;
const pousser = () => history.pushState({ n: couches.length, o: page }, '');
function rendreInerte() { $('#app').inert = couches.length > 0; couches.forEach((c, i) => { c.el.inert = i < couches.length - 1; }); }
function empiler(cl, html, o = {}) {
  const el = document.createElement('div'); el.className = 'couche ' + cl; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1; el.innerHTML = html;
  couches.push({ el, focus: document.activeElement, ...o }); $('#couches').append(el); pousser(); rendreInerte(); el.focus({ preventScroll: true }); return el;
}
const feuille = (html, o = {}) => empiler('feuille', `<div class="boite">${html}</div>`, o);
const info = (t, p) => feuille(`<h2>${txt(t)}</h2><p>${txt(p)}</p><button class="btn p large" data-a="retour">D'accord</button>`);
/* Ferme k couches ; la promesse est tenue quand l'historique a suivi. */
function fermer(k = 1, sansGarde = false) { k = Math.min(k, couches.length); if (k < 1) return Promise.resolve(); return new Promise(r => { suiteSaut = r; forcer = sansGarde || k > 1; history.go(-k); }); }
addEventListener('popstate', e => {
  const n = e.state?.n ?? 0;
  if (n > couches.length) { history.go(couches.length - n); return; } // « avancer » n'a pas de sens ici
  let retourne = false;
  while (couches.length > n) {
    const c = couches.at(-1);
    if (!forcer && c.garde) { pousser(); if (c.garde()) { suiteSaut = null; return; } c.garde = null; history.back(); return; }
    couches.pop(); c.el.remove(); c.quitter?.(); c.focus?.isConnected && c.focus.focus?.({ preventScroll: true }); retourne = true;
  }
  forcer = false; rendreInerte();
  const o = e.state?.o in PAGES ? e.state.o : 'carte', change = o !== page; page = o;
  if (!couches.length) afficher(change); else if (retourne) couches.at(-1).rendre?.();
  const s = suiteSaut; suiteSaut = null; s?.();
  if (aRecharger && !couches.length) location.reload();
});
function onglet(p) {
  if (p === page) { if (!couches.length) afficher(true); return; }
  Voix.taire(); if (p === 'carte') return history.back();
  const deja = page !== 'carte'; page = p; deja ? history.replaceState({ n: 0, o: p }, '') : history.pushState({ n: 0, o: p }, ''); afficher(true);
}
function afficher(haut) {
  const sr = Moteur.serieJours(E.jours), m = $('#page'), y = m.scrollTop;
  $('#titre').innerHTML = page === 'carte' ? `<button data-a="voyages" aria-label="${esc(voyage().nom)}, choisir un voyage"><span>${txt(voyage().nom)}</span>${ic('caret-down', 1)}</button>` : esc(PAGES[page][0]);
  $('#actions').innerHTML = `<button class="chip" data-a="progres" aria-label="Série de ${pl(sr, 'jour')}, voir mes progrès">${ic('flame')}${sr}</button><button class="ico" data-a="reglages" aria-label="Réglages">${ic('gear-six')}</button>`;
  $('#onglets').innerHTML = Object.entries(PAGES).map(([k, [t, i]]) => `<button data-a="onglet" data-p="${k}" ${k === page ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`).join('');
  document.body.dataset.page = page; m.className = 'p-' + page; m.innerHTML = VUES[page](); m.scrollTop = haut ? 0 : y; APRES[page]?.();
}

/* ---------- 1. la carte ---------- */
let choisie = null;
const courante = () => Moteur.etapeSuivante(E, voyage()) || voyage().etapes.at(-1);
function lieuOiseau(p) { const d = p.ox ?? (p.x < 92 ? 57 : -57); return { x: p.x + d, y: p.y + (p.oy ?? -34), sens: d > 0 ? -1 : 1 }; }
/* Le parchemin est dessiné une fois par thème : on remplace ses couleurs, puis le navigateur le garde comme une image. */
const parchemins = {};
function parchemin() {
  const t = document.documentElement.dataset.tema, k = E.voyage + t; if (parchemins[k]) return parchemins[k];
  const c = getComputedStyle(document.documentElement);
  return parchemins[k] = URL.createObjectURL(new Blob([art().parchemin.replace(/var\((--k-[a-z]+)\)/g, (_, v) => c.getPropertyValue(v).trim())], { type: 'image/svg+xml' }));
}
const CROIX = '<path d="M-9-10Q-2-3 10 9M9-10Q1-1-10 8" stroke="var(--k-terre)" stroke-width="9"/><path d="M-9-10Q-2-3 10 9M9-10Q1-1-10 8" stroke="var(--k-croix)" stroke-width="5"/>';
/* Une étape sur la carte : son dessin (ou sa carte postale épinglée), puis sa borne. Tout est placé par rapport à la borne. */
function repere(e, i, cible) {
  const A = art(), p = A.points[e.code], [dx, dy] = p.v || [0, 0], [lx, ly] = p.w || [0, 0], f = Moteur.finie(E, e.code), c = e.code === cible && !f, w = 27, h = 40;
  const vue = f ? `<g transform="translate(0 ${-h / 2 - 3}) rotate(${p.rot})"><rect x="${-w / 2 - 2.5}" y="${-h / 2 - 2.5}" width="${w + 5}" height="${h + 5}" rx="1.500" fill="#fdf6e6" stroke="#33281d"/><image href="${image('cartes', e.code)}" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" preserveAspectRatio="none"/><circle cy="${-h / 2 - .5}" r="2.600" fill="#b5342a" stroke="#33281d" stroke-width=".8"/></g>` : A.reperes[e.code];
  const borne = f ? '<circle r="4.500" fill="var(--k-croix)" stroke="var(--k-terre)" stroke-width="2"/>' : c ? `<g class="croix" fill="none" stroke-linecap="round">${CROIX}</g>` : `<circle r="6.800" fill="var(--k-encre)" stroke="var(--k-terre)" stroke-width="1.500"/><text y="3.3" text-anchor="middle" class="numero">${i + 1}</text>`;
  return `<g class="point ${e.code === choisie ? 'choisi' : ''}" role="button" tabindex="0" data-a="choisir" data-e="${e.code}" ${A.pays ? 'data-z="1"' : ''} aria-label="Étape ${i + 1}, ${esc(e.lieu)}${f ? ', finie' : c ? ', en cours' : ''}"><g transform="translate(${p.x} ${p.y})"><g class="fixe"><circle class="cible" cx="0" cy="-18" r="22" fill="transparent"/><g class="place" ${A.pays ? `style="--ax:${dx}px;--ay:${dy - 8}px;--bx:${lx}px;--by:${ly}px"` : 'transform="translate(0 -8)"'}><g class="vue">${vue}</g></g>${borne}</g></g></g>`;
}
const jambe = (d, faite) => faite ? `<path class="fond-piste" d="${d}" stroke="var(--k-terre)" stroke-width="5"/><path class="faite" d="${d}" stroke="var(--k-croix)" stroke-width="2.800" stroke-dasharray="8 6"/>` : `<path class="fond-piste" d="${d}" stroke="var(--k-terre)" stroke-width="4" stroke-opacity=".7"/><path class="piste" d="${d}" stroke="var(--k-encre)" stroke-width="2.200" stroke-dasharray=".1 6" stroke-linecap="round"/>`;
const vivants = (A, v) => Object.entries(A.vivants).map(([k, [x, y, d]]) => `<g transform="translate(${x} ${y})" class="vivant" role="button" tabindex="0" data-a="curiosite" data-k="${k}" aria-label="${esc(v.curiosites[k][0])}"><rect x="-26" y="-26" width="52" height="42" fill="transparent"/><g class="flotte ${k}">${d}</g></g>`).join('');
const oiseau = o => `<g id="oiseau" transform="translate(${o.x} ${o.y})" data-a="oiseau"><g class="taille"><g class="sens" transform="scale(${o.sens} 1)"><g class="plane"><svg x="-42" y="-36" width="84" height="77" viewBox="-8 -30 350 320" overflow="visible">${Personnages.dessin('zelie', 'vol').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g></g></g></g>`;
/* Grande carte : le parchemin et les étapes bougent ensemble (camera.js). « fixe » garde sa taille à l'écran. */
function carteGrande() {
  const A = art(), v = voyage(), Z = A.zone, cible = courante().code, choix = e => `nom ${e.code === choisie ? 'choisi' : ''}`;
  const nom = (e, cl, [x, y, a]) => `<text class="${choix(e)} ${cl}" x="${x}" y="${y}" text-anchor="${a}" data-nom="${e.code}">${esc(A.points[e.code].nom)}</text>`;
  return `<div class="camera" id="camera" style="width:${Z[2]}px;height:${Z[3]}px"><img class="sol" src="${parchemin()}" alt="" draggable="false"><svg class="trace" viewBox="${Z.join(' ')}" aria-label="Carte du voyage"><g class="textes" aria-hidden="true">${A.textes.filter(t => iro() || t[4] !== 'pique').map(([x, y, t, s, c, dy]) => `<g transform="translate(${x} ${y})"><text y="${dy || 0}" font-size="${s}" class="fixe ${c}">${esc(t)}</text></g>`).join('')}</g><g fill="none" stroke-linejoin="round">${A.jambes.map((d, i) => jambe(d, Moteur.finie(E, v.etapes[i].code))).join('')}</g>${vivants(A, v)}${v.etapes.map((e, i) => repere(e, i, cible)).join('')}<g class="noms" aria-hidden="true">${v.etapes.map(e => { const p = A.points[e.code]; return `<g transform="translate(${p.x} ${p.y})"><g class="fixe">${nom(e, 'de-pres', p.n)}${nom(e, 'de-loin', p.l)}</g></g>`; }).join('')}</g>${oiseau(lieuOiseau(A.points[E.oiseau[v.id] || v.etapes[0].code]))}</svg></div>`;
}
function carteSvg() {
  const A = art(), v = voyage(), cible = courante().code, Z = A.zone; if (A.pays) return carteGrande();
  const pts = v.etapes.map((e, i) => repere(e, i, cible));
  const noms = v.etapes.map(e => { const p = A.points[e.code]; return `<text x="${p.x + (p.nx || 0)}" y="${p.y + 18}" text-anchor="middle" class="nom ${e.code === choisie ? 'choisi' : ''}" data-nom="${e.code}">${esc(p.nom)}</text>`; }).join('');
  const j = A.jambes.map((d, i) => jambe(d, Moteur.finie(E, v.etapes[i].code))).join('');
  const o = lieuOiseau(A.points[E.oiseau[v.id] || v.etapes[0].code]);
  return `<svg class="fond" viewBox="${A.vue.join(' ')}" preserveAspectRatio="xMidYMid meet" aria-label="Carte du voyage"><image href="${parchemin()}" x="${Z[0]}" y="${Z[1]}" width="${Z[2]}" height="${Z[3]}"/><g class="textes" aria-hidden="true">${A.textes.filter(t => iro() || t[4] !== 'pique').map(([x, y, t, s, c]) => `<text x="${x}" y="${y}" font-size="${s}" class="${c}">${esc(t)}</text>`).join('')}</g><g fill="none" stroke-linejoin="round">${j}</g>${vivants(A, v)}${pts.join('')}<g class="noms" aria-hidden="true">${noms}</g>${oiseau(o)}</svg>`;
}
/* Bord déchiré du parchemin, tout autour. */
const BORDS = (() => {
  const m = [6, 8, 5, 7, 9, 6, 7, 4, 6, 8, 7, 5, 8, 6], pas = 11, L = m.length * pas, h = m.map((y, i) => `${i * pas + (i % 3) * 2} ${y}`).join('L') + `L${L} ${m[0]}`, v = m.map((y, i) => `${y} ${i * pas + (i % 3) * 2}`).join('L') + `L${m[0]} ${L}`;
  const motif = (id, w, ht, plein, trait, t = '') => `<pattern id="${id}" width="${w}" height="${ht}" patternUnits="userSpaceOnUse"${t}><path d="${plein}" fill="var(--c-dominante)"/><path d="${trait}" fill="none" stroke="var(--k-bord)" stroke-width="2.500" stroke-opacity=".5"/><path d="${trait}" fill="none" stroke="var(--k-encre)" stroke-width=".9"/></pattern>`;
  return `<svg class="bords" aria-hidden="true"><defs>${motif('bh', L, 13, `M0 0L${h}V0z`, `M${h}`)}${motif('bv', 13, L, `M0 0L${v}H0z`, `M${v}`)}</defs><rect width="100%" height="13" fill="url(#bh)"/><rect y="7" width="13" style="height:calc(100% - 14px)" fill="url(#bv)"/><svg y="100%" overflow="visible"><g transform="scale(1 -1)"><rect width="100%" height="13" fill="url(#bh)"/></g></svg><svg x="100%" overflow="visible"><g transform="scale(-1 1)"><rect y="7" width="13" style="height:calc(100% - 14px)" fill="url(#bv)"/></g></svg></svg>`;
})();
const ROSE = `<svg class="boussole" viewBox="-40 -40 80 80" aria-hidden="true"><circle r="27" fill="var(--k-terre)" stroke="var(--k-encre)" stroke-width="2.500"/><circle r="22.500" fill="none" stroke="var(--k-encre)" stroke-width="1"/><path d="M0-22.500V22.500M-22.500 0H22.500" stroke="var(--k-encre)" stroke-width=".8"/>${[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(a => `<path d="M0-22v5" stroke="var(--k-encre)" stroke-width="1.500" transform="rotate(${a})"/>`).join('')}${[45, 135, 225, 315].map(a => `<path d="M0-19L4-4 0 0-4-4z" fill="var(--k-ombre)" transform="rotate(${a})"/>`).join('')}${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0-31L5.500-5.500 0 0z" fill="var(--k-ombre)"/><path d="M0-31L-5.500-5.500 0 0z" fill="var(--k-clair)" stroke="var(--k-encre)" stroke-width="1"/></g>`).join('')}<path d="M0-31L5.500-5.500 0 0-5.500-5.500z" fill="var(--k-croix)" stroke="var(--k-encre)" stroke-width="1"/><g text-anchor="middle" class="points-cardinaux"><text y="-32.500">N</text><text y="39.500">S</text><text x="35" y="3">E</text><text x="-35" y="3">O</text></g></svg>`;
function etiquette() {
  const v = voyage(), e = M_.etape(choisie), f = Moteur.finie(E, e.code), n = suivi_(e.code), p = Moteur.partieSuivante(E, e.code), rep = enPause();
  const texte = e.bientot ? (iro() ? e.note : `Thème : ${e.th}.`) : f ? `Carte écrite${E.e[e.code].le ? ' le ' + dateFr(E.e[e.code].le) : ''}. L'autocollant est dans la valise.` : p === 'p' ? Repliques.dire('zelie', 'reste', { ironie: iro() }) : n.length ? `Prochaine partie : ${Moteur.PARTIES[p]}.` : iro() ? e.note : `Thème : ${e.th}.`;
  const voisin = d => v.etapes[(e.i + d + v.etapes.length) % v.etapes.length].code;
  const bouton = e.bientot && !rep ? '<button class="btn s large" disabled>En préparation</button>' : rep ? `<button class="btn p large" data-a="reprendre">${ic('play', 1)}Reprendre</button>` : f ? `<button class="btn s large" data-a="etape" data-e="${e.code}">Revoir l'étape</button>` : `<button class="btn p large" data-a="partie" data-e="${e.code}" data-n="${p}">${p === 'p' ? 'Écrire la carte' : n.length ? 'Continuer' : 'Commencer'}</button>`;
  return `<button class="mini-carte ${f ? '' : 'sepia'}" data-a="etape" data-e="${e.code}" aria-label="Voir l'étape ${esc(e.lieu)}"><img src="${image('cartes', e.code)}" alt=""></button><div class="g infos"><div class="rang nr"><span class="doux petit g"><b>Étape ${e.i + 1} sur ${v.etapes.length}</b></span><button class="ico fine" data-a="choisir" data-e="${voisin(-1)}" aria-label="Étape précédente">${ic('arrow-left', 1)}</button><button class="ico fine" data-a="choisir" data-e="${voisin(1)}" aria-label="Étape suivante">${ic('arrow-right', 1)}</button></div><h2>${txt(e.lieu)}</h2><p>${txt(e.t)}</p>${points(e.code)}<p class="doux petit g">${txt(rep ? `${rep.titre} : question ${rep.i + 1} sur ${rep.items.length}.` : texte)}</p>${bouton}</div>`;
}
const suivi_ = c => Moteur.parties(c).filter(p => E.e[c]?.n[p] != null);
const points = c => { const n = suivi_(c); return `<div class="points5" role="img" aria-label="${pl(n.length, 'partie')} sur ${Moteur.parties(c).length}">${Moteur.parties(c).map(p => `<i class="${n.includes(p) ? 'on' : ''}"></i>`).join('')}</div>`; };
const dateFr = j => j.split('-').reverse().join('/');
function voler() { // Zélie rejoint l'étape en cours, le long de la route
  const v = voyage(), A = art(), de = E.oiseau[v.id] || v.etapes[0].code, a = courante().code, g = $('#oiseau'); if (!g || de === a) return;
  Camera.reculer(); E.oiseau[v.id] = a; sauver(); const p = lieuOiseau(A.points[de]), q = lieuOiseau(A.points[a]), s = $('.sens', g); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return afficher();
  s.setAttribute('transform', `scale(${q.x >= p.x ? 1 : -1} 1)`); let t0; const cx = (p.x + q.x) / 2, cy = Math.min(p.y, q.y) - 46;
  requestAnimationFrame(function pas(t) { if (!g.isConnected) return; t0 ||= t; const k = Math.min(1, (t - t0) / 2200), u = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, w = 1 - u; g.setAttribute('transform', `translate(${(w * w * p.x + 2 * w * u * cx + u * u * q.x).toFixed(1)} ${(w * w * p.y + 2 * w * u * cy + u * u * q.y).toFixed(1)})`); if (k < 1) requestAnimationFrame(pas); else s.setAttribute('transform', `scale(${q.sens} 1)`); });
}
const VUES = {
  carte() {
    if (!M_.etape(choisie) || M_.etape(choisie).voyage !== voyage()) choisie = courante().code;
    return `<div class="monde ${art().pays ? 'vaste loin' : ''}">${carteSvg()}${BORDS}${ROSE}${art().pays ? '<button class="ico loupe" data-a="loupe"></button>' : ''}<button class="malo-carte" data-a="malo" aria-label="Malo">${Personnages.dessin('malo', 'calme', 0, 'respire')}</button><p class="bulle parole" id="parole" hidden></p></div><section class="etiquette" id="etiquette">${etiquette()}</section>`;
  },
/* ---------- 2. s'entraîner ---------- */
  entrainer() {
    const d = Moteur.dus(E.srs).length, tot = Object.keys(E.srs).length, f = faible(), j = E.jours[Moteur.jour()] || 0, rep = enPause();
    const c = (a, i, t, s, b = '') => `<button class="ligne-carte" ${a}><span class="lead">${ic(i)}</span><span class="g"><b>${t}</b><span class="doux petit">${s}</span></span>${b || ic('caret-right', 1)}</button>`;
    return `<section><div class="rang"><h2 class="g">Aujourd'hui</h2><span class="doux petit"><b>${j}</b> points sur ${E.set.but}</span></div><div class="barre"><i style="width:${Math.min(100, 100 * j / E.set.but)}%"></i></div><div class="pile">${rep ? c('data-a="reprendre"', 'play', 'Reprendre la séance', txt(`${rep.titre} : question ${rep.i + 1} sur ${rep.items.length}`)) : ''}
    ${c('data-a="reviser"', 'arrows-clockwise', 'Révision du jour', d ? 'Tes erreurs et tes mots, au bon moment' : tot ? txt(Repliques.dire('malo', 'rien', { ironie: iro() })) : 'Se remplit avec tes erreurs et tes nouveaux mots', d ? `<span class="badge">${d}</span>` : '')}
    ${c('data-a="faible"', 'target', f ? 'Ton point faible' : 'Le son qui trompe', f ? `${txt(M_.etape(f).t)} · ${Moteur.taux(E, f)} % de réussite` : '-é, -er, -ez, -ais : le piège numéro un')}
    ${c('data-a="melange"', 'shuffle', 'Mélange rapide', 'Dix questions, grammaire et vocabulaire')}
    ${c('data-a="choixsansfin"', 'lightning', 'Sans fin', 'Un thème, autant de questions que tu veux')}</div></section>
    <section><h2>Jouer</h2><div class="jeux">${Jeux.liste.map(x => `<button data-a="jouer" data-j="${x.id}"><span class="vignette">${x.dessin()}</span><b>${txt(x.nom)}</b><span class="doux petit">${txt(x.resume)}</span></button>`).join('')}</div></section>
    <section><h2>Travailler</h2><div class="pile">
    ${c('data-a="conj"', 'gauge', 'Conjugueur', `${Object.keys(VERBES).length} verbes, 9 temps, séries sans fin`)}
    ${c('data-a="dictees"', 'headphones', 'Dictées', Voix.fr() ? 'Écoute et écris sans fautes' : 'Il manque une voix française sur ce téléphone')}
    ${c('data-a="fauxamis"', 'warning', 'Faux amis', "Subir, quitter, rester… les pièges de l'espagnol")}
    ${c('data-a="ecrire"', 'note-pencil', 'Écrire', 'Un texte, à faire corriger par Claude')}</div></section>`;
  },
/* ---------- 3. le carnet ---------- */
  carnet() {
    const ch = (k, t) => `<button class="chip" role="tab" aria-selected="${rayon === k}" data-a="rayon" data-k="${k}">${t}</button>`;
    const lig = (e, a, t, s, x) => `<button class="ligne-carte" ${a}><img class="vig" src="${image('cartes', e.code)}" alt=""><span class="g"><b>${txt(t)}</b><span class="doux petit">${txt(s)}</span></span>${x || ic('caret-right', 1)}</button>`;
    return `<div class="defile" role="tablist">${ch('g', 'Grammaire')}${ch('l', 'Lectures')}${ch('v', 'Vocabulaire')}${ch('c', 'Verbes')}</div>${{
      g: () => `<div class="pile">${pretes().map(e => lig(e, `data-a="fiche" data-e="${e.code}"`, e.t, e.s)).join('')}</div>`,
      l: () => `<div class="pile">${pretes().map(e => { const f = E.e[e.code]?.n.l; return lig(e, `data-a="partie" data-e="${e.code}" data-n="l"`, e.l.t, e.th + (f != null ? ` · ${f} %` : ''), f != null ? ic('check', 1) : ''); }).join('')}</div>`,
      v: () => `<label class="invisible" for="ch">Chercher un mot</label><input class="champ" id="ch" type="search" placeholder="Français ou espagnol" value="${esc(cherche)}" autocomplete="off"><div id="mots">${motsHtml()}</div>`,
      c: () => `<label class="petit doux" for="vb">Verbe</label><select class="champ" id="vb">${Object.keys(VERBES).sort((a, b) => a.localeCompare(b, 'fr')).map(v => `<option ${v === verbe ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select><div id="tabv">${verbeHtml()}</div>`
    }[rayon]()}`;
  },
/* ---------- 4. la valise ---------- */
  valise() {
    const l = finies(), sr = Moteur.serieJours(E.jours), sc = E.colle[E.voyage] || {}, att = l.filter(e => !sc[e.code]), n = l.length;
    const z = !n ? 'valiseVide' : att.length ? 'aColler' : n === voyage().etapes.length ? 'complet' : sr >= 5 && Moteur.hasard(2) ? 'serie' : 'valise', m = !n ? 'valiseVide' : att.length ? 'aColler' : 'valise';
    return `<div class="malle" id="malle">${ciel()}<div class="plan"><p class="serie">${sr > 1 ? `${sr} jours de série` : sr ? '1 jour de série' : 'Pas encore de série'}</p><p class="bulle zdit" id="zdit">${mdt(Repliques.dire('zelie', z, { ironie: iro(), n: z === 'serie' ? sr : pl(n, 'étape') }))}</p><div class="zelie" id="zelie">${Personnages.dessin('zelie', att.length ? 'joie' : 'calme', Math.min(sr, 5), 'respire')}</div>${VALISE}<div class="malo" id="malo">${Personnages.dessin('malo', 'calme', 0, 'respire')}</div><p class="bulle mdit ${att.length ? 'court' : ''}" id="mdit" aria-live="polite">${mdt(Repliques.dire('malo', m, { ironie: iro() }))}</p>${l.map(e => autocollant(e, sc[e.code], att)).join('')}</div></div><div class="deux"><button class="btn s g" data-a="album">Ouvrir la valise</button><button class="btn p g" data-a="partir">${n < voyage().etapes.length && E.oiseau[E.voyage] !== courante().code ? 'Partir pour ' + txt(courante().lieu) : 'Revenir à la carte'}</button></div>`;
  }
};
const APRES = { carte: () => { Camera.monter(art(), E.voyage, choisie); if (!couches.length) setTimeout(voler, 350); }, valise: () => mesurer() };
let rayon = ['g', 'l', 'v', 'c'].includes(Coffre.lire('rayon')) ? Coffre.lire('rayon') : 'g', cherche = '', verbe = 'aller';
const faible = () => Object.keys(E.e).filter(c => E.e[c].h.length >= 8).sort((a, b) => Moteur.taux(E, a) - Moteur.taux(E, b))[0];
const plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
function motsHtml() {
  const q = plat(cherche.trim());
  return pretes().map(e => { const l = e.v.filter(v => !q || plat(v[1] + ' ' + v[2]).includes(q)); return l.length ? `<section><h2>${txt(e.th)}</h2><ul class="liste">${l.map(v => { const b = E.srs[`${e.code}-${v[0]}`]?.[0] || 0; return `<li><span class="g"><b>${txt(v[1])}</b><br><span class="doux">${txt(v[2])}</span></span><span class="boites" role="img" aria-label="Maîtrise ${b} sur 5">${[0, 1, 2, 3, 4].map(k => `<i class="${k < b ? 'on' : ''}"></i>`).join('')}</span>${hp(v[1])}</li>`; }).join('')}</ul></section>` : ''; }).join('') || `<p class="doux">Aucun mot trouvé pour « ${esc(cherche)} ».</p>`;
}
function verbeHtml() {
  const v = VERBES[verbe]; return `<div class="rang"><h2 class="g">${esc(verbe)} <span class="doux petit">${esc(v[0])}</span></h2><span class="badge">${v[1] === 'a' ? 'avoir' : 'être'} + ${esc(v[7])}</span></div><div class="temps">${Object.keys(Moteur.TEMPS).map(t => `<div class="bloc"><h3>${maj1(Moteur.TEMPS[t])}</h3>${[0, 1, 2, 3, 4, 5].map(p => { const f = Moteur.conjuguer(verbe, t, p)[0]; return `<div>${Moteur.sujet(p, f, t === 'S' || t === 'X')}<b>${f}</b></div>`; }).join('')}</div>`).join('')}</div>`;
}
const ficheHtml = e => `<div class="fiche">${e.f.map(b => typeof b === 'string' ? `<p>${mdt(b)}</p>` : b.h ? `<div class="tab"><table><thead><tr>${b.h.map(h => `<th>${mdt(h)}</th>`).join('')}</tr></thead><tbody>${b.r.map(r => `<tr>${r.map(c => `<td>${mdt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : b.x ? `<ul class="exemples">${b.x.map(x => `<li>${mdt(x)}</li>`).join('')}</ul>` : `<div class="piege">${ic('warning')}<p>${mdt(b.w)}</p></div>`).join('')}</div>`;

/* ---------- la valise : dessin et autocollants ---------- */
const ciel = () => {
  const n = document.documentElement.dataset.tema === 'oscuro', d = (k, x, y, w, h, t) => `<image href="${Enluminures.src(k, t)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const et = (x, y, k) => `<path d="M0-5.200L1.300-1.700 5-1.600 2.100.7 3.100 4.200 0 2.100-3.100 4.200-2.100.7-5-1.600-1.300-1.700z" fill="#f6dc8c" transform="translate(${x} ${y}) scale(${k})"/>`;
  return `<svg class="ciel" viewBox="0 0 390 660" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="azur" x2="0" y2="1"><stop stop-color="var(--v-ciel2)"/><stop offset="1" stop-color="var(--v-ciel)"/></linearGradient></defs><rect x="-600" y="-900" width="1590" height="901" fill="var(--v-ciel2)"/><rect x="-600" width="1590" height="270" fill="url(#azur)"/><rect x="-600" y="268" width="1590" height="700" fill="var(--g-pre)"/>${n ? [[34, 146, 1], [200, 16, 1], [372, 150, .8], [18, 226, .9], [326, 12, .8], [330, 160, .7], [60, 238, .6], [-60, 60, 1], [-120, 140, .8], [450, 60, 1], [520, 130, .8]].map(a => et(...a)).join('') : ''}${d(n ? 'lune' : 'soleil', n ? 334 : 324, 28, n ? 56 : 62, n ? 56 : 62)}<g class="derive">${d('nuage', 176, 4, 66, 35, true)}${d('nuage', -8, 134, 52, 27, true)}${d('nuage', 420, 60, 76, 40, true)}</g>${[-2, -1, 1, 2, 0].map(i => d('paysage', i * 390 - .5, 140, 391, 420, true)).join('')}<path d="M-600 552H990v400H-600z" fill="var(--c-dominante)"/><path d="M-600 552H990" stroke="var(--c-trait)" stroke-width="2"/></svg>`;
};
const VALISE = Enluminures.img('coffre', 'coffre');
const COINS = [[24, 296, -8], [109, 290, 5], [194, 298, -5], [278, 290, 6], [30, 372, 6], [116, 378, -6], [200, 370, 4], [280, 376, -7], [22, 448, -5], [106, 452, 7], [192, 446, -4], [276, 452, 5]];
function autocollant(e, p, att) {
  const c = att[0] === e; if (!p && !c) return ''; const [x, y, a, z] = p || [292, 562, 0, 99];
  return `<button class="autocollant ${p ? '' : 'neuf'}" data-colle="${e.code}" aria-label="Autocollant de ${esc(e.lieu)}${p ? '' : ', à coller'}" style="transform:translate(${x}px,${y}px) rotate(${a}deg);z-index:${p ? 5 + Math.min(z, 80) : 99}"><img src="${image('autocollants', e.code)}" alt="" draggable="false"></button>`;
}
let echelle = 1;
function mesurer() { const m = $('#malle'); if (!m) return; echelle = Math.min(m.clientWidth / 390, m.clientHeight / 660); const p = $('.plan', m); p.style.transform = `scale(${echelle})`; p.style.left = (m.clientWidth - 390 * echelle) / 2 + 'px'; p.style.top = (m.clientHeight - 660 * echelle) + 'px'; $('.ciel', m).style.cssText = `width:${390 * echelle}px;height:${660 * echelle}px;left:${(m.clientWidth - 390 * echelle) / 2}px`; }
addEventListener('resize', () => { mesurer(); Camera.recaler(choisie); if (document.activeElement?.id === 'rep') $('#rep').scrollIntoView({ block: 'center' }); }); // le clavier vient de s'ouvrir
const surValise = (x, y) => x > -4 && x < 310 && y > 276 && y < 470;
function poser(code, x, y, a) {
  const c = E.colle[E.voyage] ||= {}, neuf = !c[code], z = 1 + Math.max(0, ...Object.values(c).map(p => p[3])); c[code] = [Math.round(x), Math.round(y), a, Math.min(z, 1e6)]; sauver();
  if (!neuf) return; Son.jouer('colle'); const reste = finies().some(e => !c[e.code]);
  setTimeout(() => { if (page !== 'valise' || couches.length) return; if (reste) return afficher(); $('#zelie').innerHTML = Personnages.dessin('zelie', 'lunettes', Math.min(Moteur.serieJours(E.jours), 5), 'saut'); $('#malo').innerHTML = Personnages.dessin('malo', 'joie', 0, 'saut'); $('#zdit').innerHTML = mdt(Repliques.dire('zelie', 'colle', { ironie: iro() })); const m = $('#mdit'); m.classList.remove('court'); m.innerHTML = mdt(Repliques.dire('malo', 'colle', { ironie: iro() })); }, 260);
}
function premierCoin() { const c = Object.values(E.colle[E.voyage] || {}); return COINS.find(k => !c.some(p => Math.hypot(p[0] - k[0], p[1] - k[1]) < 46)) || COINS[Moteur.hasard(12)]; }
document.addEventListener('pointerdown', ev => {
  const b = ev.target.closest('[data-colle]'); if (!b || ev.button) return; const code = b.dataset.colle, x0 = ev.clientX, y0 = ev.clientY, s = E.colle[E.voyage]?.[code], p = s || [292, 562, 0, 99]; let pos = null;
  try { b.setPointerCapture(ev.pointerId); } catch {}
  const va = v => { const dx = (v.clientX - x0) / echelle, dy = (v.clientY - y0) / echelle; if (!pos && Math.hypot(dx, dy) < 6) return; pos = [p[0] + dx, p[1] + dy]; b.classList.add('tenu'); b.style.zIndex = 100; b.style.transform = `translate(${pos[0]}px,${pos[1]}px) rotate(${p[2]}deg) scale(1.14)`; };
  const pose = (x, y, a) => { b.style.transform = `translate(${x}px,${y}px) rotate(${a}deg)`; };
  const fin = v => {
    b.removeEventListener('pointermove', va); b.removeEventListener('pointerup', fin); b.removeEventListener('pointercancel', fin); b.classList.remove('tenu');
    if (!pos) { if (v.type === 'pointerup') taper(b); return; }
    if (surValise(...pos)) { b.classList.remove('neuf'); pose(pos[0], pos[1], p[2]); poser(code, pos[0], pos[1], p[2]); }
    else if (s) { const x = Math.min(306, Math.max(0, pos[0])), y = Math.min(466, Math.max(280, pos[1])); pose(x, y, p[2]); poser(code, x, y, p[2]); }
    else pose(p[0], p[1], p[2]); // hors de la valise : il revient à sa place
  };
  b.addEventListener('pointermove', va); b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin);
});
function taper(b) { // toucher : coller tout seul, puis tourner
  const code = b.dataset.colle, s = E.colle[E.voyage]?.[code], [x, y, a] = s ? [s[0], s[1], s[2] + 15] : premierCoin();
  b.classList.remove('neuf'); b.style.transform = `translate(${x}px,${y}px) rotate(${a}deg)`; b.style.zIndex = 90; poser(code, x, y, a); if (s) Son.jouer('tic');
}

/* ---------- couches ---------- */
function ouvrirEtape(code) {
  const c = empiler('etape', '', { nom: 'etape', rendre: () => { c.innerHTML = etapeHtml(code); } }); c.innerHTML = etapeHtml(code);
}
const ICONE = { a: 'lightbulb', v: 'cards', b: 'barbell', c: 'target', l: 'article', p: 'envelope-simple', z: 'trophy' };
function etapeHtml(code) {
  const e = M_.etape(code), n = E.e[code]?.n || {}, f = Moteur.finie(E, code), pret = Moteur.parties(code).every(p => p === 'p' || n[p] != null), nv = Moteur.partieSuivante(E, code);
  const sous = { a: `${e.a.length} questions pour comprendre la règle`, v: e.th, b: `${e.b.length + 1} questions, tous les types`, c: e.c ? `${e.c.length + 1} questions, textes à trous compris` : '', l: e.l.t, p: pret || f ? 'Quatre mots à écrire, un autocollant à gagner' : 'Après toutes les autres parties' };
  return `<header class="tete"><button class="ico" data-a="retour" aria-label="Fermer">${ic('x', 1)}</button><h2 class="g centre">Étape ${e.i + 1} sur ${e.voyage.etapes.length}</h2><span class="ico"></span></header><div class="corps"><div class="feuillet"><div class="une grande"><button class="${f ? '' : 'sepia'}" data-a="zoom" data-e="${code}" aria-label="Agrandir la carte postale"><img src="${image('cartes', code)}" alt=""></button><div><p class="doux petit">${txt(e.region)}</p><h1>${txt(e.lieu)}</h1><p><b>${txt(e.t)}</b><br>${txt(e.s)}</p></div></div><p>${txt(e.fait)}</p>
  <button class="btn s large" data-a="fiche" data-e="${code}">${ic('book-bookmark')}Lire la fiche de grammaire</button>
  <ol class="billets">${Moteur.parties(code).map(p => { const ferme = p === 'p' && !pret && !f; return `<li><button class="billet ${n[p] != null ? 'fait' : p === nv ? 'ici' : ''}" data-a="partie" data-e="${code}" data-n="${p}" ${ferme ? 'disabled' : ''}><span class="talon">${ic(ferme ? 'lock-simple' : ICONE[p])}</span><span class="g"><b>${Moteur.PARTIES[p]}</b><span class="petit">${txt(sous[p])}</span></span><b class="note">${n[p] != null ? n[p] + ' %' : p === nv && !ferme ? ic('caret-right', 1) : ''}</b></button></li>`; }).join('')}</ol>
  <button class="btn s large" data-a="sansfin" data-e="${code}">${ic('lightning')}S'entraîner sans fin</button>${e.w ? `<button class="btn s large" data-a="sujet" data-i="${code}">${ic('note-pencil')}Écrire : ${txt(e.w.t)}</button>` : ''}
  ${e.ch ? `<section class="bloc parler"><h2>${txt(e.voyage.id === 'suisse' ? 'En Suisse, on dit' : 'Ici, on dit')}</h2><dl>${e.ch.mots.map(([a, b]) => `<div><dt>${txt(a)}</dt><dd>${txt(b)}</dd></div>`).join('')}</dl>${e.ch.note ? `<p class="petit doux">${mdt(e.ch.note)}</p>` : ''}<p class="petit doux">À reconnaître seulement : tes réponses restent en français commun.</p></section>` : ''}
  ${f ? `<button class="btn t" data-a="partie" data-e="${code}" data-n="z">${ic('trophy')}Bilan : tout mélangé${n.z != null ? ` (${n.z} %)` : ''}</button>` : ''}</div></div>`;
}
function ouvrirZoom(code) {
  const e = M_.etape(code), f = Moteur.finie(E, code);
  const c = empiler('poste nuit', `<header class="tete"><button class="ico" data-a="retour" aria-label="Fermer">${ic('x', 1)}</button><h2 class="g centre">${esc(e.lieu)}</h2><span class="ico"></span></header><div class="scene-carte">${cartePostale(e, { sepia: !f, rempli: true })}</div><div class="bas"><p class="recit">${txt(e.fait)}</p>${f ? `<div class="deux"><button class="btn s g" data-a="tourner">${ic('arrow-clockwise', 1)}Retourner</button>${Voix.fr() ? `<button class="btn s g" data-a="dire" data-t="${esc(Moteur.messageDit(code))}">${ic('speaker-high', 1)}Écouter</button>` : ''}</div>` : ''}</div>`);
  if (f) { $('.verso', c).insertAdjacentHTML('beforeend', cachet(e, E.e[code].le)); ajuster(c); } else $('.dos', c)?.remove();
}
const silhouette = (d, cl = '') => `<svg class="silhouette ${cl}" viewBox="0 0 90 90" aria-hidden="true">${d ? `<path d="${d}" stroke-width="2" stroke-linejoin="round"/>` : '<circle cx="45" cy="45" r="30" fill="none" stroke-width="2.500" stroke-dasharray="6 5"/><path d="M45 32v26M32 45h26" stroke-width="5" stroke-linecap="round"/>'}</svg>`;
const enTete = t => `<header class="tete"><button class="ico" data-a="retour" aria-label="Fermer">${ic('x', 1)}</button><h2 class="g centre">${t}</h2><span class="ico"></span></header>`;
function progresHtml() {
  const js = [...Array(7)].map((_, i) => Moteur.jour(i - 6)), v = js.map(j => E.jours[j] || 0), mx = Math.max(...v, E.set.but), sr = Moteur.serieJours(E.jours), L = 'DLMMJVS', acquis = Object.entries(E.srs).filter(([k, x]) => Moteur.ITEMS[k]?.[1] === 'v' && x[0] >= 3).length;
  return `${enTete('Mes progrès')}<div class="corps"><div class="feuillet"><section class="bloc"><div class="rang"><div class="g"><div class="doux petit">Points cette semaine</div><div class="num">${v.reduce((a, b) => a + b, 0)}</div></div><div class="g"><div class="doux petit">Série en cours</div><div class="num">${pl(sr, 'jour')}</div></div></div><div class="bars">${v.map((n, i) => `<i class="${i === 6 ? 'a' : ''}" style="height:${100 * n / mx}%">${n || i === 6 ? `<b>${n}</b>` : ''}</i>`).join('')}</div><div class="jours">${js.map((j, i) => `<span>${i === 6 ? 'Auj.' : L[new Date(j + 'T12:00').getDay()]}</span>`).join('')}</div></section>
  <div class="trio">${[[E.nb, 'réponses'], [(E.nb ? Math.round(100 * E.bon / E.nb) : 0) + ' %', 'de réussite'], [acquis, 'mots acquis']].map(([n, t]) => `<div class="bloc"><div class="num">${n}</div><div class="doux petit">${t}</div></div>`).join('')}</div>
  <section><h2>Maîtrise par étape</h2><div class="pile12">${pretes().map(e => { const t = Moteur.taux(E, e.code); return `<div><div class="rang petit"><span class="g"><b>${txt(e.lieu)}</b> · ${txt(e.t)}</span><span class="doux">${t === null ? 'à découvrir' : t + ' %'}</span></div><div class="barre"><i style="width:${t ?? 0}%"></i></div></div>`; }).join('')}</div><p class="doux petit">Calculé sur tes 25 dernières réponses par étape.</p></section></div></div>`;
}
function reglagesHtml() {
  const sw = (k, t, s = '') => `<button class="regle" role="switch" aria-checked="${!!E.set[k]}" data-a="regle" data-k="${k}"><span class="g">${t}${s ? `<span class="doux petit">${s}</span>` : ''}</span><span class="sw"></span></button>`, v = Voix.fr();
  const choix = (k, l) => l.map(([x, t]) => `<button class="chip" aria-pressed="${E.set[k] === x}" data-a="choix" data-k="${k}" data-v="${x}">${t}</button>`).join('');
  return `${enTete('Réglages')}<div class="corps"><div class="feuillet"><section><h2>Affichage</h2><div class="bloc"><div class="regle"><span class="g">Thème</span></div><div class="rang tt">${choix('theme', [['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']])}</div></div></section>
  <section><h2>Jeu</h2><div class="bloc"><div class="regle"><span class="g">Points par jour</span><span class="rang nr">${choix('but', [[15, '15'], [30, '30'], [60, '60']])}</span></div>${sw('ironie', 'Ironie de Malo et Zélie', 'La règle de grammaire reste toujours affichée')}${sw('strict', 'Refuser les accents oubliés')}${sw('sons', 'Sons')}${sw('vibre', 'Vibration')}<div class="regle"><span class="g">Voix française<span class="doux petit">${v ? (v.localService ? 'Installée : elle marche sans connexion' : 'Trouvée, mais elle a besoin de connexion') : "Absente. À installer dans les réglages d'Android, « Synthèse vocale »"}</span></span>${hp('Bonjour ! Je suis prête pour les dictées.')}</div></div></section>
  <section><h2>Mes données</h2><p class="doux petit">Tout reste sur ce téléphone. Fais une sauvegarde de temps en temps.</p><div class="pile"><button class="btn s large" data-a="exporter">${ic('download-simple')}Exporter une sauvegarde</button><button class="btn s large" data-a="importer">${ic('upload-simple')}Importer une sauvegarde</button><button class="btn t" data-a="coller">${ic('clipboard-text')}Reprendre mes progrès de l'ancien Déclic</button><button class="btn t" data-a="effacer">${ic('trash')}Effacer mes progrès</button></div></section>
  <section><button class="btn s large" data-a="aide">${ic('question')}Aide</button></section><p class="doux petit">Déclic ${VERSION_APP}. Conjugaisons : données du Lefff. Montagnes suisses : d'après le relief de swisstopo. Icônes : Phosphor. Polices : Manrope, Josefin Sans, Almendra et Patrick Hand (licence OFL).</p></div></div>`;
}
const AIDE = [['map-trifold', 'La carte', "Touche une étape pour la choisir. Chaque étape a cinq ou six parties ; la dernière est la carte postale. Toutes les étapes sont ouvertes : l'ordre est libre. En Suisse, la loupe montre le pays entier ou de près ; de près, fais glisser la carte."], ['envelope-simple', 'Le bec de Malo', 'Chaque bonne réponse ajoute une lettre. Quatre de suite : tournée livrée, trois points de plus. Une erreur, et le bec se vide.'], ['suitcase-rolling', 'La valise', "Une étape finie donne un autocollant. Fais-le glisser sur la valise, touche-le pour le tourner. Les cartes postales sont à l'intérieur."], ['arrows-clockwise', 'La révision', 'Tes erreurs reviennent après un jour, puis trois, sept, seize, trente-cinq et quatre-vingts jours.'], ['flame', 'La série', "L'écharpe de Zélie s'allonge avec tes jours de suite."], ['headphones', 'Sans connexion', "Tout marche en mode avion. Pour les dictées, la voix française doit être installée sur le téléphone."]];
function reglerConj() {
  const c = (l, k, s) => l.map(([v, t]) => `<button class="chip" data-a="cj" data-k="${k}" data-v="${v}" aria-pressed="${s(v)}">${t}</button>`).join('');
  return `<h1>Conjugueur</h1><h3>Temps</h3><div class="rang">${c(Object.entries(Moteur.TEMPS).map(([k, t]) => [k, maj1(t)]), 'temps', v => conj.temps.includes(v))}</div><h3>Verbes</h3><div class="rang">${c(Object.entries(Moteur.GROUPES).map(([k, g]) => [k, g[0]]), 'groupe', v => conj.groupe === v)}</div><h3>Personnes</h3><div class="rang">${c([['tout', 'Toutes'], ['jv', 'Seulement je et vous']], 'pers', v => conj.pers === v)}</div><button class="btn p large" data-a="conjgo">Commencer</button>`;
}
const conj = (() => { const o = Coffre.lire('conj') || {}, t = Array.isArray(o.temps) ? o.temps.filter(x => Object.hasOwn(Moteur.TEMPS, x)) : []; return { temps: t.length ? t : ['P', 'I', 'A'], groupe: Object.hasOwn(Moteur.GROUPES, o.groupe) ? o.groupe : 'tous', pers: o.pers === 'jv' ? 'jv' : 'tout' }; })();
const compter = s => (s.trim().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;
let sujet = null;
function ouvrirSujet(id) {
  sujet = Catalogue.sujets.find(s => s.id === id); const t = Coffre.lire('texte-' + id);
  empiler('redaction', `${enTete(txt(sujet.t))}<div class="corps"><div class="feuillet"><p class="grand">${txt(sujet.c)}</p><p class="petit"><b>À utiliser :</b> ${mdt(sujet.o)}</p>${sujet.e.length ? `<div class="rang">${sujet.e.map(c => `<button class="chip" data-a="fiche" data-e="${c}">Fiche : ${txt(M_.etape(c).lieu)}</button>`).join('')}</div>` : ''}<textarea class="champ long" id="redac" lang="fr" spellcheck="false" placeholder="Écris ici…" aria-label="Ton texte">${esc(typeof t === 'string' ? t : '')}</textarea><p class="doux petit" id="nbmots"></p></div></div><footer class="pied"><button class="btn p large" data-a="copier">${ic('copy', 1)}<span>Copier pour Claude</span></button><p class="doux petit centre">Colle ensuite le texte dans une conversation avec Claude.</p></footer>`); compterMots();
}
const compterMots = () => { $('#nbmots').textContent = `${pl(compter($('#redac').value), 'mot')} · objectif : environ ${sujet.m}`; };
const demande = t => `Corrige ce texte d'un élève hispanophone, niveau ${sujet.n === 'Libre' ? 'B1-B2' : sujet.n}. Consigne : « ${sujet.c} » Donne le niveau atteint, deux points forts, les erreurs les plus importantes (extrait, correction, règle en une phrase), puis le texte corrigé en gardant mon style.\n\nMon texte :\n${t}`;
async function copier(t, b) { try { await navigator.clipboard.writeText(t); } catch { return info('Copie impossible', 'Sélectionne le texte et copie-le à la main.'); } const s = $('span', b), a = s.textContent; s.textContent = 'Copié'; setTimeout(() => { s.textContent = a; }, 1800); }

/* ---------- actions ---------- */
const parId = l => l.map(i => Moteur.deId(i, E.srs[i]?.[0])).filter(Boolean);
async function commencer(code, n) {
  if (n === 'p') return ouvrirMessage(code, Moteur.finie(E, code)); const e = M_.etape(code), go = () => lancer(`${e.lieu} · ${n === 'z' ? 'Bilan' : Moteur.PARTIES[n]}`, Moteur.lecon(code, n), [code, n]);
  if (n === 'a' && E.e[code]?.n.a == null) return montrerFiche(code, true); go();
}
function montrerFiche(code, puis) { const e = M_.etape(code); feuille(`<div class="rang nr"><h1 class="g">${txt(e.t)}</h1><button class="ico" data-a="retour" aria-label="Fermer">${ic('x', 1)}</button></div>${ficheHtml(e)}${puis ? `<button class="btn p large" data-a="apresfiche" data-e="${code}" data-n="a">Passer aux exercices</button>` : couches.some(c => ['seance', 'message'].includes(c.nom)) || sujet && $('#redac') ? '' : `<button class="btn s large" data-a="apresfiche" data-e="${code}" data-n="b">S'exercer sur cette règle</button>`}`); }
const appliquerTheme = () => { const s = E.set.theme === 'auto' ? matchMedia('(prefers-color-scheme:dark)').matches : E.set.theme === 'sombre'; document.documentElement.dataset.tema = s ? 'oscuro' : 'claro'; Enluminures.appliquer(s ? 'oscuro' : 'claro'); $('meta[name=theme-color]').content = s ? '#121714' : '#ebdcc8'; };
const rafraichir = () => { const c = couches.at(-1); c?.rendre?.(); };
function importer(t) {
  const n = Moteur.relire(t); if (!n) return info('Sauvegarde illisible', "Ce n'est pas une sauvegarde de Déclic. Rien n'a été changé.");
  feuille(`<h2>Importer cette sauvegarde ?</h2><p>${pl(Object.values(n.e).filter(x => x.n.p != null).length, 'étape')} finies, ${pl(Object.keys(n.srs).length, 'élément')} en révision, ${Object.values(n.jours).reduce((a, b) => a + b, 0)} points.</p><p class="doux petit">« Ajouter » garde le meilleur des deux. « Remplacer » efface les progrès de ce téléphone.</p><button class="btn p large" data-a="importerok" data-m="fusion">Ajouter à mes progrès</button><button class="btn s large" data-a="importerok" data-m="remplacer">Remplacer</button><button class="btn t" data-a="retour">Annuler</button>`); importer.n = n;
}
Object.assign(Actions, {
  retour: () => history.back(), onglet: d => onglet(d.p), dire: d => Voix.dire(d.t, !!d.l),
  choisir(d) { choisie = d.e; $$('.point').forEach(p => p.classList.toggle('choisi', p.dataset.e === d.e)); $$('.nom').forEach(p => p.classList.toggle('choisi', p.dataset.nom === d.e)); $('#etiquette').innerHTML = etiquette(); Camera.suivre(d.e, d.z); },
  etape: d => M_.etape(d.e).bientot ? ouvrirZoom(d.e) : ouvrirEtape(d.e), partie: d => commencer(d.e, d.n), fiche: d => montrerFiche(d.e), zoom: d => ouvrirZoom(d.e), tourner() { $('.poste.nuit .carton').classList.toggle('dos'); },
  async apresfiche(d) { await fermer(1); const e = M_.etape(d.e); lancer(`${e.lieu} · ${Moteur.PARTIES[d.n]}`, Moteur.lecon(d.e, d.n), [d.e, d.n]); },
  malo: () => parler('malo'), oiseau: () => parler('zelie'), curiosite: d => { const [neutre, pique] = voyage().curiosites[d.k]; parler('malo', iro() ? pique : neutre + '.'); },
  voyages() {
    const c = empiler('voyages', `${enTete('Les voyages')}<div class="corps"><div class="feuillet">${Catalogue.voyages.map(v => `<button class="voyage" data-a="choisirvoyage" data-v="${v.id}">${silhouette(Catalogue.silhouettes[v.id], 'plein')}<span class="g"><b>${txt(v.nom)}</b><span>${pl(v.etapes.filter(e => Moteur.finie(E, e.code)).length, 'étape')} sur ${v.etapes.length} · niveau ${esc(v.niveau)}</span></span></button>`).join('')}${Catalogue.idees.map(v => `<div class="voyage idee">${silhouette(v.d)}<span class="g"><b>${txt(v.nom)}</b><span>${txt(iro() ? v.texte : v.neutre)}</span></span></div>`).join('')}<div class="retour"><div class="acteur respire">${Personnages.dessin('malo', 'calme', 0)}</div><p class="bulle">${mdt(Repliques.dire('malo', 'voyages', { ironie: iro() }))}</p></div></div></div>`); return c;
  },
  async choisirvoyage(d) { E.voyage = d.v; sauver(); choisie = null; await fermer(1); },
  progres() { empiler('', progresHtml()); }, reglages() { const c = empiler('', reglagesHtml(), { rendre: () => { const s = $('.corps', c), y = s.scrollTop; c.innerHTML = reglagesHtml(); $('.corps', c).scrollTop = y; } }); },
  aide() { empiler('', `${enTete('Aide')}<div class="corps"><div class="feuillet">${AIDE.map(([i, t, x]) => `<div class="rang nr haut"><span class="lead">${ic(i)}</span><div class="g"><h3>${txt(t)}</h3><p>${txt(x)}</p></div></div>`).join('')}</div></div>`); },
  reviser() { let l = Moteur.dus(E.srs); if (!l.length) l = Object.keys(E.srs).sort((a, b) => E.srs[a][1] < E.srs[b][1] ? -1 : 1); lancer('Révision du jour', Moteur.melange(parId(l.slice(0, 15)))); },
  faible() { const e = M_.etape(faible()) || pretes()[0]; lancer(e.t, Moteur.melange([...e.a, ...e.b, ...(e.c || [])]).slice(0, 12).map(l => Moteur.deLigne(e, l))); },
  sansfin(d) { const e = M_.etape(d.e); if (couches.at(-1)?.el.classList.contains('feuille')) return fermer(1).then(() => lancerSansFin([e.code], `Sans fin · ${e.lieu}`)); lancerSansFin([e.code], `Sans fin · ${e.lieu}`); },
  async toutsansfin() { await fermer(1); const l = pretes(), c = l.filter(e => suivi_(e.code).length); lancerSansFin((c.length ? c : l.slice(0, 1)).map(e => e.code), 'Sans fin'); },
  choixsansfin() { feuille(`<h1>Sans fin</h1><p class="doux petit">Choisis un thème. Tes erreurs reviennent plus souvent, et tu t'arrêtes quand tu veux.</p><div class="pile"><button class="ligne-carte" data-a="toutsansfin"><span class="lead">${ic('shuffle')}</span><span class="g"><b>Tout mélanger</b><span class="doux petit">Les étapes que tu as commencées</span></span>${ic('caret-right', 1)}</button>${pretes().map(e => `<button class="ligne-carte" data-a="sansfin" data-e="${e.code}"><img class="vig" src="${image('cartes', e.code)}" alt=""><span class="g"><b>${txt(e.t)}</b><span class="doux petit">${txt(e.s)}</span></span>${ic('caret-right', 1)}</button>`).join('')}</div>`); },
  melange() {
    const v = pretes(), c = v.filter(e => suivi_(e.code).length), l = c.length ? c : v.slice(0, 3), t = [];
    for (let i = 0; t.length < 10 && i < 60; i++) { const e = l[Moteur.hasard(l.length)], q = i % 2 ? e.a : [...e.b, ...(e.c || [])], it = i % 5 < 3 ? Moteur.deLigne(e, q[Moteur.hasard(q.length)]) : Moteur.deMot(e, e.v[Moteur.hasard(e.v.length)], 'phrase'); if (!t.some(x => x.id === it.id)) t.push(it); } lancer('Mélange rapide', t);
  },
  dictees() { if (!Voix.fr()) return info('Il manque une voix française', "Dans les réglages d'Android, cherche « Synthèse vocale » et installe le français. Les dictées marcheront ensuite, même sans connexion."); lancer('Dictées', Moteur.melange(pretes().flatMap(e => e.d.map(l => Moteur.dictee(e, l)))).slice(0, 6)); },
  fauxamis: () => lancer('Faux amis', Moteur.melange(Catalogue.fauxAmis).slice(0, 12).map(Moteur.fauxAmi)),
  conj() { feuille(reglerConj()); },
  cj(d) { if (d.k === 'temps') { const t = conj.temps, n = t.includes(d.v) ? t.filter(x => x !== d.v) : [...t, d.v]; if (n.length) conj.temps = n; } else conj[d.k] = d.v; Coffre.ecrire('conj', conj); const b = $('.boite', couches.at(-1).el), y = b.scrollTop; b.innerHTML = reglerConj(); b.scrollTop = y; },
  async conjgo() { await fermer(1); lancer('Conjugueur', Moteur.serieConj(conj)); },
  ecrire() { empiler('', `${enTete('Écrire')}<div class="corps"><div class="feuillet"><p class="doux">Claude ne peut pas corriger ici, même avec une connexion. Écris, puis copie ton texte : la consigne de correction est déjà dedans. Ton brouillon reste sur ce téléphone.</p><div class="pile">${Catalogue.sujets.map(s => `<button class="ligne-carte" data-a="sujet" data-i="${s.id}"><span class="lead petit">${s.n === 'Libre' ? ic('note-pencil') : s.n}</span><span class="g"><b>${txt(s.t)}</b><span class="doux petit">${txt(s.c)}</span></span>${Coffre.lire('texte-' + s.id) ? '<span class="badge">Brouillon</span>' : ic('caret-right', 1)}</button>`).join('')}</div></div></div>`); },
  sujet: d => ouvrirSujet(d.i), copier(d, b) { copier(demande($('#redac').value.trim()), b); },
  rayon(d) { rayon = d.k; Coffre.ecrire('rayon', rayon); afficher(true); },
  album() {
    const v = voyage(), n = finies().length; empiler('album', `<div class="doublure"><header class="tete"><button class="ico" data-a="retour" aria-label="Refermer la valise">${ic('x', 1)}</button><div class="g"><h2>Dans la valise</h2><p class="petit">${pl(n, 'carte')} sur ${v.etapes.length}${n ? '. Touche-en une.' : ''}</p></div></header><div class="sangle"><i></i></div><div class="casiers">${v.etapes.map((e, i) => Moteur.finie(E, e.code) ? `<button style="--r:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg" data-a="zoom" data-e="${e.code}" aria-label="Agrandir la carte de ${esc(e.lieu)}"><img src="${image('cartes', e.code)}" alt=""></button>` : `<div><b>${i + 1}</b><span>${txt(e.lieu)}</span></div>`).join('')}</div><div class="sangle"></div><button class="btn p large" data-a="retour">Refermer la valise</button></div>`);
  },
  partir() { choisie = courante().code; onglet('carte'); },
  regle(d) { E.set[d.k] = !E.set[d.k]; sauver(); if (d.k !== 'sons' || E.set.sons) Son.jouer('tic'); rafraichir(); },
  choix(d) { E.set[d.k] = d.k === 'but' ? +d.v : d.v; sauver(); appliquerTheme(); rafraichir(); },
  exporter() { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([Moteur.exporter(E)], { type: 'application/json' })); a.href = u; a.download = `declic-sauvegarde-${Moteur.jour()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  importer: () => $('#fichier').click(),
  coller() { feuille(`<h2>Reprendre mes progrès</h2><p>Dans l'ancien Déclic, ouvre Progrès et touche « Copier mes progrès ». Colle le code ici.</p><textarea class="champ" id="code" rows="4" aria-label="Code de progression" autocomplete="off" spellcheck="false"></textarea><button class="btn p large" data-a="collerok">Continuer</button><button class="btn t" data-a="retour">Annuler</button>`); },
  async collerok() { const t = $('#code').value; await fermer(1); importer(t); },
  async importerok(d) { const n = importer.n; if (!n) return; const theme = E.set; E = d.m === 'fusion' ? Moteur.fusion(E, n) : n; if (d.m === 'fusion') E.set = theme; importer.n = null; Coffre.ecrire('seance', null); sauver(); appliquerTheme(); choisie = null; await fermer(1); info('Progrès importés', 'Bonne route.'); },
  effacer() { feuille(`<h2>Effacer tous tes progrès ?</h2><p>Points, série, révisions, brouillons et autocollants seront supprimés de ce téléphone. C'est définitif.</p><button class="btn p large" data-a="retour">Garder mes progrès</button><button class="btn s large" data-a="effacerok">${ic('trash')}Tout effacer</button>`); },
  async effacerok() { const s = E.set; Coffre.vider(); E = Moteur.etat(); E.set = s; sauver(); choisie = null; await fermer(couches.length); }
});
let muet;
function parler(qui, texte) { const p = $('#parole'); if (!p) return; p.innerHTML = mdt(texte || Repliques.dire(qui, 'carte', { ironie: iro(), propres: voyage().repliques?.[qui] })); p.className = 'bulle parole ' + qui; p.hidden = false; clearTimeout(muet); muet = setTimeout(() => { p.hidden = true; }, 4200); }

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { if (!b.disabled) Actions[b.dataset.a]?.(b.dataset, b); return; } if (e.target.classList?.contains('feuille')) history.back(); });
document.addEventListener('pointerdown', e => { if (e.target.closest('.accents')) e.preventDefault(); });
document.addEventListener('input', e => { const c = e.target; if (c.id === 'rep' || c.classList.contains('blanc')) majPret(); else if (c.id === 'ch') { cherche = c.value; $('#mots').innerHTML = motsHtml(); } else if (c.id === 'redac') { Coffre.ecrire('texte-' + sujet.id, c.value || null); compterMots(); } });
document.addEventListener('change', async e => { if (e.target.id === 'vb') { verbe = e.target.value; $('#tabv').innerHTML = verbeHtml(); } else if (e.target.id === 'fichier') { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 5e6) return info('Fichier trop grand', "Ce n'est pas une sauvegarde de Déclic."); importer(await f.text()); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && couches.length) return history.back();
  const c = e.target.closest?.('[data-colle],g[data-a]');
  if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return c.dataset.colle ? taper(c) : c.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if (!Q || Q.fini || couches.at(-1)?.nom !== 'seance') return;
  if (e.key === 'Enter' && e.target.classList.contains('blanc') && !e.isComposing) { e.preventDefault(); const l = $$('.blanc', Q.el), v = l.slice(l.indexOf(e.target) + 1).concat(l).find(x => !x.value.trim()); if (v) v.focus(); else Actions.verifier(); return; }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && (e.target.id === 'rep' || e.target.dataset?.a === 'opt')) { e.preventDefault(); if (!$('[data-a="verifier"]')?.disabled) Actions.verifier(); }
  else if (Q.it.k === 'q' && /^[1-4]$/.test(e.key)) $$('.choix .opt')[e.key - 1]?.click();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) Voix.taire(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { appliquerTheme(); if (!couches.length) afficher(); });

/* ---------- démarrage ---------- */
appliquerTheme(); history.replaceState({ n: 0, o: 'carte' }, ''); afficher(true); document.documentElement.classList.add('pret');
try { speechSynthesis.addEventListener('voiceschanged', () => { if (!couches.length && document.activeElement?.id !== 'ch') afficher(); }, { once: true }); } catch {}
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) {
  const avant = !!navigator.serviceWorker.controller; let fait = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!avant || fait) return; fait = true; if (couches.length) aRecharger = true; else location.reload(); }); // jamais au milieu d'un exercice
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
