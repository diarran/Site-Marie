/* ==========================================================================
   Fleur de vie animée (Lottie) — Marie Eve ne veut pas de lotus — l'animation est décrite ici en données Lottie,
   puis jouée par lottie-web, chargé seulement quand on en a besoin.
   ========================================================================== */
window.Lotus = (function () {
  var chargement = null;
  function chargerLottie() {
    if (window.lottie) return Promise.resolve(window.lottie);
    if (chargement) return chargement;
    chargement = new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = (window.RACINE || "") + "assets/vendor/lottie_light.min.js";
      s.onload = function () { ok(window.lottie); };
      s.onerror = ko;
      document.head.appendChild(s);
    });
    return chargement;
  }

  var E = { i: { x: [0.25, 0.25, 0.25], y: [1, 1, 1] }, o: { x: [0.6, 0.6, 0.6], y: [0, 0, 0] } };
  var E1 = { i: { x: [0.25], y: [1] }, o: { x: [0.6], y: [0] } };
  function kf(t, s, un) { var k = { t: t, s: s }; var e = un ? E1 : E; k.i = e.i; k.o = e.o; return k; }
  function tr() { return { ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 }, sk: { a: 0, k: 0 }, sa: { a: 0, k: 0 } }; }

  /* Fleur de vie : 19 cercles qui se tracent l'un après l'autre (centre, premier anneau, second anneau),
     puis le cercle extérieur ; ensuite la fleur tourne lentement et respire (boucle 100 → 200, sans saut
     grâce à sa symétrie d'ordre 6). */
  function cercle(x, y, rayon, couleur, epaisseur, debut, duree) {
    return { ty: "gr", nm: "c", it: [
      { ty: "el", d: 1, p: { a: 0, k: [x, y] }, s: { a: 0, k: [rayon * 2, rayon * 2] } },
      { ty: "st", c: { a: 0, k: couleur }, o: { a: 0, k: 100 }, w: { a: 0, k: epaisseur }, lc: 2, lj: 2 },
      { ty: "tm", s: { a: 0, k: 0 }, e: { a: 1, k: [kf(debut, [0], 1), kf(debut + duree, [100], 1)] }, o: { a: 0, k: 0 }, m: 1 },
      tr()
    ] };
  }
  function donnees() {
    var or = [0.81, 0.68, 0.42, 1], orClair = [0.95, 0.79, 0.54, 1], violet = [0.55, 0.42, 0.8, 1];
    var r = 20, rad = Math.PI / 180, groupes = [], i, a;
    groupes.push(cercle(0, 0, r, orClair, 1.6, 0, 22));
    for (i = 0; i < 6; i++) { a = (-90 + 60 * i) * rad; groupes.push(cercle(r * Math.cos(a), r * Math.sin(a), r, or, 1.6, 8 + 4 * i, 22)); }
    for (i = 0; i < 6; i++) {
      a = (-90 + 60 * i) * rad; groupes.push(cercle(2 * r * Math.cos(a), 2 * r * Math.sin(a), r, or, 1.3, 34 + 4 * i, 22));
      a = (-60 + 60 * i) * rad; groupes.push(cercle(Math.sqrt(3) * r * Math.cos(a), Math.sqrt(3) * r * Math.sin(a), r, or, 1.3, 36 + 4 * i, 22));
    }
    groupes.push(cercle(0, 0, 3 * r, violet, 2.2, 62, 34));
    groupes.push(cercle(0, 0, 3 * r + 8, orClair, 1, 72, 30));
    groupes.push({ ty: "gr", nm: "point", it: [
      { ty: "el", d: 1, p: { a: 0, k: [0, 0] }, s: { a: 1, k: [kf(80, [0, 0]), kf(96, [7, 7]), kf(150, [9, 9]), kf(200, [7, 7])] } },
      { ty: "fl", c: { a: 0, k: orClair }, o: { a: 0, k: 100 }, r: 1 }, tr()
    ] });
    var fleur = {
      ddd: 0, ind: 1, ty: 4, nm: "fleur", sr: 1, ao: 0, ip: 0, op: 200, st: 0, bm: 0,
      ks: { o: { a: 0, k: 100 }, p: { a: 0, k: [100, 100, 0] }, a: { a: 0, k: [0, 0, 0] },
            r: { a: 1, k: [kf(0, [-30], 1), { t: 100, s: [0], i: { x: [1], y: [1] }, o: { x: [0], y: [0] } }, { t: 200, s: [60] }] },
            s: { a: 1, k: [kf(0, [70, 70, 100]), kf(100, [100, 100, 100]), kf(150, [104, 104, 100]), { t: 200, s: [100, 100, 100] }] } },
      shapes: groupes
    };
    return { v: "5.7.4", fr: 30, ip: 0, op: 200, w: 200, h: 200, nm: "fleur de vie", ddd: 0, assets: [], layers: [fleur] };
  }

  function monter(el) {
    if (!el || el.dataset.lotusMonte) return null;
    el.dataset.lotusMonte = "1";
    var anim = null, detruit = false;
    chargerLottie().then(function (lottie) {
      if (detruit) return;
      anim = lottie.loadAnimation({ container: el, renderer: "svg", loop: false, autoplay: true, animationData: donnees() });
      anim.addEventListener("complete", function () { anim.loop = true; anim.playSegments([100, 200], true); });
    }).catch(function () {});
    return function () { detruit = true; if (anim) anim.destroy(); };
  }
  return { monter: monter, charger: chargerLottie };
})();
