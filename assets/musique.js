/* ==========================================================================
   Marie Eve Lopez — musique d'ambiance
   « Harpe de cristal 02 », Anne-Laure Glannaz (assets/audio).
   Activée par défaut. Les navigateurs interdisent le son avant tout geste du
   visiteur : elle démarre donc à sa première interaction (toucher, clic,
   touche). S'il la coupe, son choix est retenu. Commandes : bouton flottant
   (ordinateur) et interrupteur en bas du menu (téléphone).
   L'élément audio vit hors du contenu : il continue pendant la navigation.
   ========================================================================== */
window.Musique = (function () {
  "use strict";
  var FICHIER = (window.RACINE || "") + "assets/audio/harpe-de-cristal.mp3";
  var VOLUME = 0.38;
  var CLE = "me-musique";
  var audio = null, actif = false, fondu = null;
  var btns = Array.prototype.slice.call(document.querySelectorAll(".musique, .musique-menu"));

  function memoriser(v) { try { localStorage.setItem(CLE, v ? "1" : "0"); } catch (e) {} }
  function souhaite() { try { return localStorage.getItem(CLE) !== "0"; } catch (e) { return true; } }

  function creer() {
    if (audio) return audio;
    audio = new Audio();
    audio.src = FICHIER;
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0;
    try { var t = parseFloat(sessionStorage.getItem("me-musique-t")); if (t > 0) audio.currentTime = t; } catch (e) {}
    setInterval(function () { if (actif) try { sessionStorage.setItem("me-musique-t", String(audio.currentTime)); } catch (e) {} }, 2000);
    return audio;
  }

  function versVolume(cible, duree, fin) {
    clearInterval(fondu);
    var depart = audio.volume, t0 = Date.now();
    fondu = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / duree);
      audio.volume = Math.max(0, Math.min(1, depart + (cible - depart) * k));
      if (k >= 1) { clearInterval(fondu); if (fin) fin(); }
    }, 40);
  }

  function annoncer() {
    btns.forEach(function (btn) {
      btn.setAttribute("aria-pressed", actif ? "true" : "false");
      btn.setAttribute("aria-label", actif ? t("couperMusique") : t("lancerMusique"));
      btn.classList.toggle("joue", actif);
    });
    var ev;
    try { ev = new CustomEvent("musique", { detail: { actif: actif } }); }
    catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("musique", false, false, { actif: actif }); }
    document.dispatchEvent(ev);
  }

  function jouer() {
    creer();
    actif = true; annoncer(); memoriser(true);
    var p = audio.play();
    if (p && p.catch) p.catch(function () { actif = false; annoncer(); });
    versVolume(VOLUME, 2200);
  }
  function pause() {
    actif = false; annoncer(); memoriser(false);
    if (!audio) return;
    versVolume(0, 700, function () { if (!actif) audio.pause(); });
  }
  function basculer() { if (actif) pause(); else jouer(); }

  btns.forEach(function (btn) { btn.addEventListener("click", function (e) { e.stopPropagation(); basculer(); }); });

  /* Musique voulue (par défaut, ou choisie lors d'une visite précédente) :
     elle démarre dès qu'il touche la page (seul moment autorisé). */
  if (souhaite()) {
    btns.forEach(function (btn) { btn.classList.add("attend"); });
    var reprise = function (e) {
      if (e && e.target && e.target.closest && e.target.closest(".musique, .musique-menu, .outil--son")) return nettoyer();
      nettoyer();
      if (!actif && souhaite()) jouer();
    };
    var nettoyer = function () {
      ["pointerdown", "keydown", "touchstart"].forEach(function (t) { document.removeEventListener(t, reprise, true); });
      btns.forEach(function (btn) { btn.classList.remove("attend"); });
    };
    ["pointerdown", "keydown", "touchstart"].forEach(function (t) { document.addEventListener(t, reprise, true); });
  }

  /* Coupée quand l'onglet est caché, reprise au retour. */
  document.addEventListener("visibilitychange", function () {
    if (!audio || !actif) return;
    if (document.hidden) audio.pause(); else { var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
  });

  return { basculer: basculer, jouer: jouer, pause: pause, estActive: function () { return actif; } };
})();
