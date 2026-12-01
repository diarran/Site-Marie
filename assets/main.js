/* ==========================================================================
   Marie Eve Lopez — liens WhatsApp et formulaire
   ========================================================================== */

/* >>> NUMÉRO WHATSAPP : à remplacer par le vrai numéro, au format
   international sans « + » ni espaces (ex. 33612345678 pour 06 12 34 56 78).
   C'est le seul endroit à modifier : tous les boutons du site l'utilisent. */
var WHATSAPP = "33663282830";

window.Site = (function () {
  function lienWhatsApp(message) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message);
  }
  function messageSoin(soin) {
    var base = t("bonjour") + " ";
    if (soin) return base + t("rdvSoin").replace("{soin}", soin);
    return base + t("rdv");
  }

  /* Tous les liens [data-wa] ouvrent WhatsApp avec un message prérempli. */
  function relierWhatsApp(racine) {
    (racine || document).querySelectorAll("[data-wa]").forEach(function (b) {
      b.href = lienWhatsApp(messageSoin(b.getAttribute("data-wa")));
      b.target = "_blank";
      b.rel = "noopener";
    });
  }

  /* La demande est aussi notée dans l'espace privé de Marie Eve (« À répondre »),
     pour qu'aucun message ne soit oublié. Silencieux en cas d'échec. */
  function envoyerAuSuivi(d) {
    try {
      fetch("https://wtzyrdeqndeyydudbilw.supabase.co/rest/v1/rpc/nouvelle_demande", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: "sb_publishable_HyCL3GTVsMQD0-as9raqdQ_PKdpSQt7" },
        body: JSON.stringify({ p_prenom: d.prenom, p_telephone: d.telephone || null, p_soin: d.soin || null, p_message: d.message || null })
      }).catch(function () {});
    } catch (e) {}
  }

  /* Formulaire de contact : validation animée, puis ouverture de WhatsApp. */
  function formulaire(racine) {
    var form = (racine || document).querySelector("#formulaire");
    if (!form) return;
    var v = function (id) { var el = form.querySelector("#" + id); return el ? el.value.trim() : ""; };
    form.querySelectorAll(".champ input, .champ textarea").forEach(function (el) {
      el.addEventListener("input", function () {
        var c = el.closest(".champ");
        c.classList.toggle("valide", el.value.trim().length > 1);
        c.classList.remove("erreur");
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var champPrenom = form.querySelector("#prenom").closest(".champ");
      if (!v("prenom")) {
        champPrenom.classList.remove("erreur"); void champPrenom.offsetWidth; champPrenom.classList.add("erreur");
        form.querySelector("#prenom").focus();
        return;
      }
      /* Le message WhatsApp est écrit dans la langue de la page ; le suivi
         de Marie Eve reste en français (nom du soin en français, langue indiquée). */
      var deux = LANGUE === "fr" ? "\u00a0: " : ": ";
      var selSoin = form.querySelector("#soin"), soinLu = selSoin && selSoin.value ? selSoin.options[selSoin.selectedIndex].text : "";
      var lignes = [t("bonjour"), ""];
      lignes.push(t("prenom") + deux + v("prenom"));
      if (soinLu) lignes.push(t("soin") + deux + soinLu);
      if (v("commune")) lignes.push(t("villePays") + deux + v("commune"));
      if (v("dispos")) lignes.push(t("dispos") + deux + v("dispos"));
      if (v("message")) { lignes.push(""); lignes.push(v("message")); }
      if (v("telephone")) lignes.splice(3, 0, t("telephone") + deux + v("telephone"));
      var NOMS_LANGUES = { en: "anglais", es: "espagnol", pt: "portugais" };
      envoyerAuSuivi({ prenom: v("prenom"), telephone: v("telephone"), soin: v("soin"),
        message: [NOMS_LANGUES[LANGUE] && "Langue\u00a0: " + NOMS_LANGUES[LANGUE], v("commune") && "Ville ou pays : " + v("commune"), v("dispos") && "Disponibilités : " + v("dispos"), v("message")].filter(Boolean).join("\n") });
      var url = lienWhatsApp(lignes.join("\n"));
      if (window.Experience) Experience.notifier(t("messagePret"), t("messagePretTexte"));
      var a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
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
    formulaire(racine);
    var an = document.getElementById("annee");
    if (an) an.textContent = new Date().getFullYear();
  }

  initPage(document);
  return { initPage: initPage, relierWhatsApp: relierWhatsApp, lienWhatsApp: lienWhatsApp, messageSoin: messageSoin };
})();
