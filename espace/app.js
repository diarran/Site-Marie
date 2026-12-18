/* ==========================================================================
   Mon espace — tableau de bord privé de Marie Eve
   Données : Supabase (projet « marie-eve-espace », Paris). Chaque donnée n'est
   lisible que par le compte de Marie Eve (sécurité au niveau des lignes).
   ========================================================================== */
(function () {
  "use strict";

  var SUPABASE_URL = "https://wtzyrdeqndeyydudbilw.supabase.co";
  var SUPABASE_CLE = "sb_publishable_HyCL3GTVsMQD0-as9raqdQ_PKdpSQt7";

  var SOINS = [
    "Séance énergétique", "Guidance médiumnique", "DTMA", "Nettoyage énergétique des lieux",
    "Libération des karmas", "Déprogrammation de magie", "Hypnose régressive", "Reprogrammation cellulaire"
  ];
  var PRIX = function (soin) { return soin === "Déprogrammation de magie" ? 100 : 80; };
  var MODALITES = { presentiel: "À Brunoy", visio: "En visio", distance: "À distance" };

  var MODELES_DEFAUT = [
    { titre: "Bien reçu", texte: "Bonjour {prenom}, merci pour votre message 🙏 Je reviens vers vous au plus vite.\nBelle journée,\nMarie Eve" },
    { titre: "Proposer un créneau", texte: "Bonjour {prenom}, je peux vous recevoir le {date} à {heure}. Est-ce que cela vous convient ?\nMarie Eve" },
    { titre: "Confirmer le rendez-vous", texte: "Bonjour {prenom}, c’est noté pour votre séance ({soin}) le {date} à {heure}. La séance dure 1 h, tarif {prix}.\nÀ bientôt,\nMarie Eve" },
    { titre: "Rappel la veille", texte: "Bonjour {prenom}, petit rappel de notre rendez-vous demain, {date} à {heure}. En cas d’empêchement, merci de me prévenir.\nÀ demain,\nMarie Eve" },
    { titre: "Tarifs et déroulé", texte: "Bonjour {prenom}, toutes mes séances durent 1 h et sont à 80 €, sauf la déprogrammation de magie à 100 €. Je reçois chez moi à Brunoy, et certaines prestations se font aussi en visio ou à distance.\nMarie Eve" },
    { titre: "Beaucoup de demandes", texte: "Bonjour {prenom}, merci pour votre patience. Je reçois beaucoup de messages en ce moment et je vous réponds personnellement dès que possible.\nMarie Eve" },
    { titre: "Après la séance", texte: "Bonjour {prenom}, merci pour votre confiance. Pensez à bien vous hydrater et à vous reposer dans les jours qui viennent. N’hésitez pas à me donner de vos nouvelles.\nMarie Eve" }
  ];

  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  var etat = { user: null, clientes: [], rdv: [], modeles: [], resa: null, vue: "repondre", jour: debutJour(new Date()), filtre: "toutes", recherche: "" };
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------------- Outils ---------------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function debutJour(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function memeJour(a, b) { return debutJour(a).getTime() === debutJour(b).getTime(); }
  function ajouterJours(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function lundi(d) { var x = debutJour(d); var j = (x.getDay() + 6) % 7; return ajouterJours(x, -j); }
  function fmt(d, o) { return new Intl.DateTimeFormat("fr-FR", o).format(new Date(d)); }
  function heure(d) { return fmt(d, { hour: "2-digit", minute: "2-digit" }).replace(":", " h "); }
  function dateLongue(d) { return fmt(d, { weekday: "long", day: "numeric", month: "long" }); }
  function iso2input(d) { var x = new Date(d); var p = function (n) { return String(n).padStart(2, "0"); }; return x.getFullYear() + "-" + p(x.getMonth() + 1) + "-" + p(x.getDate()); }
  function hhmm(d) { var x = new Date(d); return String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0"); }
  function nomComplet(c) { return c ? [c.prenom, c.nom].filter(Boolean).join(" ") : ""; }
  function initiale(s) { return (s || "?").trim().charAt(0).toUpperCase(); }
  function cliente(id) { return etat.clientes.find(function (c) { return c.id === id; }); }
  function nomRdv(r) { var c = cliente(r.cliente_id); return c ? nomComplet(c) : (r.nom_libre || "Rendez-vous"); }
  function telAffiche(t) {
    var n = chiffres(t);
    if (n.length === 10 && n.charAt(0) === "0") return n.replace(/(\d{2})(?=\d)/g, "$1 ");
    return t || "";
  }
  function chiffres(t) { return String(t || "").replace(/[^0-9]/g, ""); }

  /* Numéro français (06…) ou international (+33…) vers le format WhatsApp. */
  function numeroWa(tel) {
    var t = String(tel || "").trim();
    if (!t) return "";
    var plus = t.charAt(0) === "+";
    var n = chiffres(t);
    if (plus) return n;
    if (n.indexOf("00") === 0) return n.slice(2);
    if (n.length === 10 && n.charAt(0) === "0") return "33" + n.slice(1);
    return n;
  }
  function lienWa(tel, texte) {
    var n = numeroWa(tel);
    return "https://wa.me/" + n + (texte ? "?text=" + encodeURIComponent(texte) : "");
  }
  function ouvrir(url) {
    var a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  }

  function depuis(d) {
    var ms = Date.now() - new Date(d).getTime();
    var h = ms / 3600e3;
    var txt, cls;
    if (h < 1) txt = "à l’instant";
    else if (h < 24) txt = Math.floor(h) + " h";
    else { var j = Math.floor(h / 24); txt = j + (j > 1 ? " jours" : " jour"); }
    cls = h < 24 ? "frais" : h < 48 ? "tiede" : "froid";
    return { txt: txt, cls: cls };
  }

  var toastTimer;
  function toast(msg, action, fn) {
    var t = $("#toast");
    t.innerHTML = "<span>" + esc(msg) + "</span>" + (action ? '<button type="button">' + esc(action) + "</button>" : "");
    t.hidden = false;
    if (action) t.querySelector("button").onclick = function () { t.hidden = true; fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, action ? 6000 : 3000);
  }
  function oups(e) { console.error(e); toast("Oups, ça n’a pas marché. Vérifiez la connexion internet."); }

  /* ---------------- Feuille (fenêtre du bas) ---------------- */
  function feuille(html, init) {
    var f = $("#feuille"), v = $("#voile");
    $("#toast").hidden = true;
    $("#feuille-corps").innerHTML = html;
    f.classList.remove("ferme");
    f.hidden = false; v.hidden = false;
    $("#feuille-corps").scrollTop = 0;
    if (init) init($("#feuille-corps"));
  }
  function fermer() {
    var f = $("#feuille");
    if (f.hidden) return;
    f.classList.add("ferme");
    setTimeout(function () { f.hidden = true; $("#voile").hidden = true; $("#feuille-corps").innerHTML = ""; }, 220);
  }
  $("#voile").addEventListener("click", fermer);
  (function glisserPourFermer() {
    var f = $("#feuille"), y0 = null;
    f.addEventListener("touchstart", function (e) { if ($("#feuille-corps").scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    f.addEventListener("touchmove", function (e) { if (y0 !== null && e.touches[0].clientY - y0 > 90) { y0 = null; fermer(); } }, { passive: true });
    f.addEventListener("touchend", function () { y0 = null; });
  })();

  /* ---------------- Données ---------------- */
  function charger() {
    return Promise.all([
      sb.from("clientes").select("*").order("prenom"),
      sb.from("rendez_vous").select("*").order("debut"),
      sb.from("modeles").select("*").order("ordre"),
      sb.from("reglages_reservation").select("*").maybeSingle()
    ]).then(function (r) {
      r.slice(0, 3).forEach(function (x) { if (x.error) throw x.error; });
      etat.resa = r[3] && !r[3].error ? r[3].data : null;
      etat.clientes = r[0].data; etat.rdv = r[1].data; etat.modeles = r[2].data;
      if (!etat.modeles.length) {
        return sb.from("modeles").insert(MODELES_DEFAUT.map(function (m, i) { return { titre: m.titre, texte: m.texte, ordre: i }; })).select()
          .then(function (x) { if (!x.error) etat.modeles = x.data; });
      }
    }).then(function () { badge(); afficher(); }).catch(oups);
  }

  function badge() {
    var n = etat.clientes.filter(function (c) { return c.statut === "a_repondre"; }).length;
    var p = $("#pastille-repondre");
    p.hidden = !n; p.textContent = n > 99 ? "99+" : n;
    if (navigator.setAppBadge) { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () {}); }
  }

  function majCliente(id, champs) {
    return sb.from("clientes").update(champs).eq("id", id).select().single().then(function (r) {
      if (r.error) throw r.error;
      var i = etat.clientes.findIndex(function (c) { return c.id === id; });
      if (i >= 0) etat.clientes[i] = r.data;
      badge(); return r.data;
    });
  }

  /* ---------------- Navigation ---------------- */
  var TITRES = { repondre: "À répondre", planning: "Planning", clientes: "Clientes", messages: "Messages types" };
  function route() {
    var h = location.hash.replace("#", "");
    var m;
    if ((m = h.match(/^cliente=(.+)$/))) { etat.vue = "repondre"; afficher(); ficheCliente(m[1]); history.replaceState(null, "", "#repondre"); return; }
    if ((m = h.match(/^rdv=(.+)$/))) {
      var r = etat.rdv.find(function (x) { return x.id === m[1]; });
      etat.vue = "planning"; if (r) etat.jour = debutJour(r.debut);
      afficher(); if (r) ficheRdv(r.id); history.replaceState(null, "", "#planning"); return;
    }
    etat.vue = TITRES[h] ? h : "repondre";
    afficher();
  }
  window.addEventListener("hashchange", function () { fermer(); route(); });

  function afficher() {
    document.querySelectorAll("[data-onglet]").forEach(function (a) { a.classList.toggle("actif", a.dataset.onglet === etat.vue); });
    var maintenant = new Date();
    $("#haut-date").textContent = dateLongue(maintenant);
    $("#haut-titre").innerHTML = etat.vue === "repondre" ? (maintenant.getHours() < 18 ? "Bonjour <em>Marie Eve</em>" : "Bonsoir <em>Marie Eve</em>") : esc(TITRES[etat.vue]);
    var c = $("#contenu");
    var html = { repondre: vueRepondre, planning: vuePlanning, clientes: vueClientes, messages: vueMessages }[etat.vue]();
    c.innerHTML = '<div class="vue">' + html + "</div>";
    lier(c);
  }
  window.addEventListener("scroll", function () { $(".haut").classList.toggle("ombre", scrollY > 4); }, { passive: true });

  /* Délégation des clics : data-action="nom" data-id="…" */
  function lier(racine) {
    racine.querySelectorAll("[data-action]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        var fn = ACTIONS[el.dataset.action];
        if (fn) fn(el.dataset.id, el);
      });
    });
  }

  /* ---------------- Vue : À répondre ---------------- */
  function carteAttente(c) {
    var d = depuis(c.attend_depuis || c.created_at);
    return '<article class="carte carte--clic" data-action="fiche" data-id="' + c.id + '">' +
      '<div class="carte__haut"><div class="avatar">' + esc(initiale(c.prenom)) + "</div><div>" +
      '<p class="carte__nom">' + esc(nomComplet(c)) + "</p>" +
      '<p class="carte__sous">' + (c.source === "site" ? '<span class="etiquette etiquette--site">Site</span>' : "") + esc(c.soin_souhaite || telAffiche(c.telephone)) + "</p></div>" +
      '<span class="attente attente--' + d.cls + '">' + esc(d.txt) + "</span></div>" +
      (c.message || c.notes ? '<p class="carte__msg">' + esc(c.message || c.notes) + "</p>" : "") +
      '<div class="carte__actions">' +
      '<button class="btn btn--wa" data-action="repondre" data-id="' + c.id + '"' + (c.telephone ? "" : " disabled") + '><svg viewBox="0 0 24 24"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>Répondre</button>' +
      '<button class="btn btn--ok" data-action="fait" data-id="' + c.id + '"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>C’est fait</button>' +
      "</div></article>";
  }

  /* Réservation faite sur le site, en attente de confirmation */
  function carteResa(r) {
    var c = cliente(r.cliente_id);
    return '<article class="carte carte--resa carte--clic" data-action="rdv" data-id="' + r.id + '">' +
      '<div class="carte__haut"><div class="avatar avatar--resa">' + esc(String(new Date(r.debut).getDate())) + "</div><div>" +
      '<p class="carte__nom">' + esc(nomRdv(r)) + "</p>" +
      '<p class="carte__sous"><span class="etiquette etiquette--site">Réservé sur le site</span></p></div></div>' +
      '<p class="carte__resa-quand">' + esc(dateLongue(r.debut)) + " à " + esc(hhmm(r.debut)) + "</p>" +
      '<p class="carte__sous">' + esc(r.soin || "Prestation à préciser") + " · " + esc(MODALITES[r.modalite]) + (c && c.telephone ? " · " + esc(telAffiche(c.telephone)) : "") + "</p>" +
      (r.notes ? '<p class="carte__msg">' + esc(r.notes) + "</p>" : "") +
      '<div class="carte__actions"><button class="btn btn--ok" data-action="valider-resa" data-id="' + r.id + '"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>Confirmer</button>' +
      '<button class="btn" data-action="refuser-resa" data-id="' + r.id + '">Refuser</button></div></article>';
  }

  function vueRepondre() {
    var aRepondre = etat.clientes.filter(function (c) { return c.statut === "a_repondre"; })
      .sort(function (a, b) { return new Date(a.attend_depuis || a.created_at) - new Date(b.attend_depuis || b.created_at); });
    var auj = etat.rdv.filter(function (r) { return memeJour(r.debut, new Date()); });
    var prochain = etat.rdv.find(function (r) { return new Date(r.debut).getTime() + r.duree_min * 60e3 > Date.now(); });
    var attente = etat.clientes.filter(function (c) { return c.statut === "attente"; });

    var h = '<div class="resume">' +
      '<a class="tuile tuile--violet" href="#repondre"><b>' + aRepondre.length + "</b><span>" + (aRepondre.length > 1 ? "clientes attendent" : "cliente attend") + " une réponse</span></a>" +
      '<a class="tuile" href="#planning"><b>' + auj.length + "</b><span>rendez-vous aujourd’hui</span></a></div>";
    if (prochain) {
      h += '<div class="prochain" data-action="rdv" data-id="' + prochain.id + '"><div class="prochain__heure">' + esc(heure(prochain.debut).replace(" h ", ":")) + "</div><div>" +
        '<p class="discret">' + (memeJour(prochain.debut, new Date()) ? "Prochain rendez-vous" : esc(dateLongue(prochain.debut))) + "</p>" +
        "<p><b>" + esc(nomRdv(prochain)) + "</b> · " + esc(prochain.soin || MODALITES[prochain.modalite]) + "</p></div></div>";
    }
    var aConfirmer = etat.rdv.filter(function (r) { return r.statut === "a_confirmer" && new Date(r.debut) > new Date(); });
    if (aConfirmer.length) {
      h += '<div class="section-titre"><h2>Réservations à confirmer</h2><small>' + aConfirmer.length + "</small></div>";
      h += aConfirmer.map(carteResa).join("");
    }
    h += '<div class="section-titre"><h2>Qui attend ?</h2><small>les plus anciennes en haut</small></div>';
    if (!aRepondre.length) {
      h += '<div class="vide"><div class="vide__icone">🌸</div><h3>Tout est à jour</h3><p>Quand une cliente vous écrit, touchez <b>+</b> pour l’ajouter ici en quelques secondes.</p></div>';
    } else h += aRepondre.map(carteAttente).join("");
    if (attente.length) {
      h += '<div class="section-titre"><h2>J’attends leur réponse</h2><small>' + attente.length + "</small></div>";
      h += attente.map(function (c) {
        return '<article class="carte carte--clic" data-action="fiche" data-id="' + c.id + '"><div class="carte__haut"><div class="avatar">' + esc(initiale(c.prenom)) + '</div><div><p class="carte__nom">' + esc(nomComplet(c)) + '</p><p class="carte__sous">Relancée le ' + esc(fmt(c.updated_at, { day: "numeric", month: "short" })) + "</p></div></div></article>";
      }).join("");
    }
    return h;
  }

  /* Jours off : repos chaque semaine (dimanche toujours) ou congé à une date. */
  function reglagesResa() { return etat.resa || { actif: true, jours: [1, 4], heures: ["10:00", "11:30", "14:00", "15:30", "17:00"], duree_min: 60, delai_h: 24, semaines: 6, repos: [7], dates_off: [] }; }
  function jourOff(d) {
    var g = reglagesResa(), dow = (new Date(d).getDay() + 6) % 7 + 1;
    if (dow === 7 || (g.repos || []).indexOf(dow) >= 0) return "repos";
    return (g.dates_off || []).indexOf(iso2input(d)) >= 0 ? "conge" : null;
  }
  function sauverResa(champs) {
    var g = reglagesResa();
    var tout = { owner: etat.user.id, actif: g.actif, jours: g.jours, heures: g.heures, duree_min: g.duree_min, delai_h: g.delai_h, semaines: g.semaines || 6,
      repos: g.repos || [7], dates_off: g.dates_off || [], updated_at: new Date().toISOString() };
    Object.keys(champs).forEach(function (k) { tout[k] = champs[k]; });
    return sb.from("reglages_reservation").upsert(tout, { onConflict: "owner" }).select().single().then(function (y) {
      if (y.error) throw y.error; etat.resa = y.data; return y.data;
    });
  }

  /* ---------------- Vue : Planning ---------------- */
  function vuePlanning() {
    var l = lundi(etat.jour);
    var jours = [];
    for (var i = 0; i < 7; i++) jours.push(ajouterJours(l, i));
    var h = '<div class="semaine-nav"><button class="rond" data-action="semaine" data-id="-7" aria-label="Semaine précédente"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      "<h2>" + esc(fmt(etat.jour, { month: "long", year: "numeric" })) + "</h2>" +
      '<button class="rond" data-action="semaine" data-id="7" aria-label="Semaine suivante"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button></div>';
    h += '<div class="jours">' + jours.map(function (d) {
      var a = etat.rdv.some(function (r) { return memeJour(r.debut, d); });
      return '<button class="jour' + (jourOff(d) ? " off" : "") + (memeJour(d, etat.jour) ? " choisi" : "") + (memeJour(d, new Date()) ? " aujourdhui" : "") + (a ? " a-rdv" : "") + '" data-action="jour" data-id="' + d.toISOString() + '"><small>' + esc(fmt(d, { weekday: "short" }).replace(".", "")) + "</small><b>" + d.getDate() + "</b><i></i></button>";
    }).join("") + "</div>";
    var duJour = etat.rdv.filter(function (r) { return memeJour(r.debut, etat.jour); });
    h += '<div class="section-titre"><h2 style="text-transform:capitalize">' + esc(dateLongue(etat.jour)) + "</h2>" +
      (memeJour(etat.jour, new Date()) ? "" : '<button class="lien" data-action="aujourdhui">Aujourd’hui</button>') + "</div>";
    var off = jourOff(etat.jour);
    if (off === "repos") h += '<div class="encart encart--off"><p><b>Jour de repos.</b> Les clients ne peuvent ni réserver ni demander ce jour. Les jours de repos se changent dans les Réglages.</p></div>';
    else if (off === "conge") h += '<div class="encart encart--off"><p><b>Jour off.</b> Les clients ne peuvent ni réserver ni demander ce jour.</p><button class="btn" data-action="jour-off" data-id="' + iso2input(etat.jour) + '">Rouvrir ce jour</button></div>';
    else if (etat.jour >= debutJour(new Date())) h += '<button class="lien lien--off" data-action="jour-off" data-id="' + iso2input(etat.jour) + '">Mettre ce jour en jour off</button>';
    if (!duJour.length) h += '<div class="vide"><div class="vide__icone">☾</div><h3>' + (off ? "Jour off" : "Journée libre") + "</h3><p>Aucun rendez-vous ce jour-là.</p></div>";
    h += duJour.map(function (r) {
      var fin = new Date(new Date(r.debut).getTime() + r.duree_min * 60e3);
      var c = cliente(r.cliente_id);
      return '<div class="rdv" data-action="rdv" data-id="' + r.id + '"><div class="rdv__heure">' + esc(hhmm(r.debut)) + "<small>" + esc(hhmm(fin)) + "</small></div>" +
        '<article class="carte rdv__carte modalite-' + r.modalite + (fin < new Date() ? " passe" : "") + (r.statut === "a_confirmer" ? " a-confirmer" : "") + '"><p class="carte__nom">' + esc(nomRdv(r)) + (r.statut === "a_confirmer" ? ' <span class="etiquette etiquette--confirmer">À confirmer</span>' : "") + "</p>" +
        '<p class="carte__sous">' + esc(r.soin || "Séance") + " · " + esc(MODALITES[r.modalite]) + (r.prix != null ? " · " + r.prix + " €" : "") + "</p>" +
        (c && c.telephone ? "" : "") + "</article></div>";
    }).join("");
    h += '<div class="menu-actions" style="margin-top:16px"><button class="btn btn--plein btn--large" data-action="nouveau-rdv">Ajouter un rendez-vous</button>' +
      '<button class="btn btn--large" data-action="imprimer"><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/></svg>Télécharger ou imprimer (semaine, mois)</button></div>';
    return h;
  }

  /* ---------------- Vue : Clientes ---------------- */
  function vueClientes() {
    var q = etat.recherche.toLowerCase();
    var liste = etat.clientes.filter(function (c) {
      if (etat.filtre !== "toutes" && c.statut !== etat.filtre) return false;
      if (!q) return true;
      return (nomComplet(c) + " " + (c.telephone || "") + " " + chiffres(c.telephone)).toLowerCase().indexOf(q) >= 0;
    });
    var F = { toutes: "Toutes", a_repondre: "À répondre", attente: "J’attends sa réponse", ok: "À jour" };
    var h = '<div class="recherche"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="q" placeholder="Chercher un prénom, un numéro…" value="' + esc(etat.recherche) + '"></div>';
    h += '<div class="filtres choix">' + Object.keys(F).map(function (k) { return '<button class="' + (etat.filtre === k ? "actif" : "") + '" data-action="filtre" data-id="' + k + '">' + F[k] + "</button>"; }).join("") + "</div>";
    if (!liste.length) h += '<div class="vide"><div class="vide__icone">✧</div><h3>Aucune cliente</h3><p>' + (etat.clientes.length ? "Rien ne correspond à la recherche." : "Ajoutez votre première cliente avec le bouton +.") + "</p></div>";
    h += '<div id="liste-clientes">' + liste.map(function (c) {
      var nb = etat.rdv.filter(function (r) { return r.cliente_id === c.id; }).length;
      var pt = c.statut === "a_repondre" ? '<span class="attente attente--' + depuis(c.attend_depuis || c.created_at).cls + '">à répondre</span>' : c.statut === "attente" ? '<span class="attente attente--tiede">en attente</span>' : "";
      return '<article class="carte carte--clic" data-action="fiche" data-id="' + c.id + '"><div class="carte__haut"><div class="avatar">' + esc(initiale(c.prenom)) + '</div><div><p class="carte__nom">' + esc(nomComplet(c)) + '</p><p class="carte__sous">' + esc(telAffiche(c.telephone) || "Pas de numéro") + (nb ? " · " + nb + " séance" + (nb > 1 ? "s" : "") : "") + "</p></div>" + pt + "</div></article>";
    }).join("") + "</div>";
    return h;
  }

  /* ---------------- Vue : Messages types ---------------- */
  function vueMessages() {
    var h = '<div class="encart"><p>Vos réponses toutes prêtes. Depuis une cliente, touchez <b>Répondre</b> : le message s’ouvre dans WhatsApp avec son prénom déjà mis, il ne reste qu’à envoyer.</p><p class="aide">Mots remplacés automatiquement : {prenom}, {date}, {heure}, {soin}, {prix}.</p></div>';
    h += '<div class="section-titre"><h2>Mes messages</h2><small>' + etat.modeles.length + "</small></div>";
    h += etat.modeles.map(function (m) { return '<button class="modele" style="margin-bottom:10px" data-action="modele" data-id="' + m.id + '"><b>' + esc(m.titre) + "</b><span>" + esc(m.texte) + "</span></button>"; }).join("");
    h += '<div style="margin-top:8px"><button class="btn btn--plein btn--large" data-action="modele">Nouveau message type</button></div>';
    return h;
  }

  /* ---------------- Fiches et formulaires ---------------- */
  function ficheCliente(id) {
    var c = cliente(id);
    if (!c) return;
    var rdvs = etat.rdv.filter(function (r) { return r.cliente_id === id; }).sort(function (a, b) { return new Date(b.debut) - new Date(a.debut); });
    var S = { a_repondre: "À répondre", attente: "J’attends sa réponse", ok: "À jour" };
    feuille(
      '<div class="feuille__entete"><div class="carte__haut"><div class="avatar">' + esc(initiale(c.prenom)) + "</div><div><h2>" + esc(nomComplet(c)) + '</h2><p class="discret">' + esc(telAffiche(c.telephone) || "Pas de numéro") + "</p></div></div>" +
      '<button class="rond" data-action="editer-cliente" data-id="' + id + '" aria-label="Modifier"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div>' +
      '<div class="rangee"><button class="btn btn--wa" data-action="repondre" data-id="' + id + '"' + (c.telephone ? "" : " disabled") + ">Écrire sur WhatsApp</button>" +
      (c.telephone ? '<a class="btn" href="tel:' + esc(c.telephone.replace(/\s/g, "")) + '">Appeler</a>' : "") + "</div>" +
      '<div><p class="aide" style="margin-bottom:6px">Où en êtes-vous avec elle ?</p><div class="choix">' + Object.keys(S).map(function (k) { return '<button class="' + (c.statut === k ? "actif" : "") + '" data-action="statut" data-id="' + id + "|" + k + '">' + S[k] + "</button>"; }).join("") + "</div></div>" +
      (c.message ? '<div><p class="aide" style="margin-bottom:6px">Message reçu' + (c.source === "site" ? " par le site" : "") + (c.soin_souhaite ? " · " + esc(c.soin_souhaite) : "") + '</p><p class="carte__msg" style="-webkit-line-clamp:unset;margin:0">' + esc(c.message) + "</p></div>" : "") +
      '<label class="champ"><span>Notes personnelles</span><textarea id="notes-cliente" placeholder="Ce qu’elle traverse, ce que vous avez perçu, à quoi penser…">' + esc(c.notes || "") + "</textarea></label>" +
      '<div class="section-titre" style="margin:4px 0 0"><h2>Séances</h2><button class="lien" data-action="nouveau-rdv" data-id="' + id + '">+ Rendez-vous</button></div>' +
      (rdvs.length ? rdvs.map(function (r) { return '<div class="carte carte--clic" data-action="rdv" data-id="' + r.id + '" style="margin:0"><p class="carte__nom" style="text-transform:capitalize">' + esc(dateLongue(r.debut)) + " · " + esc(hhmm(r.debut)) + '</p><p class="carte__sous">' + esc(r.soin || "Séance") + " · " + esc(MODALITES[r.modalite]) + "</p></div>"; }).join("") : '<p class="discret">Aucune séance pour l’instant.</p>') +
      '<button class="btn btn--danger" data-action="supprimer-cliente" data-id="' + id + '">Supprimer la fiche</button>',
      function (r) {
        lier(r);
        var t = r.querySelector("#notes-cliente"), timer;
        t.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { majCliente(id, { notes: t.value }).catch(oups); }, 700); });
      }
    );
  }

  /* Ajout express : « une cliente m'a écrit » */
  function formCliente(id, rapide) {
    var c = id ? cliente(id) : null;
    var Q = [["0", "Aujourd’hui"], ["1", "Hier"], ["3", "Il y a 2-3 jours"], ["7", "Il y a 1 semaine"], ["30", "Plus longtemps"]];
    feuille(
      "<h2>" + (c ? "Modifier la fiche" : "Une cliente m’a <em>écrit</em>") + "</h2>" +
      (c ? "" : '<p class="discret">Ajoutez-la en quelques secondes : elle apparaîtra dans « À répondre ».</p>') +
      '<form id="f-cliente" class="menu-actions">' +
      '<div class="ligne"><label class="champ"><span>Prénom *</span><input id="c-prenom" required autocomplete="off" value="' + esc(c ? c.prenom : "") + '"></label>' +
      '<label class="champ"><span>Nom</span><input id="c-nom" autocomplete="off" value="' + esc(c ? c.nom || "" : "") + '"></label></div>' +
      '<label class="champ"><span>Numéro WhatsApp</span><input id="c-tel" type="tel" inputmode="tel" placeholder="06 12 34 56 78" value="' + esc(c ? c.telephone || "" : "") + '"></label>' +
      '<p class="aide" id="c-doublon" hidden></p>' +
      (c ? "" : '<div><p class="aide" style="margin-bottom:6px">Elle a écrit…</p><div class="choix" id="c-quand">' + Q.map(function (q, i) { return '<button type="button" class="' + (i === 0 ? "actif" : "") + '" data-j="' + q[0] + '">' + q[1] + "</button>"; }).join("") + "</div></div>") +
      (c ? "" : '<label class="champ"><span>Ce qu’elle demande (facultatif)</span><textarea id="c-msg" placeholder="Ex. : veut une séance énergétique, dispo le samedi"></textarea></label>') +
      '<button class="btn btn--plein btn--large" type="submit">' + (c ? "Enregistrer" : "Ajouter à « À répondre »") + "</button>" +
      (c ? "" : '<button class="btn btn--large" type="button" id="c-encore">Ajouter et en saisir une autre</button>') +
      "</form>",
      function (r) {
        var jours = "0", encore = false;
        r.querySelectorAll("#c-quand button").forEach(function (b) {
          b.onclick = function () { r.querySelectorAll("#c-quand button").forEach(function (x) { x.classList.remove("actif"); }); b.classList.add("actif"); jours = b.dataset.j; };
        });
        var tel = r.querySelector("#c-tel"), doublon = r.querySelector("#c-doublon"), existante = null;
        tel.addEventListener("input", function () {
          var n = chiffres(numeroWa(tel.value));
          existante = !c && n.length >= 9 ? etat.clientes.find(function (x) { return chiffres(numeroWa(x.telephone)) === n; }) : null;
          doublon.hidden = !existante;
          if (existante) doublon.textContent = "Ce numéro est déjà celui de " + nomComplet(existante) + " : sa fiche sera remise dans « À répondre ».";
        });
        if (!c) setTimeout(function () { r.querySelector("#c-prenom").focus(); }, 350);
        var enc = r.querySelector("#c-encore");
        if (enc) enc.onclick = function () { encore = true; r.querySelector("form").requestSubmit(); };
        r.querySelector("form").addEventListener("submit", function (e) {
          e.preventDefault();
          var champs = { prenom: r.querySelector("#c-prenom").value.trim(), nom: r.querySelector("#c-nom").value.trim() || null, telephone: tel.value.trim() || null };
          if (!champs.prenom) return;
          var p;
          if (c) p = majCliente(c.id, champs);
          else {
            var quand = new Date(Date.now() - Number(jours) * 86400e3).toISOString();
            var msg = r.querySelector("#c-msg").value.trim() || null;
            if (existante) p = majCliente(existante.id, { statut: "a_repondre", attend_depuis: quand, message: msg || existante.message });
            else p = sb.from("clientes").insert(Object.assign(champs, { statut: "a_repondre", attend_depuis: quand, message: msg })).select().single()
              .then(function (x) { if (x.error) throw x.error; etat.clientes.push(x.data); etat.clientes.sort(function (a, b) { return a.prenom.localeCompare(b.prenom, "fr"); }); badge(); return x.data; });
          }
          p.then(function (x) {
            afficher();
            if (encore) { formCliente(null, true); toast(x.prenom + " ajoutée."); }
            else if (c) ficheCliente(c.id);
            else { fermer(); toast(x.prenom + " est dans « À répondre »."); }
          }).catch(oups);
        });
      }
    );
  }

  /* Choisir un message type, l'ajuster, puis ouvrir WhatsApp */
  function choisirMessage(clienteId, rdvId, titreVise) {
    var c = cliente(clienteId);
    if (!c || !c.telephone) { toast("Ajoutez d’abord son numéro."); return; }
    var r = rdvId ? etat.rdv.find(function (x) { return x.id === rdvId; }) :
      etat.rdv.filter(function (x) { return x.cliente_id === clienteId && new Date(x.debut) > new Date(); })[0];
    function remplir(t) {
      return t.replace(/\{prenom\}/g, c.prenom)
        .replace(/\{date\}/g, r ? dateLongue(r.debut) : "…")
        .replace(/\{heure\}/g, r ? heure(r.debut).replace(" 00", "") : "…")
        .replace(/\{soin\}/g, r && r.soin ? r.soin : (c.soin_souhaite || "…"))
        .replace(/\{prix\}/g, r && r.prix != null ? r.prix + " €" : (c.soin_souhaite ? PRIX(c.soin_souhaite) + " €" : "80 €"));
    }
    function apercu(m) {
      feuille(
        "<h2>" + esc(m ? m.titre : "Message libre") + '</h2><p class="discret">Pour ' + esc(nomComplet(c)) + " · vous pouvez retoucher le texte.</p>" +
        '<label class="champ"><textarea id="m-texte" style="min-height:200px">' + esc(m ? remplir(m.texte) : "Bonjour " + c.prenom + ", ") + "</textarea></label>" +
        (/…/.test(m ? remplir(m.texte) : "") ? '<p class="aide">Complétez les « … » (pas de rendez-vous trouvé pour elle).</p>' : "") +
        '<button class="btn btn--wa btn--large" id="m-envoyer"><svg viewBox="0 0 24 24"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>Ouvrir dans WhatsApp</button>' +
        '<button class="lien" id="m-retour">← Autres messages</button>',
        function (x) {
          x.querySelector("#m-retour").onclick = liste;
          x.querySelector("#m-envoyer").onclick = function () {
            ouvrir(lienWa(c.telephone, x.querySelector("#m-texte").value));
            fermer();
            var avant = c.statut;
            if (avant === "a_repondre") {
              majCliente(c.id, { statut: "ok" }).then(function () {
                afficher();
                toast(c.prenom + " est marquée « répondu ».", "Annuler", function () { majCliente(c.id, { statut: avant, attend_depuis: c.attend_depuis }).then(afficher).catch(oups); });
              }).catch(oups);
            }
          };
        }
      );
    }
    function liste() {
      feuille(
        '<h2>Répondre à <em>' + esc(c.prenom) + "</em></h2>" +
        '<div class="menu-actions">' + etat.modeles.map(function (m) { return '<button class="modele" data-m="' + m.id + '"><b>' + esc(m.titre) + "</b><span>" + esc(remplir(m.texte)) + "</span></button>"; }).join("") +
        '<button class="modele" data-m=""><b>Message libre</b><span>Écrire moi-même</span></button></div>',
        function (x) {
          x.querySelectorAll("[data-m]").forEach(function (b) {
            b.onclick = function () { apercu(etat.modeles.find(function (m) { return m.id === b.dataset.m; })); };
          });
        }
      );
    }
    var vise = titreVise && etat.modeles.find(function (m) { return m.titre === titreVise; });
    if (vise) apercu(vise); else liste();
  }

  function ficheRdv(id) {
    var r = etat.rdv.find(function (x) { return x.id === id; });
    if (!r) return;
    var c = cliente(r.cliente_id);
    var fin = new Date(new Date(r.debut).getTime() + r.duree_min * 60e3);
    feuille(
      '<div class="feuille__entete"><div><p class="discret" style="text-transform:capitalize">' + esc(dateLongue(r.debut)) + "</p><h2>" + esc(hhmm(r.debut)) + " – " + esc(hhmm(fin)) + "</h2></div>" +
      '<button class="rond" data-action="editer-rdv" data-id="' + id + '" aria-label="Modifier"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div>' +
      (r.statut === "a_confirmer" ? '<div class="encart encart--resa"><p><b>Réservé sur le site</b>, en attente de votre confirmation.</p><div class="rangee"><button class="btn btn--ok" data-action="valider-resa" data-id="' + id + '">Confirmer</button><button class="btn" data-action="refuser-resa" data-id="' + id + '">Refuser</button></div></div>' : "") +
      '<dl class="infos"><dt>Cliente</dt><dd>' + esc(nomRdv(r)) + "</dd><dt>Prestation</dt><dd>" + esc(r.soin || "—") + "</dd><dt>Lieu</dt><dd>" + esc(MODALITES[r.modalite]) + "</dd><dt>Tarif</dt><dd>" + (r.prix != null ? r.prix + " €" : "—") + "</dd>" + (r.notes ? "<dt>Notes</dt><dd>" + esc(r.notes) + "</dd>" : "") + "</dl>" +
      (c && c.telephone ? '<div class="rangee"><button class="btn btn--wa" data-action="rappel" data-id="' + id + '">Envoyer le rappel</button><button class="btn" data-action="confirmer" data-id="' + id + '">Confirmer</button></div>' +
        '<div class="rangee"><button class="btn" data-action="fiche" data-id="' + c.id + '">Fiche de ' + esc(c.prenom) + '</button><a class="btn" href="tel:' + esc(c.telephone.replace(/\s/g, "")) + '">Appeler</a></div>' : "") +
      '<button class="btn btn--danger" data-action="supprimer-rdv" data-id="' + id + '">Supprimer le rendez-vous</button>',
      lier
    );
  }

  function formRdv(id, clienteId) {
    var r = id ? etat.rdv.find(function (x) { return x.id === id; }) : null;
    var cId = r ? r.cliente_id : clienteId || "";
    var base = r ? new Date(r.debut) : (function () { var d = new Date(etat.jour); var n = new Date(); if (memeJour(d, n) || d < n) { d = new Date(n); d.setHours(n.getHours() + 1, 0, 0, 0); } else d.setHours(10, 0, 0, 0); return d; })();
    var opts = etat.clientes.slice().sort(function (a, b) { return nomComplet(a).localeCompare(nomComplet(b), "fr"); })
      .map(function (c) { return '<option value="' + c.id + '"' + (c.id === cId ? " selected" : "") + ">" + esc(nomComplet(c)) + "</option>"; }).join("");
    feuille(
      "<h2>" + (r ? "Modifier le <em>rendez-vous</em>" : "Nouveau <em>rendez-vous</em>") + "</h2>" +
      '<form id="f-rdv" class="menu-actions">' +
      '<label class="champ"><span>Cliente</span><select id="r-cliente"><option value="">— Nouvelle cliente —</option>' + opts + "</select></label>" +
      '<div class="ligne" id="r-nouvelle"><label class="champ"><span>Prénom *</span><input id="r-prenom" autocomplete="off" value="' + esc(r && !r.cliente_id ? r.nom_libre || "" : "") + '"></label><label class="champ"><span>Numéro</span><input id="r-tel" type="tel" inputmode="tel" placeholder="06…"></label></div>' +
      '<div class="ligne"><label class="champ"><span>Date</span><input type="date" id="r-date" required value="' + iso2input(base) + '"></label><label class="champ"><span>Heure</span><input type="time" id="r-heure" required step="300" value="' + hhmm(base) + '"></label></div>' +
      '<label class="champ"><span>Prestation</span><select id="r-soin"><option value="">Je ne sais pas encore</option>' + SOINS.map(function (s) { return "<option" + (r && r.soin === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
      '<div><p class="aide" style="margin-bottom:6px">Où ?</p><div class="choix" id="r-mod">' + Object.keys(MODALITES).map(function (k) { return '<button type="button" data-k="' + k + '" class="' + ((r ? r.modalite : "presentiel") === k ? "actif" : "") + '">' + MODALITES[k] + "</button>"; }).join("") + "</div></div>" +
      '<div class="ligne"><label class="champ"><span>Durée (min)</span><input type="number" id="r-duree" inputmode="numeric" min="5" step="5" value="' + (r ? r.duree_min : 60) + '"></label><label class="champ"><span>Tarif (€)</span><input type="number" id="r-prix" inputmode="numeric" min="0" value="' + (r && r.prix != null ? r.prix : 80) + '"></label></div>' +
      '<label class="champ"><span>Notes</span><textarea id="r-notes" style="min-height:70px">' + esc(r ? r.notes || "" : "") + "</textarea></label>" +
      '<p class="erreur" id="r-conflit" hidden></p>' +
      '<button class="btn btn--plein btn--large" type="submit">' + (r ? "Enregistrer" : "Ajouter au planning") + "</button></form>",
      function (x) {
        var sel = x.querySelector("#r-cliente"), nouv = x.querySelector("#r-nouvelle"), mod = r ? r.modalite : "presentiel";
        var majNouv = function () { nouv.hidden = !!sel.value; };
        sel.onchange = majNouv; majNouv();
        x.querySelectorAll("#r-mod button").forEach(function (b) { b.onclick = function () { x.querySelectorAll("#r-mod button").forEach(function (y) { y.classList.remove("actif"); }); b.classList.add("actif"); mod = b.dataset.k; }; });
        x.querySelector("#r-soin").onchange = function () { x.querySelector("#r-prix").value = PRIX(this.value); };
        var conflit = x.querySelector("#r-conflit");
        function verifier() {
          var d = new Date(x.querySelector("#r-date").value + "T" + x.querySelector("#r-heure").value);
          var f = new Date(d.getTime() + Number(x.querySelector("#r-duree").value || 60) * 60e3);
          var autre = etat.rdv.find(function (o) { if (r && o.id === r.id) return false; var od = new Date(o.debut), of = new Date(od.getTime() + o.duree_min * 60e3); return d < of && f > od; });
          conflit.hidden = !autre;
          if (autre) conflit.textContent = "Attention : chevauche le rendez-vous de " + nomRdv(autre) + " à " + hhmm(autre.debut) + ".";
        }
        ["#r-date", "#r-heure", "#r-duree"].forEach(function (s) { x.querySelector(s).addEventListener("change", verifier); });
        verifier();
        x.querySelector("form").addEventListener("submit", function (e) {
          e.preventDefault();
          var debut = new Date(x.querySelector("#r-date").value + "T" + x.querySelector("#r-heure").value);
          if (isNaN(debut)) return;
          var pc = Promise.resolve(sel.value || null);
          if (!sel.value) {
            var prenom = x.querySelector("#r-prenom").value.trim();
            if (!prenom) { x.querySelector("#r-prenom").focus(); return; }
            pc = sb.from("clientes").insert({ prenom: prenom, telephone: x.querySelector("#r-tel").value.trim() || null, statut: "ok" }).select().single()
              .then(function (y) { if (y.error) throw y.error; etat.clientes.push(y.data); return y.data.id; });
          }
          pc.then(function (cid) {
            var champs = {
              cliente_id: cid, nom_libre: null, debut: debut.toISOString(),
              duree_min: Number(x.querySelector("#r-duree").value) || 60, soin: x.querySelector("#r-soin").value || null,
              modalite: mod, prix: x.querySelector("#r-prix").value === "" ? null : Number(x.querySelector("#r-prix").value),
              notes: x.querySelector("#r-notes").value.trim() || null
            };
            return (r ? sb.from("rendez_vous").update(champs).eq("id", r.id) : sb.from("rendez_vous").insert(champs)).select().single();
          }).then(function (y) {
            if (y.error) throw y.error;
            etat.rdv = etat.rdv.filter(function (o) { return o.id !== y.data.id; }).concat(y.data).sort(function (a, b) { return new Date(a.debut) - new Date(b.debut); });
            etat.jour = debutJour(y.data.debut);
            fermer();
            if (location.hash !== "#planning") location.hash = "#planning"; else afficher();
            var c = cliente(y.data.cliente_id);
            if (!r && c && c.telephone) toast("Rendez-vous ajouté.", "Envoyer la confirmation", function () { choisirMessage(c.id, y.data.id, "Confirmer le rendez-vous"); });
            else toast(r ? "Rendez-vous modifié." : "Rendez-vous ajouté.");
          }).catch(oups);
        });
      }
    );
  }

  function formModele(id) {
    var m = id ? etat.modeles.find(function (x) { return x.id === id; }) : null;
    feuille(
      "<h2>" + (m ? "Modifier le message" : "Nouveau <em>message</em>") + "</h2>" +
      '<form class="menu-actions"><label class="champ"><span>Titre</span><input id="m-titre" required value="' + esc(m ? m.titre : "") + '" placeholder="Ex. : Adresse et accès"></label>' +
      '<label class="champ"><span>Texte</span><textarea id="m-corps" required style="min-height:180px">' + esc(m ? m.texte : "Bonjour {prenom}, \n\nMarie Eve") + "</textarea></label>" +
      '<div class="choix" id="m-mots">' + ["{prenom}", "{date}", "{heure}", "{soin}", "{prix}"].map(function (w) { return '<button type="button">' + w + "</button>"; }).join("") + "</div>" +
      '<button class="btn btn--plein btn--large" type="submit">Enregistrer</button>' +
      (m ? '<button class="btn btn--danger" type="button" id="m-suppr">Supprimer ce message</button>' : "") + "</form>",
      function (x) {
        var ta = x.querySelector("#m-corps");
        x.querySelectorAll("#m-mots button").forEach(function (b) {
          b.onclick = function () { var p = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, p) + b.textContent + ta.value.slice(p); ta.focus(); };
        });
        if (m) x.querySelector("#m-suppr").onclick = function () {
          sb.from("modeles").delete().eq("id", m.id).then(function (y) { if (y.error) throw y.error; etat.modeles = etat.modeles.filter(function (z) { return z.id !== m.id; }); fermer(); afficher(); toast("Message supprimé."); }).catch(oups);
        };
        x.querySelector("form").addEventListener("submit", function (e) {
          e.preventDefault();
          var champs = { titre: x.querySelector("#m-titre").value.trim(), texte: ta.value.trim() };
          if (!champs.titre || !champs.texte) return;
          if (!m) champs.ordre = etat.modeles.length;
          (m ? sb.from("modeles").update(champs).eq("id", m.id) : sb.from("modeles").insert(champs)).select().single().then(function (y) {
            if (y.error) throw y.error;
            etat.modeles = m ? etat.modeles.map(function (z) { return z.id === m.id ? y.data : z; }) : etat.modeles.concat(y.data);
            fermer(); afficher(); toast("Message enregistré.");
          }).catch(oups);
        });
      }
    );
  }

  /* ---------------- Impression du planning ---------------- */
  function choixImpression() {
    var l = lundi(etat.jour);
    var P = [
      ["jour", "Le jour choisi", dateLongue(etat.jour)],
      ["semaine", "La semaine", "du " + fmt(l, { day: "numeric", month: "long" }) + " au " + fmt(ajouterJours(l, 6), { day: "numeric", month: "long" })],
      ["mois", "Le mois", fmt(etat.jour, { month: "long", year: "numeric" })]
    ];
    feuille(
      '<h2>Télécharger le <em>planning</em></h2><p class="discret">Choisissez la période. Pour garder un PDF sur l’iPhone : dans la fenêtre qui s’ouvre, touchez Partager puis « Enregistrer dans Fichiers ». Sur ordinateur : choisissez « Enregistrer au format PDF ».</p>' +
      '<div class="menu-actions">' + P.map(function (p) { return '<button class="modele" data-p="' + p[0] + '"><b>' + p[1] + "</b><span>" + esc(p[2]) + "</span></button>"; }).join("") + "</div>" +
      '<label class="choix-case"><input type="checkbox" id="i-tel" checked> Inclure les numéros de téléphone</label>',
      function (x) {
        x.querySelectorAll("[data-p]").forEach(function (b) {
          b.onclick = function () { imprimer(b.dataset.p, x.querySelector("#i-tel").checked); };
        });
      }
    );
  }

  function imprimer(periode, avecTel) {
    var debut, fin, titre;
    if (periode === "jour") { debut = debutJour(etat.jour); fin = ajouterJours(debut, 1); titre = dateLongue(debut); }
    else if (periode === "semaine") { debut = lundi(etat.jour); fin = ajouterJours(debut, 7); titre = "Semaine du " + fmt(debut, { day: "numeric", month: "long" }) + " au " + fmt(ajouterJours(debut, 6), { day: "numeric", month: "long", year: "numeric" }); }
    else { debut = new Date(etat.jour.getFullYear(), etat.jour.getMonth(), 1); fin = new Date(etat.jour.getFullYear(), etat.jour.getMonth() + 1, 1); titre = fmt(debut, { month: "long", year: "numeric" }); }
    var liste = etat.rdv.filter(function (r) { var d = new Date(r.debut); return d >= debut && d < fin; })
      .sort(function (a, b) { return new Date(a.debut) - new Date(b.debut); });
    var total = liste.reduce(function (t, r) { return t + (r.prix || 0); }, 0);
    var jours = [];
    liste.forEach(function (r) {
      var k = debutJour(r.debut).getTime();
      var j = jours[jours.length - 1];
      if (!j || j.k !== k) jours.push(j = { k: k, rdv: [] });
      j.rdv.push(r);
    });
    var h = '<header><p class="i-sur">Marie Eve Lopez · Planning</p><h1>' + esc(titre) + "</h1>" +
      "<p>" + liste.length + " rendez-vous" + (total ? " · " + total + " € prévus" : "") + " · imprimé le " + esc(fmt(new Date(), { day: "numeric", month: "long", year: "numeric" })) + "</p></header>";
    if (!jours.length) h += '<p class="i-vide">Aucun rendez-vous sur cette période.</p>';
    jours.forEach(function (j) {
      h += '<section><h2>' + esc(dateLongue(j.k)) + "</h2><table class=\"" + (avecTel ? "avec-tel" : "sans-tel") + "\"><thead><tr><th>Heure</th><th>Cliente</th>" + (avecTel ? "<th>Téléphone</th>" : "") + "<th>Soin</th><th>Lieu</th><th>Tarif</th><th>Notes</th></tr></thead><tbody>" +
        j.rdv.map(function (r) {
          var c = cliente(r.cliente_id);
          var f = new Date(new Date(r.debut).getTime() + r.duree_min * 60e3);
          return "<tr><td class=\"i-h\">" + esc(hhmm(r.debut)) + "–" + esc(hhmm(f)) + "</td><td><b>" + esc(nomRdv(r)) + "</b></td>" +
            (avecTel ? "<td>" + esc(c ? telAffiche(c.telephone) : "") + "</td>" : "") +
            "<td>" + esc(r.soin || "") + (r.statut === "a_confirmer" ? " <i>(à confirmer)</i>" : "") + "</td><td>" + esc(MODALITES[r.modalite]) + "</td><td>" + (r.prix != null ? r.prix + " €" : "") + "</td><td>" + esc(r.notes || "") + "</td></tr>";
        }).join("") + "</tbody></table></section>";
    });
    var zone = $("#impression");
    zone.innerHTML = h;
    var ancien = document.title;
    document.title = "Planning " + titre;
    fermer();
    setTimeout(function () { window.print(); document.title = ancien; }, 300);
  }

  function confirmer(texte, bouton, fn) {
    feuille('<h2>' + esc(texte) + '</h2><p class="discret">Cette action ne peut pas être annulée.</p><button class="btn btn--danger btn--large" id="ok">' + esc(bouton) + '</button><button class="btn btn--large" id="non">Garder</button>', function (x) {
      x.querySelector("#non").onclick = fermer;
      x.querySelector("#ok").onclick = fn;
    });
  }

  var ACTIONS = {
    fiche: ficheCliente,
    rdv: ficheRdv,
    "editer-cliente": function (id) { formCliente(id); },
    "editer-rdv": function (id) { formRdv(id); },
    "nouveau-rdv": function (id) { formRdv(null, id); },
    modele: function (id) { formModele(id); },
    repondre: function (id) { choisirMessage(id); },
    rappel: function (id) { var r = etat.rdv.find(function (x) { return x.id === id; }); choisirMessage(r.cliente_id, id, "Rappel la veille"); },
    confirmer: function (id) { var r = etat.rdv.find(function (x) { return x.id === id; }); choisirMessage(r.cliente_id, id, "Confirmer le rendez-vous"); },
    fait: function (id) {
      var c = cliente(id), avant = c.attend_depuis;
      majCliente(id, { statut: "ok" }).then(function () {
        afficher();
        toast(c.prenom + " : c’est fait.", "Annuler", function () { majCliente(id, { statut: "a_repondre", attend_depuis: avant }).then(afficher).catch(oups); });
      }).catch(oups);
    },
    statut: function (v) {
      var p = v.split("|");
      majCliente(p[0], { statut: p[1] }).then(function () { afficher(); ficheCliente(p[0]); }).catch(oups);
    },
    filtre: function (k) { etat.filtre = k; afficher(); },
    semaine: function (n) { etat.jour = ajouterJours(etat.jour, Number(n)); afficher(); },
    jour: function (d) { etat.jour = debutJour(d); afficher(); },
    aujourdhui: function () { etat.jour = debutJour(new Date()); afficher(); },
    "supprimer-cliente": function (id) {
      var c = cliente(id);
      confirmer("Supprimer la fiche de " + c.prenom + " ?", "Supprimer", function () {
        sb.from("clientes").delete().eq("id", id).then(function (y) {
          if (y.error) throw y.error;
          etat.clientes = etat.clientes.filter(function (x) { return x.id !== id; });
          etat.rdv.forEach(function (r) { if (r.cliente_id === id) { r.cliente_id = null; r.nom_libre = nomComplet(c); } });
          sb.from("rendez_vous").update({ nom_libre: nomComplet(c) }).is("cliente_id", null).is("nom_libre", null).then(function () {});
          badge(); fermer(); afficher(); toast("Fiche supprimée.");
        }).catch(oups);
      });
    },
    imprimer: function () { choixImpression(); },
    "jour-off": function (j) {
      var liste = (reglagesResa().dates_off || []).slice(), i = liste.indexOf(j);
      if (i >= 0) liste.splice(i, 1); else liste.push(j);
      liste.sort();
      sauverResa({ dates_off: liste }).then(function () { afficher(); toast(i >= 0 ? "Jour rouvert ✓" : "Jour off enregistré ✓"); }).catch(oups);
    },
    "valider-resa": function (id) {
      sb.from("rendez_vous").update({ statut: "confirme" }).eq("id", id).select().single().then(function (y) {
        if (y.error) throw y.error;
        etat.rdv = etat.rdv.map(function (o) { return o.id === id ? y.data : o; });
        var c = cliente(y.data.cliente_id);
        if (c && c.statut === "a_repondre") majCliente(c.id, { statut: "ok" }).then(afficher).catch(oups);
        fermer(); afficher();
        if (c && c.telephone) choisirMessage(c.id, id, "Confirmer le rendez-vous");
        else toast("Rendez-vous confirmé.");
      }).catch(oups);
    },
    "refuser-resa": function (id) {
      var r = etat.rdv.find(function (x) { return x.id === id; });
      var c = r && cliente(r.cliente_id);
      confirmer("Refuser ce créneau ?", "Refuser et libérer le créneau", function () {
        sb.from("rendez_vous").delete().eq("id", id).then(function (y) {
          if (y.error) throw y.error;
          etat.rdv = etat.rdv.filter(function (x) { return x.id !== id; });
          fermer(); afficher();
          if (c && c.telephone) toast("Créneau libéré.", "Proposer une autre date", function () { choisirMessage(c.id, null, "Proposer un créneau"); });
          else toast("Créneau libéré.");
        }).catch(oups);
      });
    },
    "supprimer-rdv": function (id) {
      confirmer("Supprimer ce rendez-vous ?", "Supprimer", function () {
        sb.from("rendez_vous").delete().eq("id", id).then(function (y) {
          if (y.error) throw y.error;
          etat.rdv = etat.rdv.filter(function (x) { return x.id !== id; });
          fermer(); afficher(); toast("Rendez-vous supprimé.");
        }).catch(oups);
      });
    }
  };

  /* Recherche (champ réaffiché à chaque frappe : on garde le focus) */
  document.addEventListener("input", function (e) {
    if (e.target.id !== "q") return;
    etat.recherche = e.target.value;
    var pos = e.target.selectionStart;
    afficher();
    var q = $("#q"); q.focus(); q.setSelectionRange(pos, pos);
  });

  /* Bouton + */
  $("#btn-plus").addEventListener("click", function () {
    feuille(
      '<div class="menu-actions">' +
      '<button class="action-grande" id="p-cliente"><div class="avatar"><svg viewBox="0 0 24 24"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg></div><div><b>Une cliente m’a écrit</b><span>Pour ne pas oublier de lui répondre</span></div></button>' +
      '<button class="action-grande" id="p-rdv"><div class="avatar"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></div><div><b>Nouveau rendez-vous</b><span>L’ajouter au planning</span></div></button>' +
      '<button class="action-grande" id="p-modele"><div class="avatar"><svg viewBox="0 0 24 24"><path d="M4 4h16v12H8l-4 4z"/></svg></div><div><b>Nouveau message type</b><span>Une réponse que vous envoyez souvent</span></div></button>' +
      "</div>",
      function (x) {
        x.querySelector("#p-cliente").onclick = function () { formCliente(); };
        x.querySelector("#p-rdv").onclick = function () { formRdv(); };
        x.querySelector("#p-modele").onclick = function () { formModele(); };
      }
    );
  });

  /* ---------------- Notifications ---------------- */
  function estInstallee() { return window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; }
  function estIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function b64(s) { var p = "=".repeat((4 - (s.length % 4)) % 4); var r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); var a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }

  var swReg = null;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/espace/sw.js", { scope: "/espace/" }).then(function (r) { swReg = r; }).catch(function () {});

  function etatNotifs() {
    if (!("Notification" in window) || !("PushManager" in window)) return estIOS() && !estInstallee() ? "installer" : "impossible";
    return Notification.permission; // default | granted | denied
  }

  function activerNotifs() {
    return Notification.requestPermission().then(function (p) {
      if (p !== "granted") throw new Error("refus");
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return sb.rpc("cle_push").then(function (k) {
        if (k.error) throw k.error;
        return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.data) }); });
      });
    }).then(function (s) {
      var j = s.toJSON();
      return sb.from("push_abonnements").upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: "endpoint" });
    }).then(function (r) { if (r.error) throw r.error; });
  }

  /* Réglages de la réservation en ligne (jours et heures proposés sur le site) */
  var JOURS_SEM = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"]];
  function listeOff(dates) {
    var auj = iso2input(new Date());
    var futures = (dates || []).filter(function (d) { return d >= auj; });
    return futures.length ? futures.map(function (d) {
      return '<button type="button" class="actif" data-off="' + d + '" aria-label="Retirer">' + esc(fmt(new Date(d + "T12:00:00"), { weekday: "short", day: "numeric", month: "short" })) + " ×</button>";
    }).join("") : '<p class="aide">Aucun jour off à venir.</p>';
  }
  function blocResa() {
    var g = reglagesResa();
    return '<div class="section-titre" style="margin:6px 0 0"><h2>Réservation en ligne</h2></div>' +
      '<div class="encart"><p>Les clientes choisissent un créneau sur le site ; il arrive ici « à confirmer ».</p></div>' +
      '<label class="choix-case"><input type="checkbox" id="g-resa-actif"' + (g.actif ? " checked" : "") + "> Proposer des créneaux sur le site</label>" +
      '<div><p class="aide" style="margin-bottom:6px">Jours réservables directement en ligne (les autres jours sont visibles sur le site, sur demande)</p><div class="choix" id="g-resa-jours">' + JOURS_SEM.map(function (j) { return '<button type="button" data-j="' + j[0] + '" class="' + (g.jours.indexOf(j[0]) >= 0 ? "actif" : "") + '">' + j[1] + "</button>"; }).join("") + "</div></div>" +
      '<div><p class="aide" style="margin-bottom:6px">Jours de repos chaque semaine (le dimanche est toujours fermé)</p><div class="choix" id="g-resa-repos">' + JOURS_SEM.map(function (j) { return '<button type="button" data-j="' + j[0] + '" class="' + ((g.repos || []).indexOf(j[0]) >= 0 ? "actif" : "") + '">' + j[1] + "</button>"; }).join("") + "</div></div>" +
      '<div><p class="aide" style="margin-bottom:6px">Jours off (congés, absences) : personne ne peut réserver ni demander ces jours</p>' +
      '<div class="ligne"><label class="champ"><span>Ajouter un jour off</span><input type="date" id="g-off-date" min="' + iso2input(new Date()) + '"></label><button class="btn" id="g-off-ajout" type="button" style="align-self:end">Ajouter</button></div>' +
      '<div class="choix" id="g-off-liste">' + listeOff(g.dates_off) + "</div></div>" +
      '<label class="champ"><span>Heures de début (séparées par des virgules)</span><input id="g-resa-heures" value="' + esc(g.heures.join(", ")) + '" placeholder="10:00, 14:00"></label>' +
      '<div class="ligne"><label class="champ"><span>Durée (min)</span><input type="number" id="g-resa-duree" min="15" max="240" step="5" value="' + g.duree_min + '"></label>' +
      '<label class="champ"><span>Réserver au moins (h) avant</span><input type="number" id="g-resa-delai" min="0" max="336" value="' + g.delai_h + '"></label></div>' +
      '<button class="btn btn--plein btn--large" id="g-resa-ok" type="button">Enregistrer les créneaux</button>';
  }
  function lierResa(x) {
    x.querySelectorAll("#g-resa-jours button, #g-resa-repos button").forEach(function (b) { b.onclick = function () { b.classList.toggle("actif"); }; });
    function lierOff() {
      x.querySelectorAll("#g-off-liste [data-off]").forEach(function (b) {
        b.onclick = function () {
          sauverResa({ dates_off: (reglagesResa().dates_off || []).filter(function (d) { return d !== b.dataset.off; }) })
            .then(function (g) { x.querySelector("#g-off-liste").innerHTML = listeOff(g.dates_off); lierOff(); toast("Jour rouvert ✓"); }).catch(oups);
        };
      });
    }
    lierOff();
    x.querySelector("#g-off-ajout").onclick = function () {
      var v = x.querySelector("#g-off-date").value;
      if (!v) { toast("Choisissez une date."); return; }
      var liste = (reglagesResa().dates_off || []).slice();
      if (liste.indexOf(v) < 0) liste.push(v);
      liste.sort();
      sauverResa({ dates_off: liste }).then(function (g) { x.querySelector("#g-off-date").value = ""; x.querySelector("#g-off-liste").innerHTML = listeOff(g.dates_off); lierOff(); toast("Jour off enregistré ✓"); }).catch(oups);
    };
    x.querySelector("#g-resa-ok").onclick = function () {
      var heures = x.querySelector("#g-resa-heures").value.split(/[,;\s]+/).map(function (h) {
        var m = h.replace("h", ":").match(/^(\d{1,2})(?::(\d{2}))?$/); if (!m) return null;
        var hh = Number(m[1]), mm = Number(m[2] || 0); if (hh > 23 || mm > 59) return null;
        return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
      }).filter(Boolean).filter(function (h, i, a) { return a.indexOf(h) === i; }).sort();
      var jours = Array.prototype.map.call(x.querySelectorAll("#g-resa-jours button.actif"), function (b) { return Number(b.dataset.j); });
      if (!heures.length || !jours.length) { toast("Choisissez au moins un jour et une heure."); return; }
      var repos = Array.prototype.map.call(x.querySelectorAll("#g-resa-repos button.actif"), function (b) { return Number(b.dataset.j); }).concat([7]);
      if (jours.some(function (j) { return repos.indexOf(j) >= 0; })) { toast("Un jour de repos ne peut pas être réservable."); return; }
      var champs = { actif: x.querySelector("#g-resa-actif").checked, jours: jours, heures: heures.slice(0, 16), repos: repos,
        duree_min: Math.min(240, Math.max(15, Number(x.querySelector("#g-resa-duree").value) || 60)),
        delai_h: Math.min(336, Math.max(0, Number(x.querySelector("#g-resa-delai").value) || 0)), updated_at: new Date().toISOString() };
      sauverResa(champs).then(function () { toast("Créneaux enregistrés ✓"); afficher(); }).catch(oups);
    };
  }

  function reglages() {
    var e = etatNotifs();
    var bloc;
    if (e === "installer") bloc = '<div class="encart"><p><b>Pour recevoir les rappels sur l’iPhone</b>, installez d’abord l’espace sur l’écran d’accueil :</p><ol><li>Dans Safari, touchez le bouton <b>Partager</b> (carré avec une flèche).</li><li>Choisissez <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</li><li>Ouvrez « Mon espace » depuis l’icône, revenez ici et activez les notifications.</li></ol></div>';
    else if (e === "granted") bloc = '<div class="encart"><p>✓ <b>Notifications activées</b> sur cet appareil.</p><p class="aide">Vous recevez : chaque nouvelle demande du site, un résumé à 8 h, une alerte si une cliente attend depuis plus de 2 jours, un rappel la veille à 18 h pour prévenir vos clientes, et une alerte 1 h avant chaque rendez-vous.</p></div><button class="btn btn--large" id="g-reabo">Réactiver sur cet appareil</button>';
    else if (e === "denied") bloc = '<div class="encart"><p>Les notifications sont bloquées. Ouvrez <b>Réglages › Notifications › Mon espace</b> sur l’iPhone pour les autoriser.</p></div>';
    else if (e === "impossible") bloc = '<div class="encart"><p>Ce navigateur ne peut pas recevoir de notifications.</p></div>';
    else bloc = '<div class="encart"><p>Recevez un résumé chaque matin, une alerte quand une cliente attend depuis trop longtemps, et un rappel avant chaque rendez-vous.</p></div><button class="btn btn--plein btn--large" id="g-activer">Activer les notifications</button>';
    feuille(
      "<h2>Réglages</h2>" + bloc +
      blocResa() +
      '<dl class="infos"><dt>Compte</dt><dd>' + esc(etat.user ? etat.user.email : "") + "</dd><dt>Clientes</dt><dd>" + etat.clientes.length + "</dd><dt>Rendez-vous</dt><dd>" + etat.rdv.length + "</dd></dl>" +
      '<a class="btn btn--large" href="/" target="_blank" rel="noopener">Voir le site</a>' +
      '<a class="btn btn--large" href="/formations.html" target="_blank" rel="noopener">Boutique de formations (aperçu privé)</a>' +
      '<button class="btn btn--danger btn--large" id="g-deco">Se déconnecter</button>',
      function (x) {
        var a = x.querySelector("#g-activer") || x.querySelector("#g-reabo");
        if (a) a.onclick = function () { a.disabled = true; activerNotifs().then(function () { toast("Notifications activées ✓"); reglages(); }).catch(function (err) { a.disabled = false; toast(err && err.message === "refus" ? "Notifications refusées." : "Impossible d’activer les notifications."); console.error(err); }); };
        lierResa(x);
        x.querySelector("#g-deco").onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
      }
    );
  }
  $("#btn-reglages").addEventListener("click", reglages);

  /* ---------------- Connexion ---------------- */
  var inscription = false;
  $("#bascule-inscription").addEventListener("click", function () {
    inscription = !inscription;
    $("#btn-connexion").textContent = inscription ? "Créer mon compte" : "Se connecter";
    this.textContent = inscription ? "J’ai déjà un compte" : "Première fois ? Créer mon compte";
    $("#connexion-sous-titre").textContent = inscription ? "Choisissez un mot de passe d’au moins 8 caractères." : "Réservé à Marie Eve.";
    $("#mdp").autocomplete = inscription ? "new-password" : "current-password";
  });
  $("#form-connexion").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("#connexion-erreur"), b = $("#btn-connexion");
    err.hidden = true; b.disabled = true;
    var email = $("#email").value.trim(), mdp = $("#mdp").value;
    var p = inscription ? sb.auth.signUp({ email: email, password: mdp, options: { emailRedirectTo: location.origin + "/espace/" } }) : sb.auth.signInWithPassword({ email: email, password: mdp });
    p.then(function (r) {
      b.disabled = false;
      if (r.error) {
        var m = r.error.message || "";
        err.textContent = /Invalid login/i.test(m) ? "E-mail ou mot de passe incorrect." :
          /not confirmed/i.test(m) ? "Confirmez d’abord votre adresse avec le lien reçu par e-mail." :
          /Database error|Inscriptions/i.test(m) ? "Les inscriptions sont fermées : ce compte existe déjà." : m;
        err.hidden = false; return;
      }
      if (inscription && !r.data.session) { err.textContent = "Compte créé. Ouvrez l’e-mail de confirmation, puis revenez vous connecter."; err.hidden = false; }
    });
  });

  function demarrer(session) {
    etat.user = session ? session.user : null;
    $("#connexion").hidden = !!session;
    $("#appli").hidden = !session;
    if (session) charger().then(route);
  }
  sb.auth.getSession().then(function (r) { demarrer(r.data.session); });
  sb.auth.onAuthStateChange(function (ev, session) {
    if (ev === "SIGNED_IN" && !etat.user) demarrer(session);
    if (ev === "SIGNED_OUT") demarrer(null);
  });

  /* Données fraîches quand elle revient sur l'appli */
  document.addEventListener("visibilitychange", function () { if (!document.hidden && etat.user && $("#feuille").hidden) charger(); });
  setInterval(function () { if (!document.hidden && etat.user && $("#feuille").hidden) charger(); }, 120000);
})();
