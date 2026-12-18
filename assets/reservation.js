/* ==========================================================================
   Marie Eve Lopez — réservation en ligne (page Contact)
   Les créneaux viennent de l'espace privé de Marie Eve (Supabase) :
   - planning_semaine()  : toute la semaine (lundi à samedi), créneaux libres ou pris,
                           jours off ; seuls les jours « réservables » (lundi et jeudi
                           par défaut) sont cliquables, les autres sont pour information ;
   - reserver_creneau()  : bloque le créneau, il arrive « à confirmer » dans son planning ;
   - demande_disponibilites() : « aucun créneau ne me convient ».
   Si le service ne répond pas, la demande part sur WhatsApp : rien n'est perdu.
   ========================================================================== */
window.Reservation = (function () {
  "use strict";
  var API = "https://wtzyrdeqndeyydudbilw.supabase.co/rest/v1/rpc/";
  var CLE = "sb_publishable_HyCL3GTVsMQD0-as9raqdQ_PKdpSQt7";
  var T = function (k) { return window.t ? window.t(k) : k; };
  var LOCALE = { fr: "fr-FR", en: "en-GB", es: "es-ES", pt: "pt-BR" }[window.LANGUE || "fr"] || "fr-FR";
  var MODALITES = { presentiel: T("lieuBrunoy"), visio: T("lieuVisio"), distance: T("lieuDistance") };
  var NOMS_LANGUES = { en: "anglais", es: "espagnol", pt: "portugais" };
  /* Les options du formulaire ont le nom français pour valeur ; on affiche le texte traduit. */
  function soinAffiche(sel) { return sel.value ? sel.options[sel.selectedIndex].text : ""; }
  /* Où chaque soin peut se faire (d'après Nj, déc. 2026). */
  var LIEUX = {
    "Séance énergétique": ["presentiel", "visio", "distance"],
    "Guidance médiumnique": ["presentiel", "visio"],
    "DTMA": ["presentiel"],
    "Nettoyage énergétique des lieux": ["distance"],
    "Libération des karmas": ["presentiel", "distance"],
    "Déprogrammation de magie": ["presentiel", "distance"],
    "Hypnose régressive": ["presentiel"],
    "Reprogrammation cellulaire": ["presentiel", "distance"]
  };

  function appel(fn, corps) {
    return fetch(API + fn, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CLE },
      body: JSON.stringify(corps || {})
    }).then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); });
  }

  var fmt = function (d, o) { return new Intl.DateTimeFormat(LOCALE, Object.assign({ timeZone: "Europe/Paris" }, o)).format(d); };
  /* Clé triable AAAA-MM-JJ (jour à Paris). */
  var cleJour = function (d) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d); };
  var heure = function (d) { return fmt(d, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", LOCALE === "fr-FR" ? " h " : ":"); };
  var heureCourte = function (d) { return LOCALE === "fr-FR" ? heure(d).replace(" h 00", " h") : heure(d); };
  var dateLongue = function (d) { return fmt(d, { weekday: "long", day: "numeric", month: "long" }); };
  var quandTexte = function (d) { return T("quand").replace("{date}", dateLongue(d)).replace("{heure}", heureCourte(d)); };
  function lundiDe(d) { var x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
  function chiffres(t) { return String(t || "").replace(/[^0-9]/g, ""); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* Créneaux de secours (lundi et jeudi) si le service ne répond pas. */
  function creneauxLocaux() {
    var heures = [[10, 0], [11, 30], [14, 0], [15, 30], [17, 0]], liste = [], j = new Date(), limite = Date.now() + 24 * 3600e3;
    j.setHours(0, 0, 0, 0);
    for (var i = 0; i <= 42; i++) {
      var d = new Date(j); d.setDate(j.getDate() + i);
      if (d.getDay() !== 1 && d.getDay() !== 4) continue;
      heures.forEach(function (h) { var x = new Date(d); x.setHours(h[0], h[1], 0, 0); if (x.getTime() > limite) liste.push({ debut: x, libre: true, reservable: true }); });
    }
    return liste;
  }

  function lienWa(texte) { return window.Site ? Site.lienWhatsApp(texte) : "https://wa.me/33663282830?text=" + encodeURIComponent(texte); }
  function notifier(t, m) { if (window.Experience) Experience.notifier(t, m); }

  function aller(el) {
    if (!el) return;
    if (window.Experience && Experience.defiler) { Experience.defiler(el, -100); return; }
    var y = el.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  /* Liens « Choisir un créneau » depuis les autres pages : on retient d'y aller. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href$="#reserver"]');
    if (!a) return;
    var cible = document.getElementById("reserver");
    if (cible) { e.preventDefault(); aller(cible); return; }
    try { sessionStorage.setItem("me-aller-resa", "1"); } catch (x) {}
  }, true);

  function init(racine) {
    var bloc = (racine || document).querySelector("[data-resa]");
    if (!bloc || bloc.dataset.pret) return;
    bloc.dataset.pret = "1";

    var veutY = false;
    try { veutY = sessionStorage.getItem("me-aller-resa") === "1" || location.hash === "#reserver"; sessionStorage.removeItem("me-aller-resa"); } catch (x) {}
    if (veutY) setTimeout(function () { aller(document.getElementById("reserver")); }, 1300);

    var formC = bloc.querySelector('[data-resa-panneau="creneau"]');
    var formD = bloc.querySelector('[data-resa-panneau="dispos"]');
    var merci = bloc.querySelector("[data-resa-merci]");
    var onglets = bloc.querySelectorAll("[data-resa-onglet]");
    var indic = bloc.querySelector(".resa__indic");
    var etat = { creneaux: [], semaines: [], idx: 0, choisi: null, modalite: "presentiel", secours: false };

    /* ---------- Onglets ---------- */
    function placerIndic() {
      var a = bloc.querySelector('[data-resa-onglet][aria-selected="true"]');
      if (!a || !indic) return;
      indic.style.width = a.offsetWidth + "px";
      indic.style.transform = "translateX(" + a.offsetLeft + "px)";
    }
    function montrer(nom) {
      onglets.forEach(function (o) { o.setAttribute("aria-selected", o.dataset.resaOnglet === nom ? "true" : "false"); });
      merci.hidden = true;
      [formC, formD].forEach(function (f) {
        var vis = f.dataset.resaPanneau === nom;
        if (vis && f.hidden) { f.hidden = false; f.classList.remove("entre"); void f.offsetWidth; f.classList.add("entre"); }
        else if (!vis) f.hidden = true;
      });
      placerIndic();
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
    }
    onglets.forEach(function (o) { o.addEventListener("click", function () { montrer(o.dataset.resaOnglet); }); });
    setTimeout(placerIndic, 60);
    window.addEventListener("resize", placerIndic);

    /* ---------- Champs : validation douce ---------- */
    bloc.querySelectorAll(".champ input, .champ textarea").forEach(function (el) {
      el.addEventListener("input", function () {
        var c = el.closest(".champ");
        c.classList.toggle("valide", el.type === "tel" ? chiffres(el.value).length >= 8 : el.value.trim().length > 1);
        c.classList.remove("erreur");
      });
    });
    function exiger(form, id, test) {
      var el = form.querySelector("#" + id), c = el.closest(".champ");
      var ok = test ? test(el.value) : el.value.trim().length > 0;
      if (!ok) { c.classList.remove("erreur"); void c.offsetWidth; c.classList.add("erreur"); }
      return ok ? null : el;
    }
    var telOk = function (v) { return chiffres(v).length >= 8; };

    /* ---------- Soin et lieu ---------- */
    var soinSel = formC.querySelector("#r-soin");
    var pastLieu = formC.querySelectorAll("[data-resa-modalite] button");
    var aideLieu = formC.querySelector("[data-resa-aide-modalite]");
    function choisirLieu(k) {
      etat.modalite = k;
      pastLieu.forEach(function (b) { b.setAttribute("aria-checked", b.dataset.k === k ? "true" : "false"); });
    }
    function majLieux() {
      var permis = LIEUX[soinSel.value] || ["presentiel", "visio", "distance"];
      pastLieu.forEach(function (b) { b.disabled = permis.indexOf(b.dataset.k) < 0; });
      if (permis.indexOf(etat.modalite) < 0) choisirLieu(permis[0]);
      aideLieu.textContent = permis.length === 1 ? (permis[0] === "distance" ? T("seulDistance") : T("seulBrunoy")) :
        (etat.modalite === "distance" ? T("aideDistance") : "");
    }
    pastLieu.forEach(function (b) { b.addEventListener("click", function () { if (!b.disabled) { choisirLieu(b.dataset.k); majLieux(); } }); });
    soinSel.addEventListener("change", majLieux);
    majLieux();

    /* ---------- Agenda ---------- */
    var titre = bloc.querySelector("[data-agenda-titre]"), grille = bloc.querySelector("[data-agenda-jours]");
    var prec = bloc.querySelector("[data-agenda-prec]"), suiv = bloc.querySelector("[data-agenda-suiv]");
    var choisiTxt = bloc.querySelector("[data-resa-choisi]");

    /* Chaque élément : un créneau { debut, libre, reservable } ou un jour fermé { jour, ferme, motif }. */
    function grouper() {
      var sem = {};
      etat.creneaux.forEach(function (c) {
        var d = c.debut || c.jour;
        var l = lundiDe(d).getTime();
        (sem[l] = sem[l] || {});
        var k = cleJour(d);
        (sem[l][k] = sem[l][k] || []).push(c);
      });
      etat.semaines = Object.keys(sem).sort(function (a, b) { return a - b; }).map(function (l) { return { lundi: new Date(Number(l)), jours: sem[l] }; });
      /* Ouvre sur la première semaine qui a un créneau libre réservable. */
      var ouvert = function (c) { return c.libre && c.reservable && !c.ferme; };
      etat.idx = Math.max(0, etat.semaines.findIndex(function (s) { return Object.keys(s.jours).some(function (k) { return s.jours[k].some(ouvert); }); }));
    }

    function dessiner(sens) {
      if (!etat.semaines.length) {
        titre.textContent = T("aucunCreneau");
        grille.innerHTML = '<div class="agenda__vide"><p>' + T("aucunCreneauTexte") + '</p><button type="button" class="lien-fleche" data-vers-dispos>' + T("indiquerDispos") + "</button></div>";
        grille.querySelector("[data-vers-dispos]").onclick = function () { montrer("dispos"); };
        prec.disabled = suiv.disabled = true;
        return;
      }
      var s = etat.semaines[etat.idx];
      var fin = new Date(s.lundi); fin.setDate(fin.getDate() + 6);
      titre.textContent = T("semaineDu").replace("{debut}", fmt(s.lundi, { day: "numeric", month: "long" })).replace("{fin}", fmt(fin, { day: "numeric", month: "long" }));
      prec.disabled = etat.idx === 0; suiv.disabled = etat.idx === etat.semaines.length - 1;
      var libresSemaine = 0;
      var html = Object.keys(s.jours).sort().map(function (k) {
        var cr = s.jours[k], d = cr[0].debut || cr[0].jour;
        var date = '<p class="agenda__date"><span>' + esc(fmt(d, { weekday: "long" })) + "</span><b>" + esc(fmt(d, { day: "numeric" })) + "</b><small>" + esc(fmt(d, { month: "short" })) + "</small></p>";
        /* Jour off : rien à réserver ni à demander. */
        if (cr[0].ferme) return '<div class="agenda__jour ferme">' + date + '<p class="agenda__ferme">' + T("jourFerme") + "</p></div>";
        var resa = cr.some(function (c) { return c.reservable; });
        var libres = cr.filter(function (c) { return c.libre; }).length;
        if (resa) libresSemaine += libres;
        return '<div class="agenda__jour' + (resa ? "" : " consult") + (libres ? "" : " complet") + '"' + (resa ? "" : ' title="' + esc(T("surDemandeAide")) + '"') + ">" + date +
          '<div class="agenda__heures">' + cr.map(function (c) {
            var iso = c.debut.toISOString();
            var sel = etat.choisi && etat.choisi.getTime() === c.debut.getTime();
            if (!resa) return '<span class="creneau creneau--info' + (c.libre ? "" : " pris") + '" aria-label="' + esc(heureCourte(c.debut)) + " : " + (c.libre ? T("libreSurDemande") : T("dejaPris")) + '">' + esc(heureCourte(c.debut)) + "</span>";
            return '<button type="button" class="creneau' + (sel ? " choisi" : "") + '" data-t="' + iso + '"' + (c.libre ? "" : ' disabled aria-label="' + esc(heureCourte(c.debut)) + " : " + T("dejaPris") + '"') + ' aria-pressed="' + (sel ? "true" : "false") + '">' + esc(heureCourte(c.debut)) + "</button>";
          }).join("") + "</div>" +
          (resa ? (libres ? "" : '<p class="agenda__complet">' + T("complet") + "</p>") : '<p class="agenda__info">' + T("surDemande") + "</p>") + "</div>";
      }).join("");
      if (!libresSemaine) html += '<p class="agenda__note">' + T("semaineComplete") + ' <button type="button" class="lien-texte" data-vers-dispos>' + T("indiquerDispos") + "</button></p>";
      grille.innerHTML = html;
      grille.classList.remove("glisse-g", "glisse-d"); void grille.offsetWidth;
      if (sens) grille.classList.add(sens > 0 ? "glisse-g" : "glisse-d");
      grille.querySelectorAll(".creneau:not([disabled])").forEach(function (b) {
        b.addEventListener("click", function () {
          etat.choisi = new Date(b.dataset.t);
          grille.querySelectorAll(".creneau").forEach(function (x) { var on = x === b; x.classList.toggle("choisi", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
          choisiTxt.hidden = false;
          choisiTxt.innerHTML = T("votreCreneau") + " <b>" + esc(quandTexte(etat.choisi)) + "</b>";
          choisiTxt.classList.remove("pop"); void choisiTxt.offsetWidth; choisiTxt.classList.add("pop");
          bloc.querySelector("#r-erreur-agenda") && (bloc.querySelector("#r-erreur-agenda").hidden = true);
        });
      });
      var vd = grille.querySelector("[data-vers-dispos]"); if (vd) vd.onclick = function () { montrer("dispos"); };
    }
    prec.addEventListener("click", function () { if (etat.idx > 0) { etat.idx--; dessiner(-1); } });
    suiv.addEventListener("click", function () { if (etat.idx < etat.semaines.length - 1) { etat.idx++; dessiner(1); } });

    function charger() {
      return appel("planning_semaine").then(function (rows) {
        etat.secours = false;
        etat.creneaux = (rows || []).map(function (r) {
          return r.ferme ? { jour: new Date(r.jour + "T12:00:00"), ferme: true, motif: r.motif }
            : { debut: new Date(r.debut), libre: !!r.libre, reservable: !!r.reservable };
        });
      }).catch(function () {
        /* Ancienne version du service : lundi et jeudi seulement. */
        return appel("creneaux_libres").then(function (rows) {
          etat.secours = false;
          etat.creneaux = (rows || []).map(function (r) { return { debut: new Date(r.debut), libre: !!r.libre, reservable: true }; });
        });
      }).catch(function () {
        etat.secours = true;
        etat.creneaux = creneauxLocaux();
      }).then(function () {
        if (etat.choisi && !etat.creneaux.some(function (c) { return c.libre && c.reservable && c.debut.getTime() === etat.choisi.getTime(); })) { etat.choisi = null; choisiTxt.hidden = true; }
        grouper(); dessiner();
      });
    }
    charger();

    /* ---------- Merci ---------- */
    function remercier(titreM, texte, messageWa) {
      formC.hidden = true; formD.hidden = true;
      merci.hidden = false;
      merci.querySelector("[data-merci-titre]").textContent = titreM;
      merci.querySelector("[data-merci-texte]").textContent = texte;
      merci.querySelector("[data-merci-wa]").href = lienWa(messageWa);
      merci.classList.remove("entre"); void merci.offsetWidth; merci.classList.add("entre");
      merci.focus({ preventScroll: true });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      setTimeout(function () { aller(bloc); }, 60);
    }
    merci.querySelector("[data-merci-encore]").addEventListener("click", function () { montrer("creneau"); charger(); });
    function ouvrirWa(texte) {
      var a = document.createElement("a"); a.href = lienWa(texte); a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
    }
    function attente(form, oui) {
      var b = form.querySelector("button[type=submit]");
      b.disabled = oui; b.classList.toggle("envoi", oui);
    }
    function erreur(form, txt) {
      var e = form.querySelector("[data-resa-erreur]");
      e.hidden = !txt; e.textContent = txt || "";
    }

    /* ---------- Réserver un créneau ---------- */
    formC.addEventListener("submit", function (e) {
      e.preventDefault();
      erreur(formC, "");
      var manque = [exiger(formC, "r-prenom"), exiger(formC, "r-nom"), exiger(formC, "r-tel", telOk)].filter(Boolean);
      if (!etat.choisi) {
        erreur(formC, T("errCreneau"));
        aller(bloc.querySelector("[data-agenda]"));
        return;
      }
      if (manque.length) { manque[0].focus(); return; }
      var v = function (id) { return formC.querySelector("#" + id).value.trim(); };
      var d = { prenom: v("r-prenom"), nom: v("r-nom"), tel: v("r-tel"), soin: soinSel.value, soinLu: soinAffiche(soinSel), msg: v("r-message"), quand: etat.choisi };
      var quand = quandTexte(d.quand);
      var deux = LOCALE === "fr-FR" ? " : " : ": ";
      var texteWa = [T("waReserve"), "", T("creneau") + deux + quand, T("nom") + deux + d.prenom + " " + d.nom, d.soin ? T("soin") + deux + d.soinLu : "", T("lieu") + deux + MODALITES[etat.modalite]].filter(Boolean).join("\n");
      var langue = NOMS_LANGUES[window.LANGUE] ? "Langue : " + NOMS_LANGUES[window.LANGUE] + "\n" : "";
      attente(formC, true);
      var envoi = etat.secours ? Promise.reject(new Error("secours")) :
        appel("reserver_creneau", { p_prenom: d.prenom, p_nom: d.nom, p_telephone: d.tel, p_debut: d.quand.toISOString(), p_soin: d.soin || null, p_modalite: etat.modalite, p_message: (langue + (d.msg || "")).trim() || null });
      envoi.then(function (r) {
        attente(formC, false);
        if (r === "ok") {
          remercier(T("merciPrenom").replace("{prenom}", d.prenom), T("merciResa").replace("{quand}", quand + " (" + MODALITES[etat.modalite] + ")"), texteWa);
          notifier(T("creneauReserve"), T("creneauReserveTexte"));
          formC.reset(); etat.choisi = null; choisiTxt.hidden = true; majLieux();
          formC.querySelectorAll(".champ").forEach(function (c) { c.classList.remove("valide"); });
          charger();
        } else if (r === "pris") {
          erreur(formC, T("errPris"));
          etat.choisi = null; choisiTxt.hidden = true; charger();
        } else if (r === "invalide") {
          exiger(formC, "r-tel", function () { return false; });
          erreur(formC, T("errTel"));
        } else throw new Error(r);
      }).catch(function () {
        /* Service indisponible : la demande part sur WhatsApp. */
        attente(formC, false);
        ouvrirWa(texteWa.replace(T("waReserve"), T("waSouhaite")) + (d.msg ? "\n\n" + d.msg : ""));
        remercier(T("presqueFini").replace("{prenom}", d.prenom), T("presqueFiniResa").replace("{quand}", quand), texteWa);
      });
    });

    /* ---------- Mes disponibilités (grille jour + moment) ---------- */
    var grilleD = window.Site && Site.grille ? Site.grille(formD.querySelector("[data-dispos-grille]")) : null;
    formD.addEventListener("change", function () { erreur(formD, ""); });
    formD.addEventListener("submit", function (e) {
      e.preventDefault();
      erreur(formD, "");
      var manque = [exiger(formD, "d-prenom"), exiger(formD, "d-nom"), exiger(formD, "d-tel", telOk)].filter(Boolean);
      if (manque.length) { manque[0].focus(); return; }
      var v = function (id) { return formD.querySelector("#" + id).value.trim(); };
      var dispos = grilleD ? grilleD.texteFr() : [], disposLu = grilleD ? grilleD.texte() : [];
      if (!dispos.length && !v("d-precisions")) { erreur(formD, T("errDispos")); return; }
      var lignes = (NOMS_LANGUES[window.LANGUE] ? ["Langue : " + NOMS_LANGUES[window.LANGUE]] : []);
      if (dispos.length) lignes.push("Disponibilités : " + dispos.join(", "));
      if (v("d-precisions")) lignes.push("Précisions : " + v("d-precisions"));
      var selD = formD.querySelector("#d-soin");
      var d = { prenom: v("d-prenom"), nom: v("d-nom"), tel: v("d-tel"), soin: selD.value, soinLu: soinAffiche(selD) };
      var deux = LOCALE === "fr-FR" ? " : " : ": ";
      var lignesWa = [];
      if (disposLu.length) lignesWa.push(T("mesDispos") + deux + disposLu.join(", "));
      if (v("d-precisions")) lignesWa.push(v("d-precisions"));
      var texteWa = [T("waDispos"), "", T("nom") + deux + d.prenom + " " + d.nom, d.soin ? T("soin") + deux + d.soinLu : ""].filter(Boolean).concat(lignesWa).join("\n");
      attente(formD, true);
      appel("demande_disponibilites", { p_prenom: d.prenom, p_nom: d.nom, p_telephone: d.tel, p_soin: d.soin || null, p_message: lignes.join("\n") })
        .then(function (ok) {
          attente(formD, false);
          if (ok !== true) throw new Error("refus");
          remercier(T("merciPrenom").replace("{prenom}", d.prenom), T("merciDispos"), texteWa);
          formD.reset();
          if (grilleD) grilleD.vider();
          formD.querySelectorAll(".champ").forEach(function (c) { c.classList.remove("valide"); });
        }).catch(function () {
          attente(formD, false);
          ouvrirWa(texteWa);
          remercier(T("presqueFini").replace("{prenom}", d.prenom), T("presqueFiniDispos"), texteWa);
        });
    });
  }

  init(document);
  return { init: init };
})();
