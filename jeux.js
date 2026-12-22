/* Déclic · jeux.
   AJOUTER UN JEU : Jeux.ajouter({ id, nom, resume, dessin, lancer }). Il apparaît tout seul dans S'entraîner. */
'use strict';
const Jeux = { liste: [], ajouter(j) { this.liste.push(j); } };

/* ================================================================ 1. Le message de la carte postale */
Jeux.ajouter({ id: 'message', nom: 'Le message', resume: 'Remplis une carte postale',
  dessin: () => Enluminures.img('message', '', true),
  lancer() { const l = voyage().etapes, f = l.filter(e => Moteur.finie(E, e.code)); ouvrirMessage((f.length ? f : l.slice(0, 1))[Moteur.hasard(f.length || 1)].code, true); } });

let P = null; // partie en cours : étape, trou, lettres dans le bec
const perfo = [...Array(12)].map((_, i) => `<circle cx="${i * 6}" cy="0" r="2.300"/><circle cx="${i * 6}" cy="84" r="2.300"/>`).join('') + [...Array(15)].map((_, i) => `<circle cx="0" cy="${i * 6}" r="2.300"/><circle cx="66" cy="${i * 6}" r="2.300"/>`).join('');
const timbre = () => `<svg class="timbre" viewBox="0 0 66 84" aria-hidden="true"><rect width="66" height="84" fill="#fff"/><rect x="6" y="6" width="54" height="72" fill="#8fb8be"/><svg x="8" y="10" width="50" height="58" viewBox="26 -22 410 500">${Personnages.dessin('malo', 'calme', 1).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg><rect x="6" y="64" width="54" height="14" fill="#2c4a62"/><text x="33" y="74.500" text-anchor="middle" font-size="9" font-weight="800" fill="#fdf6e6">DÉCLIC</text><g fill="#fdf6e6">${perfo}</g></svg>`;
const ROMAIN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
function cachet(e, le) {
  const [a, m, j] = (le || Moteur.jour()).split('-');
  return `<svg class="cachet" viewBox="0 0 150 90" aria-hidden="true"><g fill="none" stroke="#a3361f" stroke-width="2.400"><circle cx="45" cy="45" r="40"/><circle cx="45" cy="45" r="25" stroke-width="1.600"/><path d="M88 24q10-7 20 0t20 0 20 0M90 36q10-7 20 0t20 0 18 0M91 48q10-7 20 0t20 0 18 0M90 60q10-7 20 0t20 0 18 0M87 72q10-7 20 0t20 0 20 0"/></g><path id="arc-${e.code}" d="M15.500 45a29.500 29.500 0 0 1 59 0" fill="none"/><g font-weight="800" fill="#a3361f"><text font-size="8" text-anchor="middle"><textPath href="#arc-${e.code}" startOffset="50%">${esc(e.cachet)}</textPath></text><text x="45" y="43" font-size="11.500" text-anchor="middle">${+j} ${ROMAIN[m - 1]}</text><text x="45" y="56" font-size="11.500" text-anchor="middle">${a}</text></g></svg>`;
}
/* Verso de la carte. rempli : tous les mots sont écrits. */
function verso(e, rempli, n = 0) {
  const v = e.voyage, m = Moteur.message(e.code);
  return `<div class="adresse"><div><b>CARTE POSTALE</b>${v.destinataire.map(l => `<span>${esc(l)}</span>`).join('')}</div>${timbre()}</div><hr><div class="message">${esc(v.bonjour)}<br>${m.morceaux.map(x => typeof x === 'string' ? nb(esc(x)) : rempli ? `<b>${x.mot === '∅' ? '' : esc(x.mot)}</b>` : `<span class="vide ${x.trou < n ? 'plein' : x.trou === n ? 'ici' : ''}">${x.trou < n ? (x.mot === '∅' ? '–' : esc(x.mot)) : x.trou === n ? '?' : '&nbsp;'}</span>`).join('')}<span class="signe">${esc(v.signature)}</span></div>`;
}
const cartePostale = (e, { face = 0, sepia = false, rempli = false, n = 0 } = {}) => `<div class="carton ${face ? 'dos' : ''}"><div class="tourne"><div class="face recto ${sepia ? 'sepia' : ''}"><img src="${image('cartes', e.code)}" alt="Carte postale : ${esc(e.lieu)}"></div><div class="face verso" lang="fr">${verso(e, rempli, n)}</div></div></div>`;
/* Le message tient toujours dans la carte : on réduit l'écriture si besoin. */
function ajuster(r) { const m = $('.message', r), f = $('.verso', r); if (!m) return; let t = 22; do { m.style.setProperty('--t', t); t -= .5; } while (t > 15 && m.scrollHeight > m.clientHeight + 1); }

