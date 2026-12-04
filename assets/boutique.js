/* ==========================================================================
   Marie Eve Lopez — boutique de formations vidéo (MAQUETTE)
   Panier gardé dans le navigateur ; aucun paiement n'est branché.
   ========================================================================== */
window.Boutique = (function () {
  "use strict";
  var CLE = "me-panier";
  var panier = [];
  try { panier = JSON.parse(localStorage.getItem(CLE) || "[]").filter(function (i) { return typeof i === "number"; }); } catch (e) {}
  var F = function () { return window.FORMATIONS || []; };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(panier)); } catch (e) {} }

  function majPanier(racine) {
    var r = racine || document;
    var liste = r.querySelector("[data-panier-liste]"), total = r.querySelector("[data-panier-total]"), nb = r.querySelector("[data-panier-nb]");
    if (!liste) return;
    var f = F();
    liste.innerHTML = panier.length ? panier.map(function (i) {
      var x = f[i]; if (!x) return "";
      return '<li><span class="panier__vignette forma__visuel--' + x.teinte + '"></span><div><b>' + esc(x.titre) + "</b><small>" + x.nb + " " + t("videos") + " · " + esc(x.duree) + '</small></div><span class="panier__prix">' + x.prix + ' €</span><button type="button" data-retirer="' + i + '" aria-label="' + t("retirer") + '">×</button></li>';
    }).join("") : '<li class="panier__vide">' + t("panierVide") + "</li>";
    total.textContent = panier.reduce(function (t, i) { return t + (f[i] ? f[i].prix : 0); }, 0) + " €";
    nb.textContent = panier.length;
    var bouton = r.querySelector("[data-panier-ouvrir]");
    if (bouton) bouton.classList.toggle("plein", panier.length > 0);
    liste.querySelectorAll("[data-retirer]").forEach(function (b) {
      b.onclick = function () { panier = panier.filter(function (i) { return i !== Number(b.dataset.retirer); }); sauver(); majPanier(r); majBoutons(r); };
    });
  }
  function majBoutons(r) {
    r.querySelectorAll("[data-forma-ajout]").forEach(function (b) {
      var dedans = panier.indexOf(Number(b.dataset.formaAjout)) >= 0;
      b.classList.toggle("dans-panier", dedans);
      b.querySelectorAll(".roule span").forEach(function (s) { s.textContent = dedans ? t("dansPanier") : t("ajouterPanier"); });
    });
  }

  function ouvrirPanier(r) {
    var p = r.querySelector(".panier"); if (!p) return;
    majPanier(r);
    p.classList.add("ouvert"); p.setAttribute("aria-hidden", "false");
    var f = p.querySelector(".modale__fermer"); if (f) setTimeout(function () { f.focus(); }, 60);
  }
  function fermerPanier(r) {
    var p = r.querySelector(".panier"); if (!p) return;
    p.classList.remove("ouvert"); p.setAttribute("aria-hidden", "true");
  }

  function apercu(i) {
    var x = F()[i]; var m = document.querySelector(".modale"); if (!x || !m) return;
    m.querySelector(".modale__contenu").innerHTML =
      '<div class="forma__visuel forma__visuel--' + x.teinte + ' forma__visuel--modale"><span class="forma__lecture" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span><span class="forma__duree">' + t("extrait") + '</span></div>' +
      '<span class="surtitre">' + esc(x.niveau) + " · " + x.nb + " " + t("videos") + " · " + esc(x.duree) + " · " + x.prix + ' €</span><h2 id="modale-titre" style="font-size:2.2rem">' + esc(x.titre) + "</h2><p>" + esc(x.sous) + ".</p>" +
      '<ol class="forma__programme">' + x.lecons.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ol>" +
      '<div class="actions"><button class="bouton bouton--wa" type="button" data-forma-ajout-modale="' + i + '">' + (panier.indexOf(i) >= 0 ? t("dansPanier") : t("ajouterPanier")) + "</button></div>";
    m.style.visibility = "visible";
    var fond = m.querySelector(".modale__fond"), boite = m.querySelector(".modale__boite");
    if (window.gsap) {
      gsap.to(fond, { opacity: 1, duration: .4 });
      gsap.fromTo(boite, { opacity: 0, scale: .85, y: 40, filter: "blur(12px)" }, { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", duration: .8, ease: "expo.out" });
    } else { fond.style.opacity = 1; boite.style.opacity = 1; }
    var fermer = function () {
      var fin = function () { m.style.visibility = "hidden"; };
      if (window.gsap) { gsap.to(boite, { opacity: 0, scale: .92, duration: .35 }); gsap.to(fond, { opacity: 0, duration: .35, onComplete: fin }); } else fin();
      m.querySelectorAll("[data-fermer]").forEach(function (b) { b.removeEventListener("click", fermer); });
    };
    m.querySelectorAll("[data-fermer]").forEach(function (b) { b.addEventListener("click", fermer); });
    var b = m.querySelector("[data-forma-ajout-modale]");
    b.onclick = function () { ajouter(i, document); b.textContent = t("dansPanier"); setTimeout(fermer, 500); };
  }

  function ajouter(i, r) {
    if (panier.indexOf(i) < 0) { panier.push(i); sauver(); }
    majPanier(r); majBoutons(r);
    var bouton = r.querySelector("[data-panier-ouvrir]");
    if (bouton) { bouton.classList.remove("rebond"); void bouton.offsetWidth; bouton.classList.add("rebond"); }
    if (window.Experience) Experience.notifier(t("ajoute"), (F()[i] || {}).titre + " · " + t("ouvreBientot"), 4);
  }

  function init(racine) {
    var r = racine || document;
    var grille = r.querySelector(".formations-grille");
    if (!grille || grille.dataset.pret) return;
    grille.dataset.pret = "1";
    /* Le bouton panier et le tiroir doivent rester fixes : on les sort du contenu animé. */
    var page = r.closest ? (r.closest("#contenu") || r) : r;
    r.querySelectorAll("[data-forma-ajout]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.dataset.formaAjout);
        if (panier.indexOf(i) >= 0) ouvrirPanier(page); else ajouter(i, page);
      });
    });
    r.querySelectorAll("[data-forma-ouvrir]").forEach(function (b) { b.addEventListener("click", function () { apercu(Number(b.dataset.formaOuvrir)); }); });
    var o = r.querySelector("[data-panier-ouvrir]"); if (o) o.addEventListener("click", function () { ouvrirPanier(page); });
    r.querySelectorAll("[data-panier-fermer]").forEach(function (b) { b.addEventListener("click", function () { fermerPanier(page); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerPanier(document); });
    majPanier(page); majBoutons(page);
  }

  init(document);
  return { init: init };
})();
