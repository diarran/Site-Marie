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
  function demande(soin) { return soin ? t("rdvSoin").replace("{soin}", soin) : t("rdvLibre"); }
  function messageSoin(soin) { return t("bonjour") + " " + demande(soin); }
  var NOMS_LANGUES = { en: "anglais", es: "espagnol", pt: "portugais" };
  /* Nom français d'un soin (l'espace de Marie Eve reste en français). */
  function soinFr(nom) {
    var L = window.SOINS_LANGUES, i = (window.SOINS || []).map(function (s) { return s.nom; }).indexOf(nom);
    return L && L.fr && i >= 0 ? L.fr[i].nom : nom;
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

  /* Jours fermés chaque semaine (0 = lundi), d'après le planning public. */
  var repos = null;
  function reposHebdo() {
    if (repos) return repos;
    repos = fetch(API + "planning_semaine", { method: "POST", headers: { "Content-Type": "application/json", apikey: CLE }, body: "{}" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var parJour = {};
        (rows || []).forEach(function (r) {
          var j = (new Date(r.jour + "T12:00:00Z").getUTCDay() + 6) % 7;
          var x = parJour[j] = parJour[j] || { n: 0, repos: 0 };
          x.n++; if (r.ferme && r.motif === "repos") x.repos++;
        });
        return Object.keys(parJour).filter(function (j) { return parJour[j].n && parJour[j].repos === parJour[j].n; }).map(Number);
      }).catch(function () { return []; });
    return repos;
  }

  /* ---------- Grille de disponibilités : jour + moment ----------
     Le client touche les moments où il est libre (ex. lundi matin,
     vendredi après-midi) ; Marie Eve place ensuite le rendez-vous. */
  function grille(boite) {
    if (!boite) return null;
    if (boite._grille) return boite._grille;
    var J = t("joursC"), JL = t("joursL"), M = t("momentsC"), ML = t("moments");
    var h = '<div class="dispo-grille" style="grid-template-columns:minmax(52px,auto) repeat(' + M.length + ',1fr)" role="group" aria-label="' + esc(t("mesDispos")) + '"><span></span>' +
      M.map(function (m) { return '<span class="dispo-grille__entete">' + esc(m) + "</span>"; }).join("");
    /* Du lundi au samedi : Marie Eve ne travaille pas le dimanche. */
    J.slice(0, 6).forEach(function (j, i) {
      h += '<button type="button" class="dispo-grille__jour" data-j="' + i + '" aria-label="' + esc(t("jourEntier").replace("{jour}", JL[i])) + '">' + esc(j) + "</button>";
      M.forEach(function (m, k) {
        h += '<button type="button" class="dispo-grille__case" data-j="' + i + '" data-m="' + k + '" aria-pressed="false" aria-label="' + esc(JL[i] + " " + ML[k]) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>';
      });
    });
    boite.innerHTML = h + "</div>";
    var cases = function (j) { return boite.querySelectorAll('.dispo-grille__case' + (j != null ? '[data-j="' + j + '"]' : "")); };
    var change = function () { boite.dispatchEvent(new Event("change", { bubbles: true })); };
    cases().forEach(function (c) {
      c.addEventListener("click", function () { c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true"); change(); });
    });
    boite.querySelectorAll(".dispo-grille__jour").forEach(function (b) {
      b.addEventListener("click", function () {
        var cs = cases(b.dataset.j), tous = Array.prototype.every.call(cs, function (c) { return c.getAttribute("aria-pressed") === "true"; });
        cs.forEach(function (c) { c.setAttribute("aria-pressed", tous ? "false" : "true"); });
        change();
      });
    });
    /* Texte lisible, groupé par jour : « lundi matin et après-midi, vendredi matin ». */
    function texte(langue) {
      var T = window.TEXTES[langue] || window.TEXTES.fr, parJour = {};
      Array.prototype.forEach.call(boite.querySelectorAll('.dispo-grille__case[aria-pressed="true"]'), function (c) {
        (parJour[c.dataset.j] = parJour[c.dataset.j] || []).push(Number(c.dataset.m));
      });
      return Object.keys(parJour).sort().map(function (j) {
        var m = parJour[j].sort();
        return T.joursL[j] + " " + (m.length === T.moments.length ? T.toutJour : m.map(function (k) { return T.moments[k]; }).join(T.et));
      });
    }
    /* Jours de repos de la semaine (réglés par Marie Eve) : retirés de la grille. */
    reposHebdo().then(function (repos) {
      repos.forEach(function (j) {
        boite.querySelectorAll('[data-j="' + j + '"]').forEach(function (b) { b.hidden = true; b.setAttribute("aria-pressed", "false"); });
      });
    });
    boite._grille = {
      texte: function () { return texte(window.LANGUE); },
      texteFr: function () { return texte("fr"); },
      vider: function () { cases().forEach(function (c) { c.setAttribute("aria-pressed", "false"); }); }
    };
    return boite._grille;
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
      '<button class="modale__fermer" type="button" data-cr-fermer aria-label="' + t("fermer") + '">×</button>' +
      '<span class="surtitre">' + t("crSurtitre") + "</span>" +
      '<h2 id="cr-titre"></h2>' +
      '<p class="contact-rapide__intro"></p>' +
      '<div class="champs-2">' +
      '<div class="champ champ--flottant"><input id="cr-prenom" autocomplete="given-name" required placeholder=" "><label for="cr-prenom">' + t("prenom") + ' *</label><i class="champ__ligne"></i><div class="msg">' + t("errPrenom") + "</div></div>" +
      '<div class="champ champ--flottant"><input id="cr-nom" autocomplete="family-name" required placeholder=" "><label for="cr-nom">' + t("nom") + ' *</label><i class="champ__ligne"></i><div class="msg">' + t("errNom") + "</div></div>" +
      "</div>" +
      '<div class="champ champ--flottant"><input id="cr-tel" type="tel" inputmode="tel" autocomplete="tel" required placeholder=" "><label for="cr-tel">' + t("telWhatsApp") + ' *</label><i class="champ__ligne"></i><div class="msg">' + t("errTel") + "</div></div>" +
      '<div class="champ"><label for="cr-soin">' + t("soin") + '</label><select id="cr-soin"><option value="">' + t("jeNeSaisPas") + '</option></select><i class="champ__ligne"></i></div>' +
      '<div class="champ contact-rapide__dispos"><span class="champ__titre">' + t("mesDispos") + ' *</span><div data-cr-grille></div></div>' +
      '<div class="champ champ--flottant"><textarea id="cr-message" placeholder=" "></textarea><label for="cr-message"></label><i class="champ__ligne"></i></div>' +
      '<p class="resa__erreur" data-cr-erreur hidden></p>' +
      '<button class="bouton bouton--wa contact-rapide__envoyer" type="submit"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 0 0 4.76 1.21c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2z"/></svg><span>' + t("envoyerWa") + "</span></button>" +
      '<p class="note">' + t("crCreneau") + ' <a href="contact.html#reserver" data-lien data-cr-fermer>' + t("reserverEnLigne") + "</a></p>" +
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
    grille(fen.querySelector("[data-cr-grille]"));
    fen.querySelector("[data-cr-grille]").addEventListener("change", function () { fen.querySelector("[data-cr-erreur]").hidden = true; });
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
    /* Prise de rendez-vous : le client donne SES disponibilités (pas de
       question à Marie Eve, pour éviter les allers-retours). Un message
       libre seulement pour les autres boutons (ex. ouverture des formations). */
    fen.dataset.mode = message ? "message" : "rdv";
    fen.querySelector("#cr-titre").innerHTML = t(message ? "crTitreMsg" : "crTitre");
    fen.querySelector(".contact-rapide__intro").textContent = t(message ? "crIntroMsg" : "crIntro");
    fen.querySelector(".contact-rapide__dispos").hidden = !!message;
    fen.querySelector('label[for="cr-message"]').textContent = t(message ? "votreMessage" : "precisionsFac");
    fen.querySelector("#cr-message").value = message || "";
    fen.querySelector("[data-cr-erreur]").hidden = true;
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
    var rdv = fen.dataset.mode === "rdv", g = grille(fen.querySelector("[data-cr-grille]"));
    var dispos = rdv ? g.texte() : [], disposFr = rdv ? g.texteFr() : [];
    if (rdv && !dispos.length) {
      var err = fen.querySelector("[data-cr-erreur]");
      err.textContent = t("errDisposCr"); err.hidden = false;
      var c1 = fen.querySelector(".dispo-grille__case"); if (c1) c1.focus();
      return;
    }
    var d = { prenom: v("cr-prenom"), nom: v("cr-nom"), telephone: v("cr-tel"), soin: v("cr-soin"), message: v("cr-message") };
    try { localStorage.setItem(MEMO, JSON.stringify({ prenom: d.prenom, nom: d.nom, telephone: d.telephone })); } catch (x) {}
    var langue = NOMS_LANGUES[LANGUE] ? "Langue\u00a0: " + NOMS_LANGUES[LANGUE] + "\n" : "";
    var deux = LANGUE === "fr" ? " : " : ": ";
    enregistrer({ prenom: d.prenom, nom: d.nom, telephone: d.telephone, soin: d.soin ? soinFr(d.soin) : "",
      message: rdv
        ? langue + "Disponibilités\u00a0: " + disposFr.join(", ") + (d.message ? "\nPrécisions\u00a0: " + d.message : "")
        : langue + "Message WhatsApp depuis le site :\n" + (d.message || "(sans message)") });
    var texte = (rdv
      ? [t("bonjour") + " " + demande(d.soin), "", t("mesDispos") + deux + dispos.join(", ")].concat(d.message ? [d.message] : [])
      : [t("bonjour"), "", d.message]).concat(["", d.prenom + " " + d.nom + (d.soin ? " · " + d.soin : "")]).join("\n");
    /* WhatsApp s'ouvre tout de suite (sinon le navigateur bloque la fenêtre). */
    ouvrirLien(lienWhatsApp(texte));
    fermer();
    if (rdv) g.vider();
    if (window.Experience) Experience.notifier(t("merciPrenom").replace("{prenom}", d.prenom), t("crMerciTexte"));
  }

  /* Tous les liens [data-wa] et [data-wa-texte] passent par la petite fenêtre.
     Le lien direct reste en place pour les navigateurs sans JavaScript. */
  function relierWhatsApp(racine) {
    (racine || document).querySelectorAll("[data-wa], [data-wa-texte]").forEach(function (b) {
      var texte = b.getAttribute("data-wa-texte");
      b.href = lienWhatsApp(texte ? t("bonjour") + " " + t(texte) : messageSoin(b.getAttribute("data-wa")));
      b.target = "_blank";
      b.rel = "noopener";
      if (b.dataset.crPret) return;
      b.dataset.crPret = "1";
      b.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        ouvrir(b.getAttribute("data-wa") || "", texte ? t(texte) : "", b);
      });
    });
  }

  /* Sélecteur de langue : menu déroulant dans l'en-tête, choix mémorisé */
  function langues() {
    var bloc = document.querySelector(".langues");
    if (bloc) {
      var btn = bloc.querySelector(".outil--langue");
      var ouvrir = function (o) { bloc.classList.toggle("ouvert", o); btn.setAttribute("aria-expanded", o ? "true" : "false"); };
      btn.addEventListener("click", function (e) { e.stopPropagation(); ouvrir(!bloc.classList.contains("ouvert")); });
      document.addEventListener("click", function (e) { if (!bloc.contains(e.target)) ouvrir(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") ouvrir(false); });
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-langue]");
      if (!a) return;
      try { localStorage.setItem("me-langue", a.getAttribute("data-langue")); } catch (x) {}
      var f = location.pathname.split("/").pop() || "index.html";
      a.href = a.getAttribute("href").replace(/[\w-]+\.html$/, f) + location.hash;
    }, true);
  }
  langues();

  function initPage(racine) {
    relierWhatsApp(racine);
    if (window.Reservation) Reservation.init(racine);
    if (window.Boutique) Boutique.init(racine);
    var an = document.getElementById("annee");
    if (an) an.textContent = new Date().getFullYear();
  }

  initPage(document);
  return { grille: grille, initPage: initPage, relierWhatsApp: relierWhatsApp, lienWhatsApp: lienWhatsApp, messageSoin: messageSoin, ouvrirContact: ouvrir };
})();