function ouvrirMessage(code, revoir = false) {
  const e = M_.etape(code); P = { e, revoir, n: 0, bec: 0, faux: 0, m: Moteur.message(code), etat: '' };
  empiler('poste', `<header class="tete"><button class="ico" data-a="retour" aria-label="Fermer">${ic('x', 1)}</button><h2 class="g centre">Étape ${e.i + 1} · ${esc(e.lieu)}</h2><span class="ico"></span></header><div class="scene-carte">${cartePostale(e, { sepia: !revoir && !Moteur.finie(E, code) })}</div><div class="bas"></div>`, { nom: 'message', quitter() { P = null; Voix.taire(); } });
  ajuster($('.poste')); majMessage('recto');
}
function majMessage(phase, aide = '', humeur = '') {
  const b = $('.poste .bas'), { e, m, n } = P, iro = E.set.ironie; P.phase = phase;
  if (phase === 'recto') b.innerHTML = `<p class="recit">${txt(e.fait)}</p><button class="btn p large" data-a="ecrirecarte">Retourner et écrire</button>`;
  else if (phase === 'final') b.innerHTML = `<p class="recit">${txt(e.fait)}</p><button class="btn p large" data-a="finmessage">${P.revoir ? 'Terminer' : "Voir l'autocollant gagné"}</button>`;
  else {
    const fini = n === m.n, t = m.trous[n] || [];
    const dit = aide || (fini ? mdt(Repliques.dire('malo', 'posee', { ironie: iro })) : (n ? ['', 'Exact ! ', 'Bien vu ! ', 'Parfait ! '][Math.min(n, 3)] : '') + mdt(t[0]) + (iro ? ` <span class="pique">${mdt(t[1])}</span>` : ''));
    b.innerHTML = `<div class="retour"><div class="acteur ${humeur === 'oups' ? 'non' : humeur ? 'saut' : 'respire'}">${Personnages.dessin('malo', humeur === 'oups' ? 'oups' : humeur ? 'joie' : 'calme', P.bec)}</div><div class="g"><div class="bulle" aria-live="polite">${dit}</div><p class="courrier">${P.bec ? `${pl(P.bec, 'lettre')} dans le bec` : Repliques.dire('malo', humeur === 'oups' ? 'vide' : 'consigne', { ironie: iro })}${humeur === 'oups' ? `<br>Rappel : ${mdt(t[0])}` : ''}</p></div></div>${fini ? `<button class="btn p large" data-a="voircarte">Voir ma carte</button>` : `<div class="mots">${m.mots.map(w => `<button class="mot" data-a="mot" data-m="${esc(w)}" ${P.m.morceaux.some(x => x.trou < n && x.mot === w) ? 'disabled' : ''}>${w === '∅' ? 'rien' : esc(w)}</button>`).join('')}</div>`}`;
  }
}
Object.assign(Actions, {
  ecrirecarte() { $('.poste .carton').classList.add('dos'); majMessage('jeu'); ajuster($('.poste')); },
  mot(d) {
    const { m, n } = P, t = m.morceaux.find(x => x.trou === n); if (!t) return;
    if (d.m === t.mot) {
      P.n++; P.bec = Math.min(P.bec + 1, 4); Son.jouer(P.n === m.n ? 'fin' : 'bon');
      $('.poste .verso').innerHTML = verso(P.e, false, P.n) + (P.n === m.n ? cachet(P.e, E.e[P.e.code]?.le) : ''); ajuster($('.poste')); majMessage('jeu', '', 'joie');
      if (P.n === m.n) { gagner(P.revoir ? 3 : 10); if (!P.revoir) { const u = suivi(P.e.code), nouveau = u.n.p == null; u.n.p = Math.max(u.n.p ?? 0, Math.round(100 * m.n / (m.n + P.faux))); u.t ||= Date.now(); u.le ||= Moteur.jour(); P.nouveau = nouveau; } sauver(); }
    } else { P.bec = 0; P.faux++; Son.jouer('faux'); const [regle, pique] = m.faux[d.m]; majMessage('jeu', mdt(regle) + (pique && E.set.ironie ? ` <span class="pique">${mdt(pique)}</span>` : ''), 'oups'); }
  },
  voircarte() { const c = $('.poste .carton'); c.classList.remove('dos'); setTimeout(() => $('.recto', c)?.classList.remove('sepia'), 500); majMessage('final'); },
  async finmessage() { const v = P.nouveau; await fermer(couches.length); if (v) onglet('valise'); }
});

