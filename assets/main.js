/* ==========================================================================
   Marie Eve Lopez — liens WhatsApp
   Chaque bouton WhatsApp ouvre d'abord une petite fenêtre : prénom, nom,
   téléphone, message. La personne est enregistrée dans l'espace privé de
   Marie Eve (« À répondre »), puis WhatsApp s'ouvre avec le message prêt.
   (Demandé par Nj le 4 déc. 2026.)
   ========================================================================== */

/* >>> NUMÉRO WHATSAPP : format international sans « + » ni espaces.
   C'est le seul endroit à modifier : tous les boutons du site l'utilisent. */
var WHATSAPP = "33663282830";

window.Site = (function () {
  "use strict";
  var API = "https://wtzyrdeqndeyydudbilw.supabase.co/rest/v1/rpc/";
  var CLE = "sb_publishable_HyCL3GTVsMQD0-as9raqdQ_PKdpSQt7";
  var MEMO = "me-coordonnees";

  function lienWhatsApp(message) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message);
  }
  function messageSoin(soin) {
    var base = "Bonjour Marie Eve, je vous contacte depuis votre site. ";
    if (soin) return base + "Je souhaiterais prendre rendez-vous pour le soin « " + soin + " ». Quelles sont vos disponibilités ?";
    return base + "Je souhaiterais prendre rendez-vous. Quelles sont vos disponibilités ?";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function chiffres(t) { return String(t || "").replace(/[^0-9]/g, ""); }

  /* Enregistrement dans l'espace de Marie Eve (silencieux en cas d'échec). */
  function enregistrer(d) {
    try {
      return fetch(API + "demande_disponibilites", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: CLE },
        body: JSON.stringify({ p_prenom: d.prenom, p_nom: d.nom || null, p_telephone: d.telephone || null, p_soin: d.soin || null, p_message: d.message || null })
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }
  function ouvrirLien(url) {
    var a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Petite fenêtre avant WhatsApp ---------- */
  var SOINS = function () { return (window.SOINS || []).map(function (s) { return s.nom; }); };
  var fen = null, retour = null;
  function construire() {
    if (fen) return fen;
    fen = document.createElement("div");
    fen.className = "contact-rapide";
    fen.setAttribute("role", "dialog");
    fen.setAttribute("aria-modal", "true");
    fen.setAttribute("aria-labelledby", "cr-titre");
    fen.setAttribute("aria-hidden", "true");
    fen.innerHTML =
      '<div class="contact-rapide__fond" data-cr-fermer></div>' +
      '<form class="contact-rapide__boite" novalidate data-lenis-prevent>' +
      '<button class="modale__fermer" type="button" data-cr-fermer aria-label="Fermer">×</button>' +
      '<span class="surtitre">Avant d’ouvrir WhatsApp</span>' +
      '<h2 id="cr-titre">Faisons <em>connaissance</em></h2>' +
      '<p class="contact-rapide__intro">Laissez vos coordonnées : Marie Eve les retrouve dans son agenda et ne risque pas d’oublier de vous répondre.</p>' +
      '<div class="champs-2">' +
      '<div class="champ champ--flottant"><input id="cr-prenom" autocomplete="given-name" required placeholder=" "><label for="cr-prenom">Prénom *</label><i class="champ__ligne"></i><div class="msg">Indiquez votre prénom.</div></div>' +
      '<div class="champ champ--flottant"><input id="cr-nom" autocomplete="family-name" required placeholder=" "><label for="cr-nom">Nom *</label><i class="champ__ligne"></i><div class="msg">Indiquez votre nom.</div></div>' +
      "</div>" +
      '<div class="champ champ--flottant"><input id="cr-tel" type="tel" inputmode="tel" autocomplete="tel" required placeholder=" "><label for="cr-tel">Téléphone (WhatsApp) *</label><i class="champ__ligne"></i><div class="msg">Indiquez un numéro valide.</div></div>' +
      '<div class="champ"><label for="cr-soin">Soin souhaité</label><select id="cr-soin"><option value="">Je ne sais pas encore</option></select><i class="champ__ligne"></i></div>' +
      '<div class="champ champ--flottant"><textarea id="cr-message" placeholder=" "></textarea><label for="cr-message">Votre message</label><i class="champ__ligne"></i></div>' +
      '<button class="bouton bouton--wa contact-rapide__envoyer" type="submit"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 0 0 4.76 1.21c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z"/></svg><span>Envoyer sur WhatsApp</span></button>' +
      '<p class="note">Vous préférez choisir vous-même un créneau&nbsp;? <a href="contact.html#reserver" data-lien data-cr-fermer>Réserver en ligne</a></p>' +
      "</form>";
    document.body.appendChild(fen);
    var sel = fen.querySelector("#cr-soin");
    SOINS().forEach(function (n) { var o = document.createElement("option"); o.textContent = n; sel.appendChild(o); });
    fen.querySelectorAll("[data-cr-fermer]").forEach(function (b) { b.addEventListener("click", fermer); });
    fen.querySelectorAll("input, textarea").forEach(function (el) {
      el.addEventListener("input", function () { el.closest(".champ").classList.remove("erreur"); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && fen.classList.contains("ouverte")) fermer(); });
    fen.querySelector("form").addEventListener("submit", envoyer);
    return fen;
  }

  function ouvrir(soin, message, declencheur) {
    construire();
    retour = declencheur || null;
    var m = {};
    try { m = JSON.parse(localStorage.getItem(MEMO) || "{}"); } catch (e) {}
    fen.querySelector("#cr-prenom").value = m.prenom || fen.querySelector("#cr-prenom").value;
    fen.querySelector("#cr-nom").value = m.nom || fen.querySelector("#cr-nom").value;
    fen.querySelector("#cr-tel").value = m.telephone || fen.querySelector("#cr-tel").value;
    var sel = fen.querySelector("#cr-soin");
    sel.value = soin && SOINS().indexOf(soin) >= 0 ? soin : "";
    fen.querySelector("#cr-message").value = message || (soin ? "Je souhaiterais prendre rendez-vous pour le soin « " + soin + " ». Quelles sont vos disponibilités ?" : "Je souhaiterais prendre rendez-vous. Quelles sont vos disponibilités ?");
    fen.querySelectorAll(".champ").forEach(function (c) { c.classList.remove("erreur"); });
    fen.classList.add("ouverte");
    fen.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("fenetre-ouverte");
    if (window.Experience && Experience.pause) Experience.pause(true);
    setTimeout(function () {
      var vide = ["#cr-prenom", "#cr-nom", "#cr-tel"].map(function (s) { return fen.querySelector(s); }).filter(function (el) { return !el.value.trim(); })[0];
      (vide || fen.querySelector(".contact-rapide__envoyer")).focus();
    }, 380);
  }
  function fermer() {
    if (!fen || !fen.classList.contains("ouverte")) return;
    fen.classList.remove("ouverte");
    fen.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("fenetre-ouverte");
    if (window.Experience && Experience.pause) Experience.pause(false);
    if (retour && retour.focus) try { retour.focus({ preventScroll: true }); } catch (e) {}
  }

  function envoyer(e) {
    e.preventDefault();
    var v = function (id) { return fen.querySelector("#" + id).value.trim(); };
    var manque = null;
    [["cr-prenom", function (x) { return x.length > 0; }], ["cr-nom", function (x) { return x.length > 0; }], ["cr-tel", function (x) { return chiffres(x).length >= 8; }]].forEach(function (c) {
      if (c[1](v(c[0]))) return;
      var champ = fen.querySelector("#" + c[0]).closest(".champ");
      champ.classList.remove("erreur"); void champ.offsetWidth; champ.classList.add("erreur");
      manque = manque || fen.querySelector("#" + c[0]);
    });
    if (manque) { manque.focus(); return; }
    var d = { prenom: v("cr-prenom"), nom: v("cr-nom"), telephone: v("cr-tel"), soin: v("cr-soin"), message: v("cr-message") };
    try { localStorage.setItem(MEMO, JSON.stringify({ prenom: d.prenom, nom: d.nom, telephone: d.telephone })); } catch (x) {}
    enregistrer({ prenom: d.prenom, nom: d.nom, telephone: d.telephone, soin: d.soin, message: "Message WhatsApp depuis le site :\n" + (d.message || "(sans message)") });
    var texte = ["Bonjour Marie Eve, je vous contacte depuis votre site.", "", d.message, "", d.prenom + " " + d.nom + (d.soin ? " · " + d.soin : "")].join("\n");
    /* WhatsApp s'ouvre tout de suite (sinon le navigateur bloque la fenêtre). */
    ouvrirLien(lienWhatsApp(texte));
    fermer();
    if (window.Experience) Experience.notifier("Merci " + d.prenom, "Vos coordonnées sont transmises. WhatsApp s’ouvre : il ne reste qu’à envoyer le message.");
  }

  /* Tous les liens [data-wa] et [data-wa-texte] passent par la petite fenêtre.
     Le lien direct reste en place pour les navigateurs sans JavaScript. */
  function relierWhatsApp(racine) {
    (racine || document).querySelectorAll("[data-wa], [data-wa-texte]").forEach(function (b) {
      var texte = b.getAttribute("data-wa-texte");
      b.href = lienWhatsApp(texte || messageSoin(b.getAttribute("data-wa")));
      b.target = "_blank";
      b.rel = "noopener";
      if (b.dataset.crPret) return;
      b.dataset.crPret = "1";
      b.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        ouvrir(b.getAttribute("data-wa") || "", texte ? texte.replace(/^Bonjour Marie Eve, (.)/, function (m, c) { return c.toUpperCase(); }) : "", b);
      });
    });
  }

  function initPage(racine) {
    relierWhatsApp(racine);
    if (window.Reservation) Reservation.init(racine);
    if (window.Boutique) Boutique.init(racine);
    var an = document.getElementById("annee");
    if (an) an.textContent = new Date().getFullYear();
  }

  initPage(document);
  return { initPage: initPage, relierWhatsApp: relierWhatsApp, lienWhatsApp: lienWhatsApp, messageSoin: messageSoin, ouvrirContact: ouvrir };
})();
