/* Déclic · séance d'exercices.
   AJOUTER UN TYPE D'EXERCICE : une entrée dans Exercices avec corps (affichage), pret (peut-on vérifier ?) et corriger. */
'use strict';
let S = null, Q = null, derniere = [];
const papier = (it, h) => { const a = M_.etape(it.e); return `<div class="papier">${a && Moteur.finie(E, a.code) ? `<img class="coin" src="${image('autocollants', a.code)}" alt="">` : `<span class="coin cire">${Enluminures.img('sceau')}</span>`}${h}</div>`; };
const trouer = (p, r) => { const l = r ? r.split(' … ') : []; let n = 0; return txt(p).replace(/___/g, () => `<span class="trou">${r ? txt(l[n++] ?? l[0]).replace('∅', '–') : '&nbsp;'}</span>`); };
const accents = `<div class="accents" aria-label="Lettres accentuées">${[..."éèêàùçôîœ'"].map(c => `<button data-a="lettre" data-c="${esc(c)}" tabindex="-1">${esc(c)}</button>`).join('')}</div>`;
const champ = (ph, zone) => `${zone ? `<textarea class="champ" id="rep" rows="2" placeholder="${ph}" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" lang="fr" aria-label="Ta réponse"></textarea>` : `<input class="champ" id="rep" placeholder="${ph}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="fr" enterkeyhint="done" aria-label="Ta réponse">`}${accents}`;
const texteHtml = c => `<div class="texte">${M_.etape(c).l.x.map(p => `<p>${mdt(p).replace(/\{(.+?)\|(.+?)\}/g, (_, m, g) => `<button class="glose" data-a="glose" data-g="${g}">${m}</button>`)}</p>`).join('')}</div>`;
const texteBrut = c => M_.etape(c).l.x.map(p => p.replace(/\{(.+?)\|.+?\}/g, '$1').replace(/\*/g, '')).join(' ');
const ecrit = () => { const it = Q.it; let s = $('#rep')?.value.trim() || ''; if (it.prefixe && !Moteur.juger(s, it.a).ok) { const p = Moteur.norme(it.prefixe), n = Moteur.norme(s); if (n.startsWith(p + ' ') || (p.endsWith("'") && n.startsWith(p))) s = n.slice(p.length).trim(); } return s; };
const jugerEcrit = () => { Q.dit = ecrit(); return Moteur.juger(Q.dit, Q.it.a, E.set.strict); };
const champActif = () => document.activeElement?.matches?.('#rep,.blanc') ? document.activeElement : $('#rep') || $('.blanc', Q?.el);
const ROUES = ['#b5482a', '#2f6386', '#5e6b4e', '#8f5c37', '#1f6f78'];
const loco = Enluminures.img('loco', 'loco');
const Exercices = {
  q: {
    corps: it => `${papier(it, `<p class="phrase">${trouer(it.p)}</p>${it.ctx ? `<p class="contexte">${mdt(it.ctx)}</p>` : ''}`)}<div class="choix">${it.o.map((o, i) => `<button class="opt" data-a="opt" data-i="${i}" aria-pressed="false">${txt(o.replace('∅', 'rien (pas de mot)'))}</button>`).join('')}</div>${it.texte ? `<details class="bloc"><summary><b>Revoir le texte</b></summary>${texteHtml(it.e)}</details>` : ''}`,
    pret: () => Q.sel.length > 0,
    corriger() {
      const it = Q.it; Q.dit = it.o[Q.sel[0]];
      $$('.choix .opt', Q.el).forEach((b, i) => { b.disabled = true; if (it.o[i] === it.a[0]) b.classList.add('juste'); else if (i === Q.sel[0]) b.classList.add('rate'); });
      if (it.p.includes('___')) $('.phrase', Q.el).innerHTML = trouer(it.p, it.a[0]);
      return { ok: Q.dit === it.a[0], r: it.a[0] };
    } },
  t: {
    corps: it => `${papier(it, `<p class="phrase">${trouer(it.p)}</p>${it.indice ? `<p class="contexte">${txt(it.indice)}</p>` : ''}`)}${champ('Ta réponse')}`,
    corriger() { const r = jugerEcrit(); if (r.ok) $('.phrase', Q.el).innerHTML = trouer(Q.it.p, r.r); return r; } },
  r: { corps: it => `${papier(it, `<p class="phrase">${mdt(it.p)}</p>`)}${champ('Écris la nouvelle phrase', 1)}`, corriger: jugerEcrit },
  g: { // texte à trous : un champ par trou, corrigés ensemble
    corps(it) { let n = 0, bout = ''; // bout : « j' » ou « Rendez- », à garder sur la même ligne que le champ
      return `${papier(it, `<p class="contexte"><b>${txt(it.nom)}</b></p><p class="lacunes">${it.morceaux.map((m, i) => { if (!m.r) { bout = it.morceaux[i + 1]?.r ? m.match(/[^\s«]+['-]$/)?.[0] || '' : ''; return txt(bout ? m.slice(0, -bout.length) : m); } const avant = bout; bout = ''; return `<span class="colle">${esc(avant)}<span class="lacune${Math.max(...m.r.map(r => r.length)) + m.i.split(' ')[0].length > 24 ? ' long' : ''}"><input class="blanc" data-n="${n++}" size="${Math.max(6, Math.max(...m.r.map(r => r.length)) + 1)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="fr" enterkeyhint="next" aria-label="Trou ${n} : ${esc(m.i)}"> <i>(${txt(m.i)})</i></span></span>`; }).join('')}</p>`)}${accents}`; },
    pret: () => $$('.blanc', Q.el).every(c => c.value.trim()),
    corriger() {
      let bons = 0, accent = false; const it = Q.it;
      $$('.blanc', Q.el).forEach((c, i) => { const r = Moteur.juger(c.value, it.trous[i].r, E.set.strict), s = document.createElement('span'); s.className = 'corrige ' + (r.ok ? 'juste' : 'rate'); if (r.ok) { bons++; accent ||= !!r.accent; s.textContent = r.r; } else s.innerHTML = `<s>${esc(c.value.trim())}</s> <b>${esc(it.trous[i].r[0])}</b>`; c.parentElement.replaceChildren(s); });
      Q.dit = `${bons} sur ${it.trous.length}`; return { ok: bons === it.trous.length, bons, r: it.a[0], accent };
    } },
  d: {
    corps: it => `<div class="crieur">${Enluminures.img('heraut')}<button class="ecoute" data-a="dire" data-t="${esc(it.p)}" aria-label="Écouter la phrase">${ic('speaker-high')}</button><button class="lent" data-a="dire" data-t="${esc(it.p)}" data-l="1">Lentement</button></div>${champ('Écris la phrase', 1)}`,
    apres: it => Voix.dire(it.p), corriger: jugerEcrit },
  o: {
    corps: it => `<div class="panneau"><span>Départ</span><p class="phrase">${txt(it.p)}</p></div><div class="voie" id="voie" aria-label="Ton train">${loco}</div><div class="quai" id="quai">${it.o.map((m, i) => `<button class="wagon" style="--c:${ROUES[i % 5]}" data-a="wagon" data-i="${i}">${esc(m)}</button>`).join('')}</div>`,
    pret: () => Q.sel.length > 0,
    corriger() {
      Q.dit = Q.sel.map(i => Q.it.o[i]).join(' '); const r = Moteur.juger(Q.dit, Q.it.a, E.set.strict), v = $('#voie', Q.el);
      v.classList.add(r.ok ? 'part' : 'tremble'); if (r.ok) Son.jouer('sifflet'); return r;
    },
    sonBon: false, replique: ok => ok ? 'train' : 'deraille' },
  e: {
    corps(it) {
      let f = false; const mots = it.p.replace(/\[/g, '\u0001').replace(/\]/g, '\u0002').split(' ').map(w => w.split(/(?<=')/).map(m => { if (m.includes('\u0001')) f = true; const x = f; if (m.includes('\u0002')) f = false; return `<button data-a="touche" data-f="${x ? 1 : 0}" aria-pressed="false">${esc(m.replace(/[\u0001\u0002]/g, ''))}</button>`; }).join('')).join('<span>&nbsp;</span>');
      return `${papier(it, `<div class="toucher">${mots}</div>`)}<div id="corr" class="pile" hidden>${champ('La forme correcte')}<div><button class="btn t" data-a="sansmot">Supprimer ce mot</button></div></div>`;
    },
    corriger() { const it = Q.it; if (Q.vide) Q.dit = '∅'; else Q.dit = ecrit(); return !Q.juste ? { ok: false, r: it.a[0] } : Q.vide ? { ok: it.a.includes('∅'), r: it.a[0] } : Moteur.juger(Q.dit, it.a, E.set.strict); } },
  p: {
    corps(it) { const d = Moteur.melange(it.d.map((_, i) => i)); return `<div class="paires">${it.g.map((g, i) => `<button class="opt" data-a="paire" data-c="g" data-i="${i}" aria-pressed="false">${txt(g)}</button><button class="opt" data-a="paire" data-c="d" data-i="${d[i]}" aria-pressed="false">${txt(it.d[d[i]])}</button>`).join('')}</div>`; },
    pied: '<p class="doux petit centre">Touche un mot, puis sa traduction.</p>' },
  lire: {
    corps: it => `<div class="une"><img src="${image('cartes', it.e)}" alt=""><h1>${txt(it.titre)}</h1></div><div class="rang"><p class="doux petit g">Touche un mot souligné pour voir sa traduction.</p>${Voix.fr() ? `<button class="btn s" data-a="lirevoix" data-e="${it.e}">${ic('speaker-high')}Écouter</button>` : ''}</div>${texteHtml(it.e)}`,
    pied: `<button class="btn p large" data-a="lu">J'ai lu le texte</button>`, seul: true }
};

/* ---------- déroulement ---------- */
/* Sans fin : des séries de huit qui s'enchaînent, jusqu'à ce que l'élève s'arrête (ou 200 réponses). */
function lancerSansFin(codes, titre) { const items = Moteur.sansFin(codes, E.srs, 8); S = { titre, items, noeud: null, infini: codes, faits: 0, i: 0, n: 0, bon: 0, bec: 0, pts: 0, ratees: [], pique: 0 }; ouvrirSeance(); }
function lancer(titre, items, noeud = null) {
  items = items.filter(x => x && (x.k !== 'd' || Voix.fr()));
  if (!items.length) return info('Rien à travailler ici', "Commence une étape du voyage : tes mots et tes erreurs arriveront ensuite dans la révision.");
  S = { titre, items, noeud, i: 0, n: items.filter(x => x.k !== 'lire').length, bon: 0, bec: 0, pts: 0, ratees: [], pique: 0 }; ouvrirSeance();
}
/* Une séance en pause ne garde que des identifiants : le contenu est refait à partir des fichiers. */
const garder = () => Coffre.ecrire('seance', S && { titre: S.titre, noeud: S.noeud, l: S.items.map(x => [x.j, x.encore ? 1 : 0]), i: S.i, n: S.n, bon: S.bon, bec: S.bec, pts: S.pts, ratees: S.ratees.map(x => x.j), ...(S.infini ? { infini: S.infini, faits: S.faits } : {}), le: Date.now() });
function enPause() {
  const o = Coffre.lire('seance'); if (!o || !Array.isArray(o.l) || !(Date.now() - o.le < 2 * 864e5)) return null;
  const items = o.l.map(x => { const it = Moteur.deJeton(x?.[0]); return it && x[1] ? { ...it, encore: true } : it; }), nb = x => Number.isInteger(x) && x >= 0 && x <= 400, inf = Array.isArray(o.infini) && o.infini.length && o.infini.every(c => M_.etape(c)) ? o.infini : null;
  if (items.some(x => !x) || !nb(o.i) || o.i < 1 || o.i > items.length || o.i === items.length && !inf || !nb(o.n) || !nb(o.bon) || !nb(o.bec)) return null;
  const c = Array.isArray(o.noeud) && M_.etape(o.noeud[0]) && /^[avbclz]$/.test(o.noeud[1]) ? [o.noeud[0], o.noeud[1]] : null;
  return { titre: String(o.titre || 'Séance').slice(0, 60), items, noeud: c, i: o.i, n: o.n, bon: o.bon, bec: Math.min(o.bec, 3), pts: nb(o.pts) ? o.pts : 0, ratees: (Array.isArray(o.ratees) ? o.ratees : []).map(Moteur.deJeton).filter(Boolean), pique: 0, ...(inf ? { infini: inf, faits: nb(o.faits) ? o.faits : 0 } : {}) };
}
function ouvrirSeance() {
  empiler('seance', `<header class="tete"><button class="ico" data-a="retour" aria-label="Quitter la séance">${ic('x', 1)}</button><div class="route" role="progressbar" aria-label="Avancement"><i></i><span class="avion">${Personnages.dessin('zelie', 'vol')}</span></div><div class="bec" aria-live="polite"></div></header><div class="corps"></div><footer class="pied"></footer>`,
    { nom: 'seance', garde: demanderPause, quitter() { Voix.taire(); S = null; Q = null; } });
  montrer();
}
function majRoute() {
  const c = S.infini ? 100 * (S.faits % 8) / 8 : 100 * S.i / S.items.length, r = $('.route'); $('i', r).style.width = c + '%'; $('.avion', r).style.left = c + '%'; r.setAttribute('aria-valuenow', Math.round(c));
  $('.seance .bec').innerHTML = [0, 1, 2, 3].map(i => `<span class="${i < S.bec ? 'on' : ''}">${ic('envelope-simple', i >= S.bec)}</span>`).join('') + `<b class="invisible">${pl(S.bec, 'lettre')} sur 4</b>`;
}
function montrer() {
  Voix.taire(); if (S.infini && S.i >= S.items.length && S.faits < 200) S.items.push(...Moteur.sansFin(S.infini, E.srs, 8, S.items.slice(-16).map(x => x.id)));
  garder(); if (S.i >= S.items.length) return finir();
  const it = S.items[S.i], X = Exercices[it.k], el = $('.seance .corps'); Q = { it, X, el, fini: false, sel: [], dit: '' }; majRoute();
  el.innerHTML = `<div class="feuillet">${X.seul ? '' : `<h2 class="consigne">${mdt(it.titre)}</h2>`}${X.corps(it)}${X.seul || it.k === 'o' ? '' : `<button class="veilleur" data-a="veilleur" tabindex="-1" aria-hidden="true">${Personnages.dessin('malo', 'calme', S.bec, 'respire')}</button>`}</div>`; el.scrollTop = 0;
  const p = $('.seance .pied'); p.className = 'pied'; p.innerHTML = X.pied || '<button class="btn p large" data-a="verifier" disabled>Vérifier</button>';
  if (el.scrollHeight > el.clientHeight + 1) $('.veilleur', el)?.remove(); // pas de place : Malo se retire
  X.apres?.(it); if (matchMedia('(pointer:fine)').matches) champActif()?.focus();
}
const majPret = () => { const b = $('[data-a="verifier"]'); if (b) b.disabled = !(Q.X.pret ? Q.X.pret() : $('#rep')?.value.trim()); };
function conclure(r) {
  const it = Q.it, code = it.e; Q.fini = true; $$('.veilleur,.murmure', Q.el).forEach(x => x.remove()); document.activeElement?.blur?.();
  $$('input,textarea,.wagon,.toucher button,.accents button,#corr .btn', Q.el).forEach(x => { x.disabled = true; });
  E.nb++; if (r.ok) E.bon++;
  let tournee = false;
  if (!it.encore) {
    if (S.infini) S.faits++;
    if (r.ok) { S.bon++; S.pts++; gagner(1); if (++S.bec === 4) { tournee = true; S.pts += 3; gagner(3); } } else { S.ratees.push(it); S.bec = 0; }
    if (it.k === 'p') it.ids.forEach(id => Moteur.noter(E.srs, id, !Q.err?.has(id), !E.srs[id]));
    else if (it.id) Moteur.noter(E.srs, it.id, r.ok, Moteur.ITEMS[it.id]?.[1] === 'v');
    if (it.id && M_.etape(code)) { const u = suivi(code); u.h = (u.h + (r.ok ? 1 : 0)).slice(-25); u.t = Date.now(); }
    if (!r.ok && it.k !== 'p') S.items.push({ ...it, encore: true, ...(it.k === 'q' ? { o: Moteur.melange(it.o) } : {}) });
  }
  S.i++; const bec = S.bec; if (tournee) S.bec = 0; garder(); S.i--; S.bec = bec; majRoute(); if (tournee) S.bec = 0; sauver();
  if (Q.X.sonBon !== false || !r.ok) Son.jouer(r.ok ? 'bon' : 'faux');
  const bonne = it.k === 'e' ? it.p.replace(/\s?\[(.+?)\]/, r.r === '∅' ? '' : (it.p[it.p.indexOf('[') - 1] === ' ' ? ' ' : '') + r.r) : it.k === 't' ? it.p.replace('___', r.r).replace(/ \([^)]*\)/, '') : r.r;
  const fermee = b => { const x = maj1(b); return /[.?!]$/.test(x) || !/^[ord]$/.test(it.k) ? x : x + '.'; };
  let d = '';
  if (it.k === 'g') d = `${r.ok ? '' : `<p><b>${r.bons} sur ${it.trous.length}.</b> Les corrections sont dans le texte.</p>`}${r.accent ? '<p>Attention aux accents.</p>' : ''}<p>${mdt(it.x)}</p>`;
  else if (it.k !== 'p') {
    if (r.ok && r.accent) d += `<p>Attention aux accents : <b>${txt(r.r)}</b></p>`;
    if (!r.ok || it.k === 'd' || it.k === 'e') d += `<p>${/^[rd]$/.test(it.k) && !r.ok ? Moteur.manquants(Q.dit || '', fermee(r.r)).map(m => m.faux ? `<b class="manque">${txt(m.mot)}</b>` : txt(m.mot)).join(' ') : `<b>${txt(fermee(bonne).replace('∅', '(pas de mot)'))}</b>`}</p>`;
    if (it.k === 'e' && !Q.juste) d += `<p class="petit">L'erreur était dans « ${txt(it.p.match(/\[(.+?)\]/)[1])} ».</p>`;
    if (it.x) d += `<p>${mdt(it.x)}</p>`;
  }
  /* une pique toutes les trois réponses environ, toujours après la règle */
  let q = ''; if (tournee) q = Repliques.dire('malo', 'tournee', { ironie: E.set.ironie });
  else if (E.set.ironie && --S.pique < 0) { q = Repliques.dire('malo', Q.X.replique?.(r.ok) || (r.ok ? 'bravo' : 'oups'), { autres: M_.etape(code)?.piques && !it.texte ? M_.etape(code).piques : [] }); S.pique = 1 + Moteur.hasard(3); }
  const son = it.dire || (/^[ord]$/.test(it.k) ? r.r : '');
  const p = $('.seance .pied'); p.className = 'pied ' + (r.ok ? 'bon' : 'faux');
  p.innerHTML = `<div class="retour"><div class="acteur ${r.ok ? 'saut' : 'non'}">${Personnages.dessin('malo', r.ok ? 'joie' : 'oups', r.ok ? bec : 0)}</div><div class="bulle"><div class="verdict"><span class="pastille">${ic(r.ok ? 'check' : 'x', 1)}</span><b class="g">${r.ok ? ['Exact', 'Bien vu', "C'est ça", 'Parfait'][Moteur.hasard(4)] : it.k === 'p' ? 'À revoir' : it.encore ? 'Pas encore' : 'Pas tout à fait'}</b>${son ? hp(son) : ''}</div>${d ? `<div class="detail">${d}</div>` : ''}${q ? `<p class="pique">${mdt(q)}</p>` : ''}</div></div><button class="btn p large" data-a="suite" id="suite">Continuer</button>`;
  dire(r.ok ? 'Exact' : 'Pas tout à fait'); $('#suite').focus({ preventScroll: true });
}
function finir() {
  const s = S; if (s.infini) s.n = s.faits; const pc = s.n ? Math.min(100, Math.round(100 * s.bon / s.n)) : 100; Coffre.ecrire('seance', null); s.pts += 5; gagner(5);
  if (s.noeud) { const x = suivi(s.noeud[0]); x.n[s.noeud[1]] = Math.max(x.n[s.noeud[1]] ?? 0, pc); x.t ||= Date.now(); }
  sauver(); derniere = s.ratees.filter(x => x.k !== 'p');
  const j = E.jours[Moteur.jour()], att = j >= E.set.but && j - s.pts < E.set.but, sr = Moteur.serieJours(E.jours);
  $('.seance .tete').innerHTML = ''; $('.seance .pied').className = 'pied';
  $('.seance .corps').innerHTML = `<div class="fin"><div class="medaillon">${Personnages.dessin('zelie', pc >= 70 ? 'joie' : pc >= 50 ? 'calme' : 'lunettes', Math.min(sr, 5), 'saut')}</div><h1>${pc >= 90 ? 'Ça a fait déclic !' : pc >= 70 ? 'Belle séance' : 'Ça vient, doucement'}</h1><p class="bulle">${mdt(Repliques.dire('zelie', pc >= 90 ? 'finHaut' : pc >= 50 ? 'finMoyen' : 'finBas', { ironie: E.set.ironie }))}</p>
  <div class="trio">${[[pc + ' %', 'du premier coup'], ['+' + s.pts, 'points'], [sr, sr > 1 ? 'jours de suite' : 'jour de suite']].map(([n, t]) => `<div class="bloc"><div class="num">${n}</div><div class="doux petit">${t}</div></div>`).join('')}</div>${att ? `<p class="doux">Objectif du jour atteint.</p>` : ''}
  ${derniere.length ? `<details class="bloc"><summary><b>${pl(derniere.length, 'point')} à revoir</b></summary><ul class="liste">${derniere.map(x => `<li><span><b>${txt(x.a[0].replace('∅', '(pas de mot)'))}</b><br><span class="petit">${mdt(x.x || '')}</span></span></li>`).join('')}</ul></details>` : ''}</div>`;
  $('.seance .pied').innerHTML = `<button class="btn p large" data-a="retour">Continuer</button>${derniere.length ? '<button class="btn s large" data-a="refaire">Refaire les questions manquées</button>' : ''}`;
  S = null; Q = null; Son.jouer('fin');
}
function demanderPause() {
  if (!S) return false;
  if (S.infini && S.faits) { if (Q.fini) { S.i++; garder(); S.i--; } feuille(`<div class="rang nr"><div class="mini">${Personnages.dessin('malo', 'calme', S.bec)}</div><div class="g"><h2>Arrêter ici ?</h2><p>${pl(S.faits, 'réponse')}, dont ${S.bon} du premier coup.</p></div></div><button class="btn p large" data-a="arreter">Voir mon bilan</button><button class="btn s large" data-a="retour">Continuer</button>`); return true; }
  if (S.i === 0 && !Q.fini) { Coffre.ecrire('seance', null); return false; }
  if (Q.fini) { S.i++; garder(); S.i--; }
  feuille(`<div class="rang nr"><div class="mini">${Personnages.dessin('malo', 'calme', S.bec)}</div><div class="g"><h2>Faire une pause ?</h2><p>${mdt(Repliques.dire('malo', 'pause', { ironie: E.set.ironie }))}</p></div></div><p class="doux petit">Ta séance reste enregistrée deux jours.</p><button class="btn p large" data-a="retour">Rester</button><button class="btn s large" data-a="pause">Mettre en pause</button>`);
  return true;
}
Object.assign(Actions, {
  opt(d, b) { if (Q.fini) return; Q.sel = [+d.i]; $$('.choix .opt', Q.el).forEach(x => x.setAttribute('aria-pressed', x === b)); majPret(); },
  wagon(d) { if (Q.fini) return; Q.sel.push(+d.i); Son.jouer('tic'); formerTrain(); }, detacher(d) { if (Q.fini) return; Q.sel.splice(+d.n, 1); formerTrain(); },
  touche(d, b) { const l = $$('.toucher button', Q.el); Q.juste = d.f === '1'; Q.vide = false; l.forEach(x => x.setAttribute('aria-pressed', Q.juste ? x.dataset.f === '1' : x === b)); $('#corr').hidden = false; const c = $('#rep'); c.placeholder = `À la place de « ${l.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.textContent).join(' ').replace("' ", "'")} »`; c.value = ''; majPret(); c.focus(); },
  sansmot() { Q.vide = true; Actions.verifier(); },
  paire(d, b) {
    if (b.disabled) return; const p = Q.sel[0];
    if (!p || p.dataset.c === b.dataset.c) { p?.setAttribute('aria-pressed', 'false'); if (p === b) { Q.sel = []; return; } Q.sel = [b]; b.setAttribute('aria-pressed', 'true'); return; }
    Q.sel = []; p.setAttribute('aria-pressed', 'false'); Q.err ||= new Set();
    if (p.dataset.i === b.dataset.i) { for (const x of [p, b]) { x.classList.add('parti'); x.disabled = true; } Son.jouer('tic'); Q.nb = (Q.nb || 0) + 1; if (Q.nb === Q.it.g.length) conclure({ ok: Q.err.size === 0 }); }
    else { Q.err.add(Q.it.ids[(p.dataset.c === 'g' ? p : b).dataset.i]); for (const x of [p, b]) { x.classList.remove('secoue'); void x.offsetWidth; x.classList.add('secoue'); } dire("Ce n'est pas la bonne paire"); }
  },
  lettre(d) { const c = champActif(); if (!c || c.disabled) return; c.setRangeText(d.c, c.selectionStart, c.selectionEnd, 'end'); c.focus(); majPret(); },
  verifier() { if (Q && !Q.fini) conclure(Q.X.corriger()); },
  veilleur(d, b) { if (b.nextElementSibling) return b.nextElementSibling.remove(); b.insertAdjacentHTML('afterend', `<p class="bulle murmure">${mdt(Repliques.dire('malo', 'consigne', { ironie: E.set.ironie }))}</p>`); },
  suite() { if (!Q?.fini) return; S.i++; montrer(); }, lu() { S.i++; montrer(); },
  glose(d, b) { feuille(`<h2>${esc(b.textContent)}</h2><p class="grand">${txt(d.g)}</p><div class="rang">${hp(b.textContent)}<button class="btn p g" data-a="retour">Continuer la lecture</button></div>`); },
  lirevoix: d => Voix.dire(texteBrut(d.e)),
  async pause() { await fermer(2, true); },
  async arreter() { await fermer(1); if (S) finir(); },
  async refaire() { const l = derniere; await fermer(1); lancer('Questions manquées', l.map(x => Moteur.deJeton(x.j))); },
  reprendre() { const s = enPause(); if (!s) { Coffre.ecrire('seance', null); return afficher(); } S = s; ouvrirSeance(); },
  oublier() { Coffre.ecrire('seance', null); afficher(); }
});
function formerTrain() {
  $('#voie').innerHTML = loco + Q.sel.map((i, n) => `<button class="wagon" style="--c:${ROUES[i % 5]}" data-a="detacher" data-n="${n}" aria-label="Enlever ${esc(Q.it.o[i])}">${esc(Q.it.o[i])}</button>`).join('');
  $$('#quai .wagon').forEach((b, i) => { const p = Q.sel.includes(i); b.classList.toggle('pris', p); b.disabled = p; }); majPret();
}