/* ================================================================ 2. Le train des mots */
Jeux.ajouter({ id: 'train', nom: 'Le train des mots', resume: 'Accroche les wagons dans le bon ordre',
  dessin: () => Enluminures.img('train', '', true),
  lancer() { lancer('Le train des mots', Moteur.melange(Moteur.trains().filter(x => M_.etape(x.e).voyage === voyage())).slice(0, 8)); } });

/* ================================================================ 3. L'aiguillage : avoir ou être, avant que le wagon n'arrive */
Jeux.ajouter({ id: 'aiguillage', nom: "L'aiguillage", resume: 'Être ou avoir, avant le croisement',
  dessin: () => Enluminures.img('aiguillage', '', true),
  lancer() {
    const r = E.jeux.aiguillage || 0;
    feuille(`<h1>L'aiguillage</h1><p>Un verbe arrive en wagon. Envoie-le vers <b>avoir</b> ou vers <b>être</b> avant le croisement, comme au passé composé.</p><p class="doux petit">${r ? `Ton record : ${pl(r, 'train')}.` : 'Trois erreurs, et la gare ferme.'}</p><button class="btn p large" data-a="gare" data-c="1">${ic('clock')}Contre la montre</button><button class="btn s large" data-a="gare" data-c="0">Tranquille, sans chrono</button>`);
  } });
