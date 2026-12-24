/* Déclic · moteur : comparer les réponses, fabriquer les exercices, révision espacée, sauvegarde. Sans affichage.
   Il lit tout dans Catalogue : il ne connaît ni la France, ni le nombre d'étapes. */
'use strict';
const Moteur = (() => {
const VB = VERBES, FA = Catalogue.fauxAmis;
const hasard = n => Math.floor(Math.random() * n);
const melange = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const jour = (d = 0) => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

/* ---- index du contenu ---- */
const ETAPES = {}, ITEMS = {}; // code -> étape ; identifiant complet -> [étape, partie, ligne]
for (const v of Catalogue.voyages) for (const e of v.etapes) { ETAPES[e.code] = e; for (const p of ['a', 'b', 'c', 'v', 'd']) for (const l of e[p] || []) ITEMS[`${e.code}-${l[0]}`] = [e, p, l]; }
const FAUX = Object.fromEntries(FA.map(l => [l[0], l]));

/* ---- comparer ---- */
const norme = s => s.toLowerCase().replace(/[’`´]/g, "'").replace(/œ/g, "oe").replace(/[.,!?;:«»"()…]/g, " ").replace(/-/g, " ").replace(/'\s+/g, "'").replace(/\s+/g, " ").trim();
const nu = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const finale = m => (m.match(/(é|ée|és|ées|à|è|ù)$/) || [""])[0];
/* Un accent oublié est toléré, sauf s'il change le mot : pensé/pense, à/a, où/ou. */
function memeSansAccent(a, b) {
  const x = a.split(" "), y = b.split(" ");
  return x.length === y.length && x.every((m, i) => nu(m) === nu(y[i]) && finale(m) === finale(y[i]));
}
const variantes = r => r.split("|");
function juger(saisie, reponses, strict) {
  const s = norme(saisie); if (!s) return { ok: false };
  for (const r of reponses) if (norme(r) === s) return { ok: true, r };
  for (const r of reponses) if (memeSansAccent(s, norme(r))) return { ok: !strict, accent: true, r };
  return { ok: false, r: reponses[0] };
}
/* Mots de la bonne réponse absents de la saisie (plus longue sous-suite commune). */
function manquants(saisie, bonne) {
  const mots = bonne.split(" "), a = norme(saisie).split(" "), b = mots.map(norme), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Set(); let i = 0, j = 0;
  while (i < n && j < m) if (a[i] === b[j]) { ok.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  return mots.map((mot, k) => ({ mot, faux: !ok.has(k) && !!b[k] }));
}

/* ---- conjugaison ---- */
const PRON = ["je", "tu", "elle", "nous", "vous", "ils"], REFL = ["me", "te", "se", "nous", "vous", "se"];
const TEMPS = { P: "présent", I: "imparfait", A: "passé composé", Q: "plus-que-parfait", F: "futur simple", C: "conditionnel présent", D: "conditionnel passé", S: "subjonctif présent", X: "subjonctif passé" };
const COL = { P: 2, I: 3, F: 4, C: 5, S: 6 }, COMPOSE = { A: "P", Q: "I", D: "C", X: "S" };
const voyelle = m => /^[aeiouyhàâéèêëîïôû]/.test(m);
const elide = (p, m) => voyelle(m) && /^(je|me|te|se)$/.test(p) ? p[0] + "'" : p + " ";
function accords(k, p) {
  const e = k + "e", s = /s$/.test(k) ? k : k + "s", es = k + "es";
  return [[k, e], [k, e], [e], [s, es], [k, e, s, es], [s]][p];
}
function conjuguer(inf, t, p) {
  const v = VB[inf]; let formes;
  if (COMPOSE[t]) {
    const aux = v[1] === "a" ? "avoir" : "être", a = VB[aux][COL[COMPOSE[t]]][p];
    formes = v[1] === "a" ? [a + " " + v[7]] : accords(v[7], p).map(x => a + " " + x);
  } else { const f = v[COL[t]][p]; formes = [f]; if (/^(payer|essayer)$/.test(inf) && /ai/.test(f)) formes.push(f.replace(/^(pa|essa)i(e)/, "$1y$2")); }
  if (v[1] === "p") formes = formes.map(f => elide(REFL[p], f) + f);
  return [...new Set(formes)];
}
const sujet = (p, forme, que) => { const s = PRON[p], x = elide(s, forme); return que ? (/^[aeiou]/.test(s) ? "qu'" : "que ") + x : x; };
function exConj(inf, t, p) {
  const f = conjuguer(inf, t, p), que = t === "S" || t === "X", aux = VB[inf][1];
  let x = `*${TEMPS[t]}* de **${inf}** : ${sujet(p, f[0], que)}**${f[0]}**.`;
  if (COMPOSE[t]) x += aux === "a" ? " Auxiliaire **avoir**." : aux === "p" ? " Verbe pronominal : auxiliaire **être**, participe accordé." : " Verbe de la liste d'**être** : le participe s'accorde.";
  else if (p === 0 && (t === "I" || t === "C")) x += " Avec *je* : **-ais**, jamais *-ez*.";
  else if (p === 4 && /ez$/.test(f[0]) && t !== "S") x += " Avec *vous* : **-ez**.";
  return { k: "t", id: `c:${t}:${inf}:${p}`, j: `x|c:${t}:${inf}:${p}`, titre: TEMPS[t][0].toUpperCase() + TEMPS[t].slice(1), p: `${sujet(p, f[0], que)}___ (${inf})`, colle: true, a: f, x, prefixe: sujet(p, f[0], que).trim() };
}
const GROUPES = {
  tous: ["Tous", () => true],
  etre: ["Avec être", v => VB[v][1] === "e"],
  pron: ["Pronominaux", v => VB[v][1] === "p"],
  er: ["En -er", v => /er$/.test(v) && v !== "aller"],
  irr: ["Irréguliers", v => !/er$/.test(v) && !/^(finir|choisir|réussir|réfléchir)$/.test(v) && VB[v][1] === "a" || v === "aller"]
};
function serieConj({ temps, groupe, pers }, n = 12) {
  const vs = Object.keys(VB).filter(GROUPES[groupe][1]), ps = pers === "jv" ? [0, 4] : [0, 1, 2, 3, 4, 5], vus = new Set(), out = [];
  for (let essai = 0; out.length < n && essai < 500; essai++) {
    const it = exConj(vs[hasard(vs.length)], temps[out.length % temps.length], ps[hasard(ps.length)]);
    if (!vus.has(it.id)) { vus.add(it.id); out.push(it); }
  }
  return melange(out);
}


/* ---- exercices : un identifiant donne toujours le même exercice ---- */
const TITRES = { q: 'Choisis la bonne réponse', t: 'Complète la phrase', o: 'Forme le train : traduis en français', e: "Touche l'erreur, puis corrige-la", r: 'Transforme la phrase', g: 'Complète le texte' };
const etoile = s => s.replace(/\*/g, ''), etoiles = s => [...s.matchAll(/\*([^*]+)\*/g)].map(m => m[1]);
function deLigne(e, l) {
  const [n, k, p, r, s, z] = l, b = { k, id: `${e.code}-${n}`, j: `x|${e.code}-${n}`, e: e.code, titre: TITRES[k] };
  if (k === 'q') return { ...b, p, a: [r[0]], o: melange(r), x: s };
  if (k === 't' || k === 'e') return { ...b, p, a: variantes(r), x: s };
  if (k === 'g') { // {réponse|variante::indice} -> trous, dans l'ordre
    const m = r.split(/(\{[^}]+\})/).filter(Boolean).map(x => { if (x[0] !== '{') return x; const [v, i] = x.slice(1, -1).split('::'); return { r: variantes(v), i }; }), t = m.filter(x => x.r);
    return { ...b, nom: p, p: r, morceaux: m, trous: t, a: [t.map(x => x.r[0]).join(' · ')], x: s };
  }
  if (k === 'r') return { ...b, titre: p, p: r, a: variantes(s), x: z };
  return { ...b, p, a: variantes(r), o: melange([...variantes(r)[0].split(' '), ...s]), x: z };
}
function deMot(e, l, mode) {
  const [n, fr, es, ex] = l, b = { id: `${e.code}-${n}`, e: e.code, x: `**${fr}** = ${es}. *${etoile(ex)}*`, dire: etoile(ex) };
  if (mode === 'phrase' && etoiles(ex).length !== 1) mode = 'sens';
  b.j = `m|${b.id}|${mode}`;
  const autres = j => melange(e.v.filter(x => x !== l)).slice(0, 3).map(x => x[j]);
  const m = etoiles(ex);
  if (mode === 'phrase') return { ...b, k: 't', titre: 'Complète avec le bon mot', p: ex.replace(/\*[^*]+\*/, '___'), indice: es, a: [m[0]] };
  if (mode === 'mot') return { ...b, k: 'q', titre: 'Comment dit-on en français ?', p: es, a: [fr], o: melange([fr, ...autres(1)]) };
  return { ...b, k: 'q', titre: 'Que signifie ce mot ?', p: fr, ctx: ex, a: [es], o: melange([es, ...autres(2)]) };
}
const paires = (e, ls) => ({ k: 'p', j: `p|${e.code}|${ls.map(l => l[0])}`, e: e.code, titre: 'Associe les paires', ids: ls.map(l => `${e.code}-${l[0]}`), g: ls.map(l => l[1]), d: ls.map(l => l[2]) });
const dictee = (e, l) => ({ k: 'd', id: `${e.code}-${l[0]}`, j: `x|${e.code}-${l[0]}`, e: e.code, titre: 'Écris ce que tu entends', p: l[1], a: [l[1]], x: '' });
function fauxAmi(l) {
  const [n, fr, es, piege, vrai, ex] = l, autre = FA[(FA.indexOf(l) + 7) % FA.length][2];
  return { k: 'q', id: `fa-${n}`, j: `x|fa-${n}`, titre: 'Faux ami ou pas ?', p: fr, ctx: ex, a: [es], o: melange([es, piege, autre]), x: `**${fr}** = ${es}. Pour dire « ${piege} » : **${vrai}**.`, dire: etoile(ex) };
}
function deId(id, boite = 0) {
  if (ITEMS[id]) { const [e, p, l] = ITEMS[id]; return p === 'v' ? deMot(e, l, boite < 1 ? 'sens' : boite < 2 ? 'mot' : 'phrase') : p === 'd' ? dictee(e, l) : deLigne(e, l); }
  let m = /^fa-(f\d+)$/.exec(id); if (m && FAUX[m[1]]) return fauxAmi(FAUX[m[1]]);
  m = /^c:([PIAQFCDSX]):(.+):([0-5])$/.exec(id); if (m && Object.hasOwn(VB, m[2])) return exConj(m[2], m[1], +m[3]);
  return null;
}
const prendre = (l, n) => melange(l).slice(0, n), ligne = e => l => deLigne(e, l);
const question = (e, [n, p, o, x]) => ({ k: 'q', j: `r|${e.code}|${n}`, e: e.code, titre: 'Compréhension du texte', p, a: [o[0]], o: melange(o), x, texte: true });
const lecture = e => [{ k: 'lire', j: `l|${e.code}`, e: e.code, titre: e.l.t }, ...e.l.q.map(l => question(e, l))];
function deJeton(j) {
  const [t, a, b] = String(j).split('|'), e = Object.hasOwn(ETAPES, a) ? ETAPES[a] : null;
  if (t === 'x') return deId(a);
  if (t === 'm') return ITEMS[a]?.[1] === 'v' && ['sens', 'mot', 'phrase'].includes(b) ? deMot(ITEMS[a][0], ITEMS[a][2], b) : null;
  if (!e) return null;
  if (t === 'l') return lecture(e)[0];
  if (t === 'r') { const l = e.l.q.find(x => x[0] === b); return l ? question(e, l) : null; }
  if (t === 'p') { const l = String(b).split(',').map(n => e.v.find(x => x[0] === n)); return l.length > 1 && l.every(Boolean) ? paires(e, l) : null; }
  return null;
}
/* Parties d'une étape. La carte postale (p) a son propre écran ; le bilan (z) est facultatif. */
const PARTIES = { a: 'Découvrir', v: 'Vocabulaire', b: 'Pratiquer', c: 'Approfondir', l: 'Lecture', p: 'Carte postale' };
const parties = code => Object.keys(PARTIES).filter(p => p !== 'c' || ETAPES[code]?.c); // « Approfondir » n'existe que si l'étape a une liste c
function lecon(code, n) {
  const e = ETAPES[code], L = ligne(e), V = m => l => deMot(e, l, m);
  if (n === 'a') return e.a.map(L);
  if (n === 'b') return [...melange(e.b).map(L), dictee(e, e.d[0])];
  if (n === 'c') return [...melange(e.c).map(L), dictee(e, e.d[1])];
  if (n === 'l') return lecture(e);
  if (n === 'v') { const o = melange(e.v); return [paires(e, o.slice(0, 5)), ...o.slice(0, 3).map(V('mot')), paires(e, o.slice(5, 10)), ...o.slice(5, 8).map(V('mot')), ...o.slice(10, 14).map(V('sens')), ...o.slice(0, 5).map(V('phrase'))]; }
  const av = e.i ? e.voyage.etapes[hasard(e.i)] : null;
  return melange([...prendre(e.a, 3).map(L), ...prendre([...e.b, ...(e.c || [])], 6).map(L), ...prendre(e.v, 3).map(V('phrase')), dictee(e, e.d[Math.min(e.d.length - 1, 1 + hasard(2))]), ...(av ? [deLigne(av, av.b[hasard(av.b.length)])] : [])]);
}
/* Le message de la carte postale : morceaux de texte et trous, dans l'ordre. */
function message(code) {
  const m = ETAPES[code].m; let n = 0;
  return { morceaux: m.texte.split(/(\{[^}]+\})/).filter(Boolean).map(t => t[0] === '{' ? { trou: n++, mot: t.slice(1, -1) } : t), n, ...m };
}
const messageDit = code => { const v = ETAPES[code].voyage; return `${v.bonjour} ${ETAPES[code].m.texte.replace(/\{(.+?)\}/g, (_, m) => m === '∅' ? '' : m).replace(/ {2,}/g, ' ')} ${v.signature}.`; };
/* Entraînement sans fin : les erreurs reviennent plus souvent, les exercices à écrire aussi. « eviter » : les derniers vus. */
function sansFin(codes, srs, n, eviter = []) {
  const l = codes.flatMap(c => { const e = ETAPES[c]; return e ? [...e.a, ...e.b, ...(e.c || [])].map(x => [e, x, srs[`${c}-${x[0]}`] ? 7 - 1.2 * srs[`${c}-${x[0]}`][0] : x[1] === 'q' ? 1 : 2.2]) : []; });
  let r = l.filter(([e, x]) => !eviter.includes(`${e.code}-${x[0]}`)); if (r.length < n) r = l; const out = [];
  while (out.length < n && r.length) { let t = Math.random() * r.reduce((s, x) => s + x[2], 0), i = 0; while (i < r.length - 1 && (t -= r[i][2]) > 0) i++; out.push(deLigne(r[i][0], r[i][1])); r = r.filter((_, k) => k !== i); }
  return out;
}
const trains = () => Object.values(ITEMS).filter(([, , l]) => l[1] === 'o').map(([e, , l]) => deLigne(e, l));

/* ---- progression ---- */
const etat = () => ({ v: 1, maj: 0, set: { but: 30, strict: false, sons: true, vibre: true, ironie: true, theme: 'auto' }, voyage: Catalogue.voyages[0].id, jours: {}, e: {}, srs: {}, nb: 0, bon: 0, colle: {}, oiseau: {}, jeux: {} });
const finie = (E, code) => E.e[code]?.n.p != null;
const partieSuivante = (E, code) => parties(code).find(p => E.e[code]?.n[p] == null) || null;
const etapeSuivante = (E, v) => v.etapes.find(e => !finie(E, e.code)) || null;
const taux = (E, code) => { const h = E.e[code]?.h || ''; return h.length ? Math.round(100 * [...h].filter(c => c === '1').length / h.length) : null; };

/* ---- révision espacée : [boîte, jour prévu, date de la note] ---- */
const ECART = [1, 3, 7, 16, 35, 80];
function noter(srs, id, ok, force) {
  const x = srs[id]; if (!x && ok && !force) return;
  const b = ok ? Math.min((x ? x[0] : 0) + 1, 5) : 0; srs[id] = [b, jour(ECART[b]), Date.now()];
}
const dus = srs => { const j = jour(); return Object.keys(srs).filter(i => srs[i][1] <= j).sort((a, b) => srs[a][1] < srs[b][1] ? -1 : 1); };
function serieJours(jours) { let n = 0, d = jours[jour()] ? 0 : -1; while (jours[jour(d)]) { n++; d--; } return n; }

/* ---- sauvegarde : tout ce qui est relu est contrôlé, le reste est ignoré ---- */
const ent = (x, a, b, d) => Number.isInteger(x) && x >= a && x <= b ? x : d, obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, JOUR = /^\d{4}-\d\d-\d\d$/;
function propre(o) {
  const r = etat(); o = obj(o); const s = obj(o.set);
  r.maj = ent(o.maj, 0, 1e15, 0); r.nb = ent(o.nb, 0, 1e9, 0); r.bon = Math.min(ent(o.bon, 0, 1e9, 0), r.nb);
  if ([15, 30, 60].includes(s.but)) r.set.but = s.but;
  for (const k of ['strict', 'sons', 'vibre', 'ironie']) if (typeof s[k] === 'boolean') r.set[k] = s[k];
  if (['auto', 'clair', 'sombre'].includes(s.theme)) r.set.theme = s.theme;
  if (Catalogue.voyages.some(v => v.id === o.voyage)) r.voyage = o.voyage;
  for (const [j, n] of Object.entries(obj(o.jours))) if (JOUR.test(j) && ent(n, 1, 1e6, 0)) r.jours[j] = n;
  for (const [c, x] of Object.entries(obj(o.e))) if (Object.hasOwn(ETAPES, c)) {
    const n = {}; for (const p of [...Object.keys(PARTIES), 'z']) { const q = ent(obj(obj(x).n)[p], 0, 100, null); if (q !== null) n[p] = q; }
    r.e[c] = { n, h: /^[01]{0,25}$/.test(obj(x).h) ? x.h : '', t: ent(obj(x).t, 0, 1e15, 0), ...(JOUR.test(obj(x).le) ? { le: x.le } : {}) };
  }
  for (const [i, x] of Object.entries(obj(o.srs))) if (Array.isArray(x) && ent(x[0], 0, 5, null) !== null && JOUR.test(x[1]) && deId(i)) r.srs[i] = [x[0], x[1], ent(x[2], 0, 1e15, 0)];
  const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
  for (const v of Catalogue.voyages) {
    for (const [c, p] of Object.entries(obj(obj(o.colle)[v.id]))) if (ETAPES[c]?.voyage === v && Array.isArray(p) && num(p[0], -20, 400) && num(p[1], -20, 700) && num(p[2], -1e5, 1e5) && num(p[3], 0, 1e6)) (r.colle[v.id] ||= {})[c] = p.slice(0, 4);
    const c = obj(o.oiseau)[v.id]; if (typeof c === 'string' && ETAPES[c]?.voyage === v) r.oiseau[v.id] = c;
  }
  for (const [k, n] of Object.entries(obj(o.jeux))) if (/^[a-z]{1,20}$/.test(k) && ent(n, 0, 1e6, null) !== null) r.jeux[k] = n;
  return r;
}
/* Ancienne application Déclic (identifiants par position : e:3:b:5) -> identifiants fixes (str-b6). */
const ORDRE = ['mar', 'ann', 'str', 'par', 'etr', 'msm', 'car', 'cha', 'puy', 'las', 'pil', 'ccs'];
function ancien(o) {
  const r = { maj: o.maj, nb: o.nb, bon: o.bon, jours: o.jours, set: { but: obj(o.set).but, strict: obj(o.set).strict, sons: obj(o.set).sons }, e: {}, srs: {} };
  for (const [u, x] of Object.entries(obj(o.u))) if (ORDRE[u - 1]) { const n = { ...obj(obj(x).n) }; delete n.p; r.e[ORDRE[u - 1]] = { n, h: obj(x).h, t: obj(x).t }; }
  for (const [i, x] of Object.entries(obj(o.srs))) {
    const [t, a, b, c] = i.split(':'), id = t === 'e' ? `${ORDRE[a - 1]}-${b}${+c + 1}` : t === 'v' || t === 'd' ? `${ORDRE[a - 1]}-${t}${+b + 1}` : t === 'f' ? `fa-f${+a + 1}` : i;
    r.srs[id] = x;
  }
  return propre(r);
}
/* Lit un fichier de sauvegarde, ou le code copié dans l'ancienne application. */
function relire(texte) {
  let o; try { o = JSON.parse(String(texte).trim()); } catch { return null; }
  if (o?.app === 'declic' && o.format === 1 && o.etat) return propre(o.etat);
  if (o?.v === 1 && o.u && o.srs) return ancien(o);
  return null;
}
const exporter = E => JSON.stringify({ app: 'declic', format: 1, le: jour(), etat: E });
/* Réunit deux progressions sans rien perdre : le meilleur de chaque côté. */
function fusion(a, b) {
  const r = propre(a); r.maj = Math.max(a.maj, b.maj); r.nb = Math.max(a.nb, b.nb); r.bon = Math.min(r.nb, Math.max(a.bon, b.bon));
  for (const j in b.jours) r.jours[j] = Math.max(r.jours[j] || 0, b.jours[j]);
  for (const i in b.srs) if (!r.srs[i] || b.srs[i][2] > r.srs[i][2]) r.srs[i] = b.srs[i];
  for (const c in b.e) { const x = r.e[c], y = b.e[c]; if (!x) { r.e[c] = y; continue; } const n = { ...x.n }; for (const p in y.n) n[p] = Math.max(n[p] ?? 0, y.n[p]); r.e[c] = { ...(y.h.length > x.h.length ? y : x), n, ...(x.le || y.le ? { le: x.le || y.le } : {}) }; }
  for (const v in b.colle) r.colle[v] = { ...b.colle[v], ...r.colle[v] };
  for (const k in b.jeux) r.jeux[k] = Math.max(r.jeux[k] || 0, b.jeux[k]);
  return r;
}
return { VB, FA, ETAPES, ITEMS, TEMPS, COMPOSE, GROUPES, PRON, PARTIES, parties, sansFin, hasard, melange, jour, norme, juger, manquants, conjuguer, sujet, serieConj, deId, deLigne, deMot, lecon, lecture, message, messageDit, trains, dictee, fauxAmi, etoile, etat, finie, partieSuivante, etapeSuivante, taux, noter, dus, serieJours, deJeton, propre, relire, exporter, fusion };
})();
