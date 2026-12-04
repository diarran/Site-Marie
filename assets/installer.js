/* ==========================================================================
   Marie Eve Lopez — installer le site comme une application (PWA)
   - enregistre le service worker (/sw.js) ;
   - propose l'installation avec une carte élégante, une fois par visite :
       Chrome / Edge / Android : vrai bouton « Installer » ;
       iPhone / iPad : les étapes Partager › Sur l'écran d'accueil ;
       Safari sur Mac : Fichier › Ajouter au Dock ;
   - liens « Installer l'application » permanents ([data-installer]) dans le
     menu mobile et le pied de page ;
   - rien ne s'affiche si le site est déjà ouvert comme application.
   ========================================================================== */
(function () {
  "use strict";
  var d = document, w = window, nav = navigator, ua = nav.userAgent || "";
  var t = function (k) { return w.t ? w.t(k) : k; };

  if ("serviceWorker" in nav && (location.protocol === "https:" || location.hostname === "localhost")) {
    w.addEventListener("load", function () { nav.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {}); });
  }

  var dejaAppli = (w.matchMedia && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: minimal-ui)").matches)) || nav.standalone === true;
  function memo(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function session(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  if (dejaAppli) { memo("me-appli", "installee"); d.documentElement.classList.add("en-appli"); return; }

  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
  var iosSafari = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly/.test(ua);
  var iosAutre = ios && /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|GSA\//.test(ua); // navigateurs intégrés : pas d'écran d'accueil
  var android = /Android/.test(ua);
  var macSafari = !ios && /Macintosh/.test(ua) && /Version\/(1[7-9]|[2-9]\d)/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua);
  var androidSansInvite = android && /Firefox|SamsungBrowser|OPR|Opera|MiuiBrowser/.test(ua);

  var invite = null; // événement beforeinstallprompt (Chrome, Edge, Android)
  var mode = ios ? (iosAutre ? "ios-autre" : "ios") : macSafari ? "mac" : androidSansInvite ? "android" : null;

  var PARTAGER = '<svg class="installer__partager" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var icone = (w.RACINE || "") + "assets/icones/icone-192.png";
  var carte = null, minuteur = null;

  function construire() {
    if (carte) return carte;
    carte = d.createElement("aside");
    carte.className = "installer";
    carte.setAttribute("role", "dialog");
    carte.setAttribute("aria-labelledby", "installer-titre");
    carte.setAttribute("aria-hidden", "true");
    carte.innerHTML =
      '<i class="installer__halo" aria-hidden="true"></i>' +
      '<button class="installer__fermer" type="button" data-curseur="' + t("appFermer") + '" aria-label="' + t("appFermer") + '">×</button>' +
      '<div class="installer__tete"><span class="installer__icone"><img src="' + icone + '" alt="" width="64" height="64"></span>' +
      '<div><span class="installer__sur">' + t("appSur") + '</span><strong id="installer-titre">' + t("appTitre") + '</strong></div></div>' +
      '<p class="installer__texte">' + t("appTexte") + '</p>' +
      '<div class="installer__aide"></div>' +
      '<div class="installer__actions"><button class="installer__ok" type="button" data-curseur="' + t("appBouton") + '"><span>' + t("appBouton") + '</span></button>' +
      '<button class="installer__tard" type="button">' + t("appPlusTard") + '</button></div>' +
      '<span class="installer__fleche" aria-hidden="true"></span>';
    d.body.appendChild(carte);
    carte.querySelector(".installer__fermer").addEventListener("click", function () { fermer(true); });
    carte.querySelector(".installer__tard").addEventListener("click", function () { fermer(true); });
    carte.querySelector(".installer__ok").addEventListener("click", installer);
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && carte.classList.contains("ouvert")) fermer(true); });
    return carte;
  }

  function remplirAide() {
    var aide = carte.querySelector(".installer__aide"), ok = carte.querySelector(".installer__ok");
    carte.classList.remove("installer--ios", "installer--iphone");
    if (invite) { aide.innerHTML = ""; ok.hidden = false; return; }
    ok.hidden = true;
    if (mode === "ios" || mode === "ios-autre") {
      carte.classList.add("installer--ios");
      if (mode === "ios" && /iPhone|iPod/.test(ua)) carte.classList.add("installer--iphone");
      aide.innerHTML = (mode === "ios-autre" ? '<p class="installer__note">' + t("appSafari") + '</p>' : "") +
        '<ol class="installer__etapes"><li><span>' + t("appIos1").replace("{partager}", PARTAGER) + '</span></li><li><span>' + t("appIos2") + '</span></li><li><span>' + t("appIos3") + '</span></li></ol>';
    } else if (mode === "mac") {
      aide.innerHTML = '<p class="installer__note">' + t("appMac") + '</p>';
    } else if (mode === "android") {
      aide.innerHTML = '<p class="installer__note">' + t("appAndroid") + '</p>';
    }
  }

  function menuOuvert() { var b = d.getElementById("burger"); return !!b && b.getAttribute("aria-expanded") === "true"; }
  function possible() { return !!invite || !!mode; }

  function ouvrir(manuel) {
    if (!possible() || memo("me-appli") === "installee" && !manuel) return;
    if (!manuel && (d.querySelector(".modale[style*='visible'], .panier.ouvert, .contact-rapide.ouverte") || menuOuvert())) { planifier(6000); return; }
    construire(); remplirAide();
    carte.setAttribute("aria-hidden", "false");
    requestAnimationFrame(function () { requestAnimationFrame(function () { carte.classList.add("ouvert"); }); });
    session("me-appli-vu", "1");
  }

  function fermer(parVisiteur) {
    if (!carte) return;
    carte.classList.remove("ouvert");
    carte.setAttribute("aria-hidden", "true");
    if (parVisiteur) {
      var n = (+memo("me-appli-refus") || 0) + 1;
      memo("me-appli-refus", String(n));
      memo("me-appli-date", String(Date.now()));
    }
  }

  function installer() {
    if (!invite) return;
    invite.prompt();
    invite.userChoice.then(function (c) {
      invite = null;
      if (c && c.outcome === "accepted") { fermer(false); memo("me-appli", "installee"); afficherLiens(); }
      else { fermer(true); afficherLiens(); }
    }).catch(function () {});
  }

  /* Insiste avec élégance : une fois par visite, après un moment de lecture.
     Après plusieurs refus, on espace (2 jours après 3 refus, 7 jours après 6). */
  function attente() {
    var refus = +memo("me-appli-refus") || 0, date = +memo("me-appli-date") || 0, jour = 864e5;
    if (refus >= 6 && Date.now() - date < 7 * jour) return false;
    if (refus >= 3 && Date.now() - date < 2 * jour) return false;
    return true;
  }
  function planifier(delai) {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { ouvrir(false); }, delai);
  }
  function demarrer() {
    if (minuteur || session("me-appli-vu") || !attente() || !possible()) return;
    planifier(session("me-vu") ? 9000 : 14000); // laisse passer l'écran d'accueil animé
    function avance() { // la lecture (30 % de la page) peut avancer l'apparition
      var h = d.documentElement.scrollHeight - innerHeight;
      if (h > 0 && scrollY / h > 0.3) { w.removeEventListener("scroll", avance); planifier(1200); }
    }
    w.addEventListener("scroll", avance, { passive: true });
  }

  /* Liens permanents « Installer l'application » */
  function afficherLiens() {
    d.querySelectorAll("[data-installer]").forEach(function (b) {
      b.hidden = !possible() || memo("me-appli") === "installee" && !invite;
      if (!b.dataset.relie) { b.dataset.relie = "1"; b.addEventListener("click", function (e) { e.preventDefault(); if (menuOuvert()) d.getElementById("burger").click(); if (invite) installer(); else ouvrir(true); }); }
    });
  }

  w.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    invite = e;
    memo("me-appli", "");
    afficherLiens();
    if (carte && carte.classList.contains("ouvert")) remplirAide();
    else demarrer();
  });

  w.addEventListener("appinstalled", function () {
    invite = null; memo("me-appli", "installee"); fermer(false); afficherLiens();
    if (w.Experience && w.Experience.notifier) w.Experience.notifier(t("appMerci"), t("appMerciTexte"));
  });

  function pret() { afficherLiens(); demarrer(); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", pret); else pret();

  w.Installer = { ouvrir: function () { ouvrir(true); }, fermer: function () { fermer(false); } };
})();