let G = null;
const FAMILLES = { d: ['e', "Déplacement ou changement d'état, sans complément direct : **être**."], p: ['e', 'Verbe pronominal : toujours **être**.'], c: ['a', 'Il y a un complément direct (quoi ?) : **avoir**.'], a: ['a', "Ce verbe n'est pas dans la liste d'*être* : **avoir**."] };
const RAILS = { t: 'M195 -190V236', a: 'M195 236C195 330 84 330 84 480V620', e: 'M195 236C195 330 306 330 306 480V620' };
function decorGare() { // la prairie est une image ; les voies, l'épée dans la pierre et les bannières restent vivantes
  const enc = '#2e2118', voies = [RAILS.a + 'V900', RAILS.e + 'V900', 'M195 -600V236'], v = (c, l, x = '') => voies.map(d => `<path d="${d}" stroke="${c}" stroke-width="${l}"${x}/>`).join('');
  const rails = 'M183 -600V236C183 322 72 326 72 480V900M207 -600V236C207 338 96 334 96 480V900M183 236C183 338 294 334 294 480V900M207 236C207 322 318 326 318 480V900';
  return `<rect x="-900" y="-900" width="2190" height="2300" fill="var(--g-pre)"/><image href="${Enluminures.src('gare', true)}" x="-60" y="-220" width="510" height="900"/>
  <g fill="none">${v(enc, 53)}${v('var(--g-ballast)', 50)}${v(enc, 42, ' stroke-dasharray="8 8"')}${v('#8a5c34', 39.500, ' stroke-dasharray="5.500 10.500" stroke-dashoffset="-1.250"')}<path d="${rails}" stroke="${enc}" stroke-width="5"/><path d="${rails}" stroke="#c5ccd3" stroke-width="2.200"/></g>
  <g class="levier" transform="translate(140 238)" stroke="${enc}" stroke-width="1.600" stroke-linejoin="round"><path d="M-22 18L-19 4-11-3 2-5 13 1 21 8 23 18Q0 24-22 18z" fill="#cbbd9f"/><path d="M2-5L13 1 21 8 23 18Q14 20 4 20.500L7 8z" fill="#a3937a"/><path d="M-13 3l5 4M-6 13h8" fill="none"/><g class="manche"><path d="M-3.200 2V-24H3.200V2z" fill="#e4e9ee"/><path d="M0 2V-24" fill="none" stroke-width=".9"/><path d="M-12-28H12V-23.500H-12z" fill="#dba632"/><path d="M-2.600-38H2.600V-28H-2.600z" fill="#bd3a24"/><circle cy="-41" r="4" fill="#dba632"/></g><path d="M-7 2Q0-3 8 3L5 8H-5z" fill="#a3937a" stroke-width="1.200"/></g>
  ${[['a', 84, 'AVOIR', '#2c4a62'], ['e', 306, 'ÊTRE', '#5e6b4e']].map(([k, x, t, f]) => `<g class="gare-${k}" stroke="${enc}" stroke-width="1.800" stroke-linejoin="round"><path d="M${x - 62} 326h124v6H${x - 62}z" fill="#c98f4a"/><circle cx="${x - 64}" cy="329" r="5" fill="#dba632"/><circle cx="${x + 64}" cy="329" r="5" fill="#dba632"/><path d="M${x - 56} 332h112v42l-14 9-14-9-14 9-14-9-14 9-14-9-14 9-14-9z" fill="${f}"/><path d="M${x - 56} 337.500h112M${x - 56} 370l14 9 14-9 14 9 14-9 14 9 14-9 14 9 14-9" fill="none" stroke="#dba632" stroke-width="2"/><text x="${x}" y="363" text-anchor="middle" font-size="22" font-weight="800" fill="#fdf6e6" stroke="none" letter-spacing="1">${t}</text></g>`).join('')}`;
}
/* une charrette vue d'en haut, et le verbe sur un parchemin déroulé */
const wagonSvg = v => { const l = Math.max(92, v.length * 10.4 + 30) / 2; return `<g class="voiture" stroke="#2e2118" stroke-width="1.800" stroke-linejoin="round"><path d="M-29-34h7v18h-7zM22-34h7v18h-7zM-29 16h7v18h-7zM22 16h7v18h-7z" fill="#5b3a20"/><rect x="-23" y="-45" width="46" height="90" rx="5" fill="#bd3a24"/><rect x="-17" y="-38" width="34" height="76" rx="2" fill="#c98f4a"/><path d="M-6-38V38M6-38V38" stroke-width="1.100"/><path d="M-23-30H23M-23 30H23" stroke="#dba632" stroke-width="3"/><path d="M${-l} -19Q0-24 ${l} -19V19Q0 24 ${-l} 19z" fill="#fdf6e6"/><path d="M${-l} -19q-9-1-9 7t9 6zM${l} 19q9 1 9-7t-9-6z" fill="#e6d2a8"/><text y="7" text-anchor="middle" font-size="20" font-weight="800" fill="#15171a" stroke="none">${esc(v)}</text></g>`; };
function ouvrirGare(chrono) {
  G = { chrono, score: 0, vies: 3, l: [], no: 0, fin: false, rate: [] };
  empiler('gare', `<header class="tete"><button class="ico" data-a="retour" aria-label="Quitter le jeu">${ic('x', 1)}</button><h2 class="g">L'aiguillage</h2><div class="vies" aria-live="polite"></div></header><div class="plateau"><svg viewBox="0 0 390 440" preserveAspectRatio="xMidYMid meet" overflow="visible" aria-hidden="true">${decorGare()}<path id="r-t" d="${RAILS.t}" fill="none"/><path id="r-a" d="${RAILS.a}" fill="none"/><path id="r-e" d="${RAILS.e}" fill="none"/><g id="wagon"></g></svg><p class="invisible" id="verbe" aria-live="assertive"></p></div><div class="bas"></div>`,
    { nom: 'gare', quitter() { cancelAnimationFrame(G?.raf); G = null; } });
  suivantGare();
}
function voieGare(o = {}) { // tableau de commande
  const g = G; $('.gare .vies').innerHTML = `<b class="score">${g.score}</b>${[0, 1, 2].map(i => `<i class="lampe ${i < g.vies ? 'on' : ''}"></i>`).join('')}<span class="invisible">${pl(g.score, 'train')}, ${pl(g.vies, 'vie')}</span>`;
  $('.gare .bas').innerHTML = o.html || `<p class="phrase centre">${o.phrase ? txt(o.phrase) : `Elle … <i>(${txt(g.v[0])})</i>`}</p><div class="duo"><button class="btn gauche" data-a="aiguiller" data-v="a" ${o.phrase ? 'disabled' : ''}>avoir</button><button class="btn droite" data-a="aiguiller" data-v="e" ${o.phrase ? 'disabled' : ''}>être</button></div>`;
}
const placer = (rail, k) => { const p = $('#r-' + rail), L = p.getTotalLength(), a = p.getPointAtLength(L * k); $('#wagon').setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`); };
function suivantGare() {
  const g = G; if (!g.l.length) g.l = Moteur.melange(Catalogue.aiguillage); g.v = g.l.pop(); g.no++; g.choix = null; g.t = 0; g.der = 0;
  g.duree = g.chrono ? Math.max(2300, 5200 - g.score * 130) : Infinity;
  $('#wagon').innerHTML = wagonSvg(g.v[0]); $('.manche').style.transform = 'rotate(0deg)'; $('#verbe').textContent = g.v[0]; placer('t', 0); voieGare(); cancelAnimationFrame(g.raf); g.raf = requestAnimationFrame(rouler);
}
function rouler(t) {
  const g = G; if (!g) return; const dt = g.der ? Math.min(60, t - g.der) : 0; g.der = t;
  if (document.hidden || couches.at(-1)?.nom !== 'gare') { g.der = 0; g.raf = requestAnimationFrame(rouler); return; } // pause automatique
  if (g.choix && g.t0 < 1) { g.t0 = Math.min(1, g.t0 + dt / 700); placer('t', g.t0); g.raf = requestAnimationFrame(rouler); return; }
  if (g.choix) { g.t += dt / 750; if (g.t < 1) { placer(g.choix, g.t); g.raf = requestAnimationFrame(rouler); } else { placer(g.choix, 1); g.apres(); } return; }
  g.t += dt / (g.chrono ? g.duree : 1400); const max = g.chrono ? 1 : .62;
  if (g.t >= 1 && g.chrono) return juste(null);
  placer('t', Math.min(g.t, max)); g.raf = requestAnimationFrame(rouler);
}
function juste(c) {
  const g = G, [bon, regle] = FAMILLES[g.v[1]], ok = c === bon; cancelAnimationFrame(g.raf);
  if (c) $('.manche').style.transform = `rotate(${c === 'a' ? -42 : 42}deg)`;
  if (ok) { g.score++; if (g.score <= 30) gagner(1); Son.jouer('bon'); voieGare({ phrase: g.v[2] }); g.apres = () => setTimeout(() => { if (G === g) (g.score >= 40 ? finGare : suivantGare)(); }, 500); g.choix = c; g.t0 = g.t; g.t = 0; g.der = 0; g.raf = requestAnimationFrame(rouler); return; }
  g.vies--; g.rate.push(g.v); Son.jouer('faux');
  voieGare({ html: `<div class="retour"><div class="acteur non">${Personnages.dessin('malo', 'oups', 0)}</div><div class="bulle"><p><b>${txt(g.v[2])}</b></p><p>${mdt(regle)}</p></div></div><button class="btn p large" data-a="trainsuivant">${g.vies ? 'Train suivant' : 'Voir le résultat'}</button>` });
  $('#wagon .voiture').classList.add('tremble');
}
function finGare() {
  const g = G, rec = g.chrono && g.score > (E.jeux.aiguillage || 0); if (rec) E.jeux.aiguillage = g.score; sauver(); Son.jouer('fin');
  $('.gare .plateau').hidden = true; $('.gare .bas').classList.add('tout');
  voieGare({ html: `<div class="fin"><div class="medaillon">${Personnages.dessin('malo', g.score >= 10 ? 'joie' : 'calme', Math.min(4, Math.floor(g.score / 5)))}</div><h1>${pl(g.score, 'train')}</h1><p class="bulle">${mdt(Repliques.dire('malo', g.score >= 10 ? 'gareHaut' : 'gareBas', { ironie: E.set.ironie, n: g.score }))}</p>${rec ? '<p><b>Nouveau record.</b></p>' : ''}${g.rate.length ? `<ul class="liste bloc">${g.rate.map(v => `<li><span><b>${txt(v[2])}</b><br><span class="petit">${mdt(FAMILLES[v[1]][1])}</span></span></li>`).join('')}</ul>` : ''}</div><button class="btn p large" data-a="rejouergare">Rejouer</button><button class="btn s large" data-a="retour">Terminer</button>` });
}
Object.assign(Actions, {
  async gare(d) { await fermer(1); ouvrirGare(d.c === '1'); },
  aiguiller(d) { if (G && !G.choix) juste(d.v); }, trainsuivant() { G.vies ? suivantGare() : finGare(); },
  async rejouergare() { const c = G.chrono; await fermer(1); ouvrirGare(c); },
  jouer(d) { Jeux.liste.find(j => j.id === d.j)?.lancer(); }
});
