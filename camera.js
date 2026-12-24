/* Déclic · grande carte : on la voit entière, puis de près. Sert aux voyages dont les dessins donnent un cadre `pays`.
   Positions en unités du dessin ; s = pixels par unité ; (x, y) = coin haut gauche de ce qu'on voit. */
'use strict';
const Camera = (() => {
  let boite, el, A, cle = null, W = 1, H = 1, s = 1, x = 0, y = 0, sLoin = 1, sPres = 1, pres = false, anim = 0, glisse = false;
  const doigts = new Map(), entre = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)), actif = () => el?.isConnected;
  const seuil = () => Math.sqrt(sLoin * sPres), malo = () => $('.malo-carte', boite)?.offsetHeight || 0;
  function mesures() {
    const [, , zl, zh] = A.zone, [, , pl_, ph] = A.pays; W = boite.clientWidth || 1; H = boite.clientHeight || 1;
    sLoin = Math.max(Math.min(W / pl_, H / ph), W / zl, H / zh); sPres = Math.max(Math.min(W / 390, 1.6), sLoin * 1.6);
  }
  function tenir() { // on ne sort jamais du parchemin, et on ne perd pas le pays de vue
    const [zx, zy, zl, zh] = A.zone, [px, py, pw, ph] = A.pays, l = W / s, h = H / s;
    s = entre(s, sLoin, sPres * 1.3); x = entre(x, Math.max(zx, px - l * .25), Math.min(zx + zl, px + pw + l * .25) - l); y = entre(y, Math.max(zy, py - h * .5), Math.min(zy + zh, py + ph + h * .5) - h);
  }
  function poser() {
    tenir(); const [zx, zy] = A.zone; el.style.transform = `translate(${((zx - x) * s).toFixed(2)}px,${((zy - y) * s).toFixed(2)}px) scale(${s.toFixed(4)})`;
    el.style.setProperty('--k', (sPres / s).toFixed(3)); el.style.setProperty('--o', (1 + (sPres / s - 1) * .3).toFixed(3));
    const loin = s < seuil(); boite.classList.toggle('loin', loin);
    const b = $('.loupe', boite); if (b && b.dataset.etat !== String(loin)) { b.dataset.etat = loin; b.innerHTML = ic(loin ? 'magnifying-glass-plus' : 'magnifying-glass-minus'); b.setAttribute('aria-label', loin ? 'Voir la carte de près' : 'Voir toute la carte'); }
  }
  const vueLoin = () => ({ s: sLoin, x: A.pays[0] + (A.pays[2] - W / sLoin) / 2, y: A.pays[1] + A.pays[3] / 2 - (H - malo() * .8) / sLoin / 2 });
  const vueSur = (a, b, k = Math.max(sPres, 0)) => ({ s: k, x: a - W / k / 2, y: b - (H - malo() * .5) / k / 2 });
  const vueEtape = c => { const p = A.points[c]; return vueSur(p.x, p.y - 12); };
  function aller(v, doux = true) {
    cancelAnimationFrame(anim); if (!doux || matchMedia('(prefers-reduced-motion:reduce)').matches) { ({ s, x, y } = v); poser(); return; }
    const d = { l: W / s, x, y }, a = { l: W / v.s, x: v.x, y: v.y }; let t0; el.classList.add('bouge');
    anim = requestAnimationFrame(function pas(t) { if (!actif()) return; t0 ||= t; const k = Math.min(1, (t - t0) / 460), u = 1 - (1 - k) ** 3, m = (p, q) => p + (q - p) * u; s = W / m(d.l, a.l); x = m(d.x, a.x); y = m(d.y, a.y); poser(); if (k < 1) anim = requestAnimationFrame(pas); else el.classList.remove('bouge'); });
  }
  const point = e => { const r = boite.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function gestes() {
    boite.addEventListener('pointerdown', e => { if (e.target.closest('.loupe,.malo-carte')) return; if (!doigts.size) glisse = false; doigts.set(e.pointerId, point(e)); });
    boite.addEventListener('pointermove', e => {
      const a = doigts.get(e.pointerId); if (!a) return; const b = point(e);
      if (doigts.size === 1) {
        if (!glisse && Math.hypot(b.x - a.x, b.y - a.y) < 8) return; if (!glisse) { glisse = true; cancelAnimationFrame(anim); el.classList.add('bouge'); boite.setPointerCapture(e.pointerId); }
        x -= (b.x - a.x) / s; y -= (b.y - a.y) / s; doigts.set(e.pointerId, b); return poser();
      }
      const c = [...doigts].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a.x - c.x, a.y - c.y), d1 = Math.hypot(b.x - c.x, b.y - c.y); glisse = true; cancelAnimationFrame(anim); el.classList.add('bouge');
      const m0 = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }, m1 = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 }, u = x + m0.x / s, v = y + m0.y / s;
      s = entre(s * (d0 > 1 ? d1 / d0 : 1), sLoin, sPres * 1.3); x = u - m1.x / s; y = v - m1.y / s; doigts.set(e.pointerId, b); poser();
    });
    const fin = e => { if (!doigts.delete(e.pointerId) || doigts.size) return; if (!glisse) return; el.classList.remove('bouge'); pres = s >= seuil(); if (!pres) aller(vueLoin()); };
    boite.addEventListener('pointerup', fin); boite.addEventListener('pointercancel', fin);
    boite.addEventListener('click', e => { if (glisse && !e.target.closest('.loupe,.malo-carte')) { e.stopPropagation(); e.preventDefault(); } glisse = false; }, true);
    boite.addEventListener('click', e => { // un nom vaut son étape ; de loin, un doigt un peu à côté aussi
      if (e.target.closest('[data-a]')) return; const q = point(e), a = x + q.x / s, b = y + q.y / s; let c = e.target.closest('.nom')?.dataset.nom;
      if (!c && !pres) { const [k, d] = Object.entries(A.points).map(([k, p]) => [k, Math.hypot(p.x - a, p.y - b) * s]).sort((m, n) => m[1] - n[1])[0]; if (d < 34) c = k; }
      if (c) return Actions.choisir({ e: c, z: 1 }); if (!pres) { pres = true; aller(vueSur(a, b)); }
    });
    boite.addEventListener('scroll', () => { boite.scrollLeft = boite.scrollTop = 0; });
    el.addEventListener('focusin', e => { const c = e.target.closest('.point')?.dataset.e; if (c && pres && e.target.matches(':focus-visible')) aller(vueEtape(c)); });
  }
  return {
    /* Après chaque affichage de la page. On retrouve la vue d'avant, sauf si le voyage a changé. */
    monter(art, id, code) {
      boite = $('.monde.vaste'); el = $('#camera'); if (!boite) return; A = art; doigts.clear(); cancelAnimationFrame(anim); const garde = cle === id; if (!garde) pres = false; cle = id; mesures(); gestes();
      if (pres && garde && A.points[code]) aller(vueEtape(code), false); else aller(vueLoin(), false);
    },
    basculer(code) { if (!actif()) return; pres = s < seuil(); aller(pres ? vueEtape(code) : vueLoin()); },
    suivre(code, approcher) { if (!actif()) return; if (approcher) pres = true; if (pres) aller(vueEtape(code)); },
    reculer() { if (actif() && pres) { pres = false; aller(vueLoin()); } },
    recaler(code) { if (!actif()) return; mesures(); aller(pres ? vueEtape(code) : vueLoin(), false); },
    etat: () => ({ s, x, y, pres, sLoin, sPres })
  };
})();
Object.assign(Actions, { loupe: () => Camera.basculer(choisie) });
