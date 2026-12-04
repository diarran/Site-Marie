"""Génère les pages HTML du site (français à la racine, anglais, espagnol et portugais dans en/, es/, pt/).
Usage : python3 outils/generer.py (depuis la racine du dépôt).
Le contenu (soins, textes, communes) se modifie ici, puis on relance le script."""
import pathlib, math, json, re, sys
OUT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from traductions import TR, GARDER

# Langues du site : le français est à la racine, les autres dans /en/, /es/, /pt/.
# Les textes se traduisent dans outils/traductions.py (une ligne par phrase française).
LANGUES = [("fr","fr","fr_FR","Français"),("en","en","en_GB","English"),("es","es","es_ES","Español"),("pt","pt-BR","pt_BR","Português")]
DOMAINE = "https://www.marieevelopez.com"
# Référencement : image d'aperçu des partages (1200 × 630), communes proches citées dans les données structurées.
IMAGE_PARTAGE = DOMAINE + "/assets/partage.jpg"
COMMUNES = ["Brunoy", "Yerres", "Montgeron", "Épinay-sous-Sénart", "Boussy-Saint-Antoine", "Quincy-sous-Sénart",
            "Varennes-Jarcy", "Draveil", "Vigneux-sur-Seine", "Crosne", "Villecresnes", "Combs-la-Ville", "Mandres-les-Roses"]
WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 0 0 4.76 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.16c-.24.68-1.42 1.32-1.95 1.36-.5.05-.98.23-3.3-.69-2.79-1.1-4.55-3.94-4.69-4.12-.13-.18-1.11-1.48-1.11-2.82 0-1.34.7-2 .95-2.27.25-.27.54-.34.72-.34.18 0 .36 0 .52.01.17.01.39-.06.61.47.23.55.77 1.9.84 2.04.07.14.11.3.02.48-.09.18-.14.29-.27.45-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.22.61-.13.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34z"/></svg>'

def wa(label="Prendre rendez-vous sur WhatsApp", soin="", cls="bouton bouton--wa", curseur="WhatsApp", aria=""):
    attr = f' aria-label="{aria}"' if aria else ""
    return (f'<a class="{cls}" href="contact.html" data-wa="{soin}" data-curseur="{curseur}"{attr} data-aimant>{WA_ICON}'
            f'<span class="roule"><span>{label}</span><span>{label}</span></span></a>')

def defile(mots, sens=1):
    suite = ''.join(f'<span>{m}</span><i>✦</i>' for m in mots)
    return f'<div class="defile" aria-hidden="true" data-r="fondu"><div class="defile__piste" data-sens="{sens}">{suite}{suite}{suite}</div></div>'

def icone(d):
    return f'<svg class="dessine" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true">{d}</svg>'

SOLEIL = icone('<circle cx="16" cy="16" r="6"/>' + ''.join(
    f'<line x1="{16+9*math.cos(a*math.pi/4):.1f}" y1="{16+9*math.sin(a*math.pi/4):.1f}" x2="{16+13*math.cos(a*math.pi/4):.1f}" y2="{16+13*math.sin(a*math.pi/4):.1f}"/>' for a in range(8)))
OEIL = icone('<path d="M3 16c4-6 8.5-9 13-9s9 3 13 9c-4 6-8.5 9-13 9S7 22 3 16z"/><circle cx="16" cy="16" r="4.5"/>')
LUNE = icone('<path d="M21 4.5A12 12 0 1 0 27.5 21 10 10 0 0 1 21 4.5z"/>')
ETOILE = icone('<path d="M16 3l2.6 10.4L29 16l-10.4 2.6L16 29l-2.6-10.4L3 16l10.4-2.6z"/>')

# La boutique de formations n’est pas encore publique : la page existe (non référencée),
# mais elle n’est liée que depuis l’espace privé de Marie Eve (/espace/).
NAV = [("index.html","Accueil"),("soins.html","Les soins"),("a-propos.html","À propos"),("contact.html","Contact")]

SOINS = [
  # SOINS : d'après Nj (1er déc. 2026). (nom, durée, lieu, texte, points). Tarifs : 80 €, sauf déprogrammation de magie 100 €.
  ("Soin énergétique", "1 h en présentiel ou en visio · à distance : 20 min d’échange, puis le soin", "À Brunoy, en visio ou à distance",
   "Je perçois votre état émotionnel, les chocs vécus, les blocages et les douleurs, puis je travaille à les apaiser et à rééquilibrer vos énergies. Rien à préparer : nous décidons ensemble, au moment de la séance, de ce qui est juste pour vous.",
   ["Échange sur ce que vous traversez", "Lecture de votre état énergétique et émotionnel", "Libération des blocages et apaisement", "Ce que j’ai perçu et conseils pour la suite"]),
  ("Guidance médiumnique", "1 h en présentiel ou en visio", "À Brunoy ou en visio",
   "Médium depuis l’enfance, je perçois et j’entends ce qui ne se voit pas. Tirage de cartes, messages, contact avec un proche disparu : une guidance pour éclairer une situation ou une décision.",
   ["Votre question ou votre situation", "Tirage et canalisation", "Contact avec un proche disparu", "Messages reçus, transmis avec tact"]),
  ("DTMA", "1 h en présentiel", "À Brunoy uniquement",
   "La désensibilisation des traumatismes par les mouvements alternatifs aide à apaiser la charge émotionnelle d’un événement difficile : choc, accident, perte, peur qui revient.",
   ["Choix de l’événement à travailler", "Mouvements alternatifs guidés", "Apaisement et intégration"]),
  ("Nettoyage énergétique des lieux", "Je travaille à distance", "À distance uniquement",
   "Un local ou un terrain peut garder des mémoires lourdes. Je nettoie les mémoires, les karmas et les magies qui l’encombrent, et je libère les âmes ou autres entités encore présentes, pour retrouver un lieu apaisé.",
   ["Nettoyage des mémoires du lieu", "Libération des karmas et des magies", "Libération des âmes et autres entités"]),
  ("Libération des karmas", "1 h en présentiel · à distance : 20 min d’échange, puis le soin", "À Brunoy ou à distance",
   "Certains schémas se répètent d’une vie ou d’une génération à l’autre. Je travaille à libérer les karmas personnels, familiaux et collectifs, ainsi que les liens karmiques qui vous attachent à une personne ou à un lieu.",
   ["Ce qui se répète dans votre vie", "Lecture des liens karmiques", "Libération et apaisement"]),
  ("Déprogrammation de magie", "1 h en présentiel · à distance : 20 min d’échange, puis le soin", "À Brunoy ou à distance",
   "Vous avez le sentiment que tout se bloque sans raison, qu’on vous veut du mal, ou qu’un travail de magie pèse sur vous, votre famille ou votre maison ? Je recherche et je déprogramme ces travaux pour vous en libérer.",
   ["Écoute de ce que vous vivez et validation de vos symptômes", "Recherche des travaux de magie", "Déprogrammation et protection"]),
  ("Hypnose régressive", "1 h en présentiel", "À Brunoy uniquement",
   "Dans un état de relaxation profonde, je vous accompagne pour revenir à l’origine d’une peur, d’un blocage ou d’un schéma qui se répète, afin de le comprendre et de le libérer.",
   ["Échange sur ce que vous souhaitez travailler", "Relaxation profonde guidée", "Retour à l’origine du blocage", "Intégration et apaisement"]),
  ("Reprogrammation cellulaire", "1 h en présentiel ou à distance", "À Brunoy ou à distance",
   "Certaines mémoires et croyances restent inscrites dans le corps et entretiennent un mal-être. La reprogrammation cellulaire aide à les transformer pour installer des informations plus justes pour vous.",
   ["Ce que vous souhaitez transformer", "Repérage des mémoires et croyances", "Reprogrammation et ancrage"]),
]

FILTRES = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="14" result="f"/><feColorMatrix in="f" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter>
  <filter id="liquide" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence id="liquide-bruit" type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="3"/><feDisplacementMap id="liquide-dep" in="SourceGraphic" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="distorsion" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="turbulence" baseFrequency="0.012 0.04" numOctaves="2" seed="8"/><feDisplacementMap id="distorsion-dep" in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="B"/></filter>
</svg>'''

LOGO = '''<svg class="volets__logo" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><path d="M30 84V38l18 30 18-30v46"/><path d="M90 38H74v46h16M74 61h13M80 28l6-6"/></svg>'''

def adresse(fichier, lang="fr"):
    """Adresse publique d'une page (l'accueil s'écrit / et non /index.html)."""
    return f'{DOMAINE}/{"" if lang=="fr" else lang+"/"}{"" if fichier=="index.html" else fichier}'

def donnees_structurees(id_, fichier, titre, description, lang, url):
    """Données structurées schema.org (JSON-LD) : entreprise locale, site, page, fil d'Ariane, FAQ."""
    code = next(l[1] for l in LANGUES if l[0]==lang)
    accueil = adresse("index.html", lang)
    entreprise = {
      "@type": "HealthAndBeautyBusiness", "@id": DOMAINE + "/#entreprise",
      "name": "Marie Eve Lopez", "alternateName": "Marie Eve Lopez — " + t(lang, "Énergéticienne et médium"),
      "description": t(lang, "Soins énergétiques et guidance médiumnique à Brunoy (Essonne) et à distance. Rendez-vous sur WhatsApp avec Marie Eve Lopez."),
      "url": accueil, "image": IMAGE_PARTAGE, "logo": DOMAINE + "/assets/icones/icone-512.png",
      "telephone": "+33663282830", "email": "contact@marieevelopez.com", "priceRange": "80 € – 100 €", "currenciesAccepted": "EUR",
      "address": {"@type": "PostalAddress", "addressLocality": "Brunoy", "postalCode": "91800", "addressRegion": "Île-de-France", "addressCountry": "FR"},
      "geo": {"@type": "GeoCoordinates", "latitude": 48.6979, "longitude": 2.5044},
      "areaServed": [{"@type": "City", "name": c} for c in COMMUNES] + [{"@type": "AdministrativeArea", "name": "Essonne"}, {"@type": "Country", "name": "France"}],
      "founder": {"@id": DOMAINE + "/#marie-eve"},
      "hasOfferCatalog": {"@type": "OfferCatalog", "name": t(lang, "Les soins"), "itemListElement": [
        {"@type": "Offer", "price": "100" if "magie" in s[0] else "80", "priceCurrency": "EUR",
         "url": adresse("soins.html", lang) + f"#soin-{i+1}",
         "itemOffered": {"@type": "Service", "name": t(lang, s[0]), "description": t(lang, s[3]), "provider": {"@id": DOMAINE + "/#entreprise"}}}
        for i, s in enumerate(SOINS)]},
    }
    personne = {"@type": "Person", "@id": DOMAINE + "/#marie-eve", "name": "Marie Eve Lopez",
                "jobTitle": t(lang, "Énergéticienne et médium"), "worksFor": {"@id": DOMAINE + "/#entreprise"},
                "url": adresse("a-propos.html", lang), "address": {"@type": "PostalAddress", "addressLocality": "Brunoy", "postalCode": "91800", "addressCountry": "FR"}}
    site = {"@type": "WebSite", "@id": DOMAINE + "/#site", "url": DOMAINE + "/", "name": "Marie Eve Lopez",
            "inLanguage": [l[1] for l in LANGUES], "publisher": {"@id": DOMAINE + "/#entreprise"}}
    page_web = {"@type": {"apropos": "AboutPage", "contact": "ContactPage"}.get(id_, "WebPage"), "@id": url + "#page", "url": url,
                "name": titre, "description": description, "inLanguage": code, "isPartOf": {"@id": DOMAINE + "/#site"},
                "about": {"@id": DOMAINE + "/#entreprise"}, "primaryImageOfPage": IMAGE_PARTAGE}
    graphe = [entreprise, personne, site, page_web]
    if id_ != "accueil":
        nom = next((t(lang, n) for h, n in NAV if h == fichier), t(lang, "Mentions légales"))
        page_web["breadcrumb"] = {"@id": url + "#ariane"}
        graphe.append({"@type": "BreadcrumbList", "@id": url + "#ariane", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": t(lang, "Accueil"), "item": accueil},
            {"@type": "ListItem", "position": 2, "name": nom, "item": url}]})
    if id_ == "apropos": page_web["mainEntity"] = {"@id": DOMAINE + "/#marie-eve"}
    if id_ == "soins":
        graphe.append({"@type": "FAQPage", "@id": url + "#faq", "inLanguage": code, "mainEntity": [
            {"@type": "Question", "name": t(lang, q), "acceptedAnswer": {"@type": "Answer", "text": t(lang, r)}} for q, r in FAQ]})
    return json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False).replace("</", "<\\/")

def page(id_, fichier, titre, description, corps, lang="fr"):
    liens = "\n".join(
        f'      <a href="{h}" data-lien{" aria-current=\"page\"" if h==fichier else ""}><span class="roule"><span>{t}</span><span>{t}</span></span></a>' for h,t in NAV)
    liens_mob = "\n".join(f'  <a href="{h}" data-lien{" aria-current=\"page\"" if h==fichier else ""}><span>{t}</span></a>' for h,t in NAV)
    pied_liens = "".join(f'<li><a href="{h}" data-lien>{t}</a></li>' for h,t in NAV)
    code_html = next(l[1] for l in LANGUES if l[0]==lang)
    locale = next(l[2] for l in LANGUES if l[0]==lang)
    def vers(cible):  # lien vers la même page dans une autre langue
        if lang == "fr": return (f"{cible}/" if cible!="fr" else "") + fichier
        return ("../" if cible=="fr" else f"../{cible}/") + fichier
    url = adresse(fichier, lang)
    alternates = "\n".join(f'<link rel="alternate" hreflang="{l[1]}" href="{adresse(fichier, l[0])}">' for l in LANGUES)
    alternates += f'\n<link rel="alternate" hreflang="x-default" href="{adresse(fichier, "fr")}">'
    autres_locales = "\n".join(f'<meta property="og:locale:alternate" content="{l[2]}">' for l in LANGUES if l[0] != lang)
    choix = "".join(f'<li><a href="{vers(l[0])}" hreflang="{l[1]}" lang="{l[1]}" data-langue="{l[0]}"{" aria-current=\"true\"" if l[0]==lang else ""}><b>{l[0].upper()}</b>{l[3]}</a></li>' for l in LANGUES)
    choix_mob = "".join(f'<a href="{vers(l[0])}" hreflang="{l[1]}" lang="{l[1]}" data-langue="{l[0]}"{" aria-current=\"true\"" if l[0]==lang else ""}>{l[0].upper()}</a>' for l in LANGUES)
    redirection = "" if lang != "fr" else 'try{if(!localStorage.getItem("me-langue")){var n=((navigator.languages&&navigator.languages[0])||navigator.language||"").slice(0,2).toLowerCase();if(/^(en|es|pt)$/.test(n)&&!/bot|crawl|spider/i.test(navigator.userAgent)){location.replace(n+"/"+(location.pathname.split("/").pop()||"index.html")+location.hash);}}}catch(e){}\n'
    return f'''<!DOCTYPE html>
<html lang="{code_html}" class="sans-js" data-theme="clair">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titre}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#FBF8F4">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/assets/icones/icone.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icones/icone-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/icones/icone-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Marie Eve">
<meta name="robots" content="{"noindex, nofollow" if id_=="formations" else "index, follow, max-image-preview:large"}">
<link rel="canonical" href="{url}">
<meta property="og:site_name" content="Marie Eve Lopez">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{IMAGE_PARTAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{titre}">
<meta property="og:locale" content="{locale}">
{autres_locales}
<meta name="twitter:card" content="summary_large_image">
{alternates}
<script type="application/ld+json">{donnees_structurees(id_, fichier, titre, description, lang, url)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<script>
window.RACINE="{"" if lang=="fr" else "../"}";
{redirection}(function(d){{d.classList.remove("sans-js");
var calme=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
if(!calme)d.classList.add("js-anim");
try{{var t=localStorage.getItem("me-theme");if(t)d.setAttribute("data-theme",t);
if(sessionStorage.getItem("me-vu")==="1")d.classList.add("deja-vu");}}catch(e){{}}}})(document.documentElement);
</script>
</head>
<body>
{FILTRES}

<div class="chargeur" aria-hidden="true">
  <div class="chargeur__lotus"></div>
  <div class="chargeur__nom">Marie Eve</div>
  <div class="chargeur__metier">Énergéticienne · Brunoy</div>
  <div class="chargeur__compteur">0</div>
  <div class="chargeur__barre"><i></i></div>
</div>
<div class="volets" aria-hidden="true">
  <svg class="volets__voile" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><defs><linearGradient id="voile-clair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B9A0E6"/><stop offset=".6" stop-color="#D9C6F2"/><stop offset="1" stop-color="#EBCB8E"/></linearGradient><linearGradient id="voile-profond" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2A1C47"/><stop offset=".55" stop-color="#47306F"/><stop offset="1" stop-color="#6B4CA6"/></linearGradient></defs><path class="volets__couche" fill="url(#voile-clair)" d="M0 100 L100 100 L100 100 Q50 100 0 100 Z"/><path class="volets__couche" fill="url(#voile-profond)" d="M0 100 L100 100 L100 100 Q50 100 0 100 Z"/></svg>
  <div class="volets__aura"></div>
  <div class="volets__centre">{LOGO}<div class="volets__titre"></div><div class="volets__filet"><i></i></div></div>
</div>
<div class="grain" aria-hidden="true"></div>
<div class="vignette" aria-hidden="true"></div>
<div class="projecteur" aria-hidden="true"></div>
<canvas class="trainee" aria-hidden="true"></canvas>
<div class="curseur" aria-hidden="true"><span class="curseur__anneau"><em class="curseur__texte"></em></span><span class="curseur__point"></span></div>
<div class="progression" aria-hidden="true"></div>
<nav class="reperes" aria-label="Position dans la page"></nav>

<header class="entete">
  <div class="conteneur">
    <a class="marque" href="index.html" data-lien data-curseur="Accueil">
      <strong>Marie Eve Lopez</strong>
      <span>Énergéticienne · Brunoy</span>
    </a>
    <nav class="menu" id="menu" aria-label="Navigation principale">
{liens}
      <span class="menu__indic" aria-hidden="true"></span>
    </nav>
    <div class="outils">
      <div class="langues" data-curseur="Langue">
        <button class="outil outil--langue" type="button" aria-expanded="false" aria-haspopup="true" aria-label="Choisir la langue">{lang.upper()}</button>
        <ul class="langues__liste">{choix}</ul>
      </div>
      <button class="outil outil--theme" type="button" aria-label="Changer de mode clair ou sombre" data-curseur="Mode"><svg class="soleil" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="lune" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></button>
      <button class="outil outil--son" type="button" aria-pressed="false" aria-label="Activer les sons" data-curseur="Son"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 10v4h4l5 4V6L8 10H4z"/><path class="onde-son" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg></button>
      {wa("Rendez-vous", cls="bouton bouton--wa bouton--entete", aria="Prendre rendez-vous sur WhatsApp")}
      <button class="burger" id="burger" type="button" aria-expanded="false" aria-controls="menu-mobile" aria-label="Ouvrir le menu"><i></i><i></i><i></i></button>
    </div>
  </div>
</header>

<div class="menu-mobile" id="menu-mobile">
{liens_mob}
  {wa("Prendre rendez-vous")}
  <p>À Brunoy et à distance, partout dans le monde</p>
  <nav class="menu-mobile__langues" aria-label="Choisir la langue">{choix_mob}</nav>
  <button class="lien-appli" type="button" data-installer hidden>Installer l’application</button>
  <button class="musique-menu" type="button" aria-pressed="false" aria-label="Lancer la musique d’ambiance"><span class="musique__barres" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="musique-menu__texte">Musique d’ambiance</span><span class="musique-menu__interrupteur" aria-hidden="true"><i></i></span></button>
</div>

<main id="contenu" data-page="{id_}">
{corps}
</main>

<footer class="pied">
  <div class="pied__geant" aria-hidden="true">Marie <em>Eve</em></div>
  <div class="conteneur">
    <div>
      <h3>Marie Eve Lopez</h3>
      <p class="pied__metier">Énergéticienne et médium</p>
      <p>Depuis 2010. Séances à Brunoy (Essonne), en visio et à distance, partout dans le monde.</p>
      <button class="haut" type="button" data-curseur="Haut">Revenir en haut ↑</button>
      <br><button class="lien-appli" type="button" data-installer hidden>Installer l’application</button>
    </div>
    <div>
      <h3>Le site</h3>
      <ul>{pied_liens}</ul>
    </div>
    <div>
      <h3>Rendez-vous</h3>
      <ul>
        <li>De préférence sur WhatsApp</li>
        <li>À Brunoy ou à distance</li>
        <li><a href="contact.html#reserver" data-lien>Réserver en ligne</a></li>
        <li>Par e-mail : <a href="mailto:contact@marieevelopez.com" data-lien>contact@marieevelopez.com</a></li>
        <li><a href="contact.html" data-lien>Écrire un message</a></li>
      </ul>
    </div>
    <div class="pied__bas">
      <span>© <span id="annee">2026</span> Marie Eve Lopez · <a href="mentions-legales.html" data-lien>Mentions légales</a></span>
      <span>Les soins énergétiques ne remplacent pas un avis ou un traitement médical.</span>
    </div>
  </div>
</footer>

<button class="musique" type="button" aria-pressed="false" aria-label="Lancer la musique d’ambiance" data-curseur="Musique"><span class="musique__barres" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="musique__texte"><span>Musique</span><span>Pause</span></span></button>

<a class="flottant" href="contact.html" data-wa="" data-curseur="WhatsApp" aria-label="Écrire à Marie Eve sur WhatsApp">{WA_ICON}</a>

<div class="toast" role="status" aria-live="polite"><strong></strong><span></span><button class="toast__fermer" type="button" aria-label="Fermer">×</button><i class="toast__temps"></i></div>

<div class="modale" role="dialog" aria-modal="true" aria-labelledby="modale-titre">
  <div class="modale__fond" data-fermer></div>
  <div class="modale__boite"><button class="modale__fermer" type="button" data-fermer aria-label="Fermer">×</button><div class="modale__contenu"></div></div>
</div>

<script src="assets/vendor/gsap.min.js"></script>
<script src="assets/vendor/ScrollTrigger.min.js"></script>
<script src="assets/vendor/split-type.min.js"></script>
<script src="assets/vendor/lenis.min.js"></script>
<script src="assets/langues.js"></script>
<script src="assets/soins-data.js"></script>
<script src="assets/formations-data.js"></script>
<script src="assets/main.js"></script>
<script src="assets/musique.js"></script>
<script src="assets/reservation.js"></script>
<script src="assets/boutique.js"></script>
<script src="assets/installer.js"></script>
<script src="assets/lotus.js"></script>
<script src="assets/scene3d.js"></script>
<script src="assets/experience.js"></script>
</body>
</html>
'''

def recit_illu(n):
    if n == 1:  # téléphone + bulle
        return '<svg viewBox="0 0 160 120"><rect x="20" y="10" width="54" height="100" rx="10"/><line x1="40" y1="20" x2="54" y2="20"/><path d="M86 30h56a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-36l-14 12v-12h-6a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8z"/><line x1="98" y1="44" x2="134" y2="44"/><line x1="98" y1="56" x2="122" y2="56"/></svg>'
    if n == 2:  # maison
        return '<svg viewBox="0 0 160 120"><path d="M30 60L80 18l50 42"/><path d="M42 52v56h76V52"/><rect x="70" y="76" width="20" height="32"/><rect x="50" y="64" width="14" height="14"/><rect x="96" y="64" width="14" height="14"/><path d="M110 30v-12h10v20"/></svg>'
    if n == 4:  # soleil levant
        return '<svg viewBox="0 0 160 120"><path d="M20 90h120"/><path d="M45 90a35 35 0 0 1 70 0"/>' + ''.join(
            f'<line x1="{80+44*math.cos(math.radians(a)):.1f}" y1="{90-44*math.sin(math.radians(a)):.1f}" x2="{80+58*math.cos(math.radians(a)):.1f}" y2="{90-58*math.sin(math.radians(a)):.1f}"/>' for a in range(20,170,25)) + '<path d="M40 104h80M60 114h40"/></svg>'
    return '<div class="recit__lotus" data-lotus></div>'

RECIT = [
  ("Vous réservez", "Réservez en ligne un créneau le lundi ou le jeudi, ou écrivez-moi sur WhatsApp pour un autre jour. Dites-moi ce que vous traversez."),
  ("Ici ou à distance", "Vous venez me voir à Brunoy, ou la séance se fait à distance, sur photo ou par la voix. Vous n’avez rien à préparer."),
  ("Le soin", "Je vous guide. Je perçois votre état émotionnel, les chocs, les blocages et les douleurs, et je travaille à les apaiser, à votre rythme."),
  ("Et après", "Je vous partage ce que j’ai perçu et quelques conseils simples pour les jours qui suivent."),
]

def scene_portrait(texte=True, cercle=True):
    c = '''<svg class="cercle-texte" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="cercle-chemin" d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"/></defs><text><textPath href="#cercle-chemin">Énergéticienne · Médium · Brunoy · Partout dans le monde · </textPath></text></svg>''' if cercle else ''
    return f'''<div class="scene" data-profondeur="-18">
      <div class="aura" aria-hidden="true"></div>
      <div class="gouttes" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      {c}
      <!-- >>> PHOTO : remplacer .portrait__image par <img class="portrait__image" src="assets/marie-eve.jpg" alt="Marie Eve Lopez"> -->
      <div class="portrait" role="img" aria-label="Emplacement de la photo de Marie Eve" data-curseur="Respirer" data-relief>
        <div class="portrait__image"></div>
        <div><span>M E</span>Photo de Marie Eve<br>à ajouter</div>
        <i class="portrait__reflet"></i>
      </div>
    </div>'''

# ---------------------------------------------------------------- ACCUEIL
cartes_soins = "".join(f'''
      <article class="carte" data-r="{'gauche' if i%2==0 else 'droite'}" data-relief data-curseur="Détails">
        <i class="carte__reflet"></i><span class="num">0{i+1}</span><h3>{s[0]}</h3><p>{s[3].split(". ")[0].rstrip(".")}.</p>
        <button class="ouvrir" type="button" data-modale="{i}">En savoir plus →</button>
      </article>''' for i,s in enumerate(SOINS))

panneaux = "".join(f'''
        <article class="recit__panneau">
          <span class="recit__num">0{i+1}</span>
          <div class="recit__illu">{recit_illu(i+1)}</div>
          <h3>{t}</h3><p>{p}</p>
        </article>''' for i,(t,p) in enumerate(RECIT))

accueil = f'''
<section class="ouverture ouverture--accueil" data-repere="Accueil">
  <canvas class="scene3d" aria-hidden="true"></canvas>
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  <div class="conteneur">
    <div class="ouverture__texte">
      <span class="surtitre" data-r="masque">Énergéticienne et médium, Brunoy</span>
      <h1 class="titre-xxl" data-xxl>
        <span class="ligne">Retrouver</span>
        <span class="ligne"><span class="mot-change" data-mots="l’équilibre|la sérénité|votre élan|la clarté"><span class="italique">l’équilibre</span></span></span>
        <span class="ligne"><em class="degrade-anime">en vous</em>.</span>
      </h1>
      <p class="chapeau" data-r="monte">Je suis Marie Eve Lopez, médium depuis l’enfance et énergéticienne depuis 2010. Je vous reçois à Brunoy ou je vous accompagne à distance, où que vous soyez, pour apaiser les émotions, lever les blocages et retrouver de l’élan.</p>
      <div class="actions" data-r="monte">
        {wa()}
        <a class="lien-fleche" href="soins.html" data-lien data-curseur="Voir">Découvrir les soins</a>
      </div>
      <p class="lieu" data-r="fondu">À Brunoy et à distance, partout dans le monde</p>
    </div>
    {scene_portrait()}
  </div>
  <a class="descendre" href="#manifeste" aria-label="Faire défiler"><span></span></a>
</section>

{defile(["Apaiser","Libérer","Rayonner","Se recentrer","Respirer","Renaître"])}

<section class="manifeste" id="manifeste" data-repere="Manifeste">
  <div class="conteneur">
    <span class="surtitre" data-r="masque">Mon approche</span>
        <p class="texte-revele" data-revele>Depuis l’enfance, je perçois ce que d’autres ne voient pas. Aujourd’hui, je mets ce don au service de celles et ceux qui ont besoin d’apaisement, en présence ou à distance, en douceur et sans jugement.</p>
  </div>
</section>

<section class="intentions fond-anime" aria-label="Ce que les soins vous apportent" data-repere="Bienfaits">
  <div class="conteneur">
    <ul>
      <li data-r="descend" data-relief><div class="neumo">{SOLEIL}</div><strong>Apaiser</strong><p>Relâcher le stress et les tensions accumulées.</p></li>
      <li data-r="descend" data-relief><div class="neumo">{OEIL}</div><strong>Comprendre</strong><p>Mettre des mots sur ce qui bloque.</p></li>
      <li data-r="descend" data-relief><div class="neumo">{LUNE}</div><strong>Libérer</strong><p>Laisser partir les mémoires qui pèsent.</p></li>
      <li data-r="descend" data-relief><div class="neumo">{ETOILE}</div><strong>Rayonner</strong><p>Retrouver de l’élan et de la clarté.</p></li>
    </ul>
  </div>
</section>

<section class="section" data-repere="Pour qui">
  <div class="liquide-fond" aria-hidden="true"><i></i><i></i></div>
  <div class="conteneur">
    <div class="entete-section">
      <span class="surtitre" data-r="masque">Pour qui ?</span>
      <h2 data-titre>Quand le corps et l’esprit <em>demandent une pause</em></h2>
      <p class="chapeau" data-r="monte">J’accompagne les femmes, les hommes et les enfants qui traversent une période difficile ou qui sentent que quelque chose les freine, sans toujours pouvoir dire quoi.</p>
    </div>
    <div class="grille grille-3">
      <div class="carte" data-r="zoom" data-relief data-curseur="Ressentir"><i class="carte__reflet"></i><span class="num">i.</span><h3>Stress et émotions</h3><p>Un épuisement qui dure, un sommeil agité, un choc ou un deuil qui pèse encore.</p></div>
      <div class="carte" data-r="zoom" data-relief data-curseur="Ressentir"><i class="carte__reflet"></i><span class="num">ii.</span><h3>Blocages qui se répètent</h3><p>Les mêmes situations reviennent dans votre vie personnelle, affective ou professionnelle.</p></div>
      <div class="carte" data-r="zoom" data-relief data-curseur="Ressentir"><i class="carte__reflet"></i><span class="num">iii.</span><h3>Le corps qui souffre</h3><p>Parcours de PMA, douleurs comme l’endométriose, suites d’opération : un soutien en complément de votre suivi médical.</p></div>
    </div>
  </div>
</section>

<section class="recit" data-repere="Le déroulement" data-recit>
  <div class="recit__epingle">
    <div class="rayons" aria-hidden="true"></div>
    <div class="recit__entete">
      <div><span class="surtitre">Le déroulement</span><h2>Un rendez-vous <em>simple</em>, en quatre temps</h2></div>
      <div class="recit__barre" aria-hidden="true"><i></i></div>
    </div>
    <div class="recit__piste">{panneaux}
    </div>
  </div>
</section>

<section class="section" data-repere="En bref">
  <div class="conteneur">
    <div class="entete-section">
      <span class="surtitre" data-r="masque">En bref</span>
      <h2 data-titre>L’essentiel <em>en quelques chiffres</em></h2>
    </div>
    <!-- >>> CHIFFRES : d'après l'entretien avec Marie Eve -->
    <div class="chiffres">
      <div class="chiffre" data-r="monte"><span class="compteur" data-compte="2010" data-depart="1990">1990</span><p>l’année où je me suis installée à mon compte</p><div class="jauge" style="--v:100%"><i></i></div></div>
      <div class="chiffre" data-r="monte"><span class="compteur" data-compte="10" data-suffixe=" ans">0</span><p>à former des praticiens en énergie</p><div class="jauge" style="--v:80%"><i></i></div></div>
      <div class="chiffre" data-r="monte"><span class="compteur" data-compte="96" data-suffixe=" h">0</span><p>de formation aux bases de l’énergie et à la canalisation</p><div class="jauge" style="--v:60%"><i></i></div></div>
      <div class="chiffre" data-r="monte"><span class="compteur" data-compte="0" data-depart="30" data-suffixe=" km">30</span><p>à faire pour vous : la séance peut se faire à distance</p><div class="jauge" style="--v:4%"><i></i></div></div>
    </div>
  </div>
</section>

<div class="titre-glisse" aria-hidden="true" data-glisse="-1">Énergie · <em>Équilibre</em> · Lumière · <em>Sérénité</em> ·</div>

<section class="section section--sable" data-repere="Les soins">
  <div class="conteneur">
    <div class="entete-section">
      <span class="surtitre" data-r="masque">Les soins</span>
      <h2 data-titre>Mes <em>accompagnements</em></h2>
    </div>
    <div class="grille grille-2">{cartes_soins}
    </div>
    <div class="actions" data-r="zoom"><a class="bouton bouton--clair" href="soins.html" data-lien data-aimant data-curseur="Voir"><span class="roule"><span>Voir le détail des soins</span><span>Voir le détail des soins</span></span></a></div>
  </div>
</section>

<div class="titre-glisse titre-glisse--2" aria-hidden="true" data-glisse="1">Brunoy · Amérique latine · Europe de l’Est · États-Unis · Afrique ·</div>

<section class="transfo" data-transfo data-repere="Rendez-vous">
  <div class="transfo__epingle">
    <div class="conteneur transfo__zone">
      <div class="grille grille-2" style="align-items:center">
        <div>
          <span class="surtitre">Où se passent les séances</span>
          <h2>Ici ou <em>à distance</em></h2>
          <!-- LIEU : confirmé par Nj, elle reçoit uniquement chez elle à Brunoy et ne se déplace plus -->
          <p>Je vous reçois à Brunoy. À distance, une photo ou votre voix me suffisent pour percevoir et travailler : j’accompagne ainsi des personnes en France et dans le monde entier.</p>
          <p>Brunoy se trouve en Essonne, tout près de Yerres, Montgeron, Épinay-sous-Sénart, Boussy-Saint-Antoine et Draveil, et à une demi-heure de Paris en RER D.</p>
        </div>
        <ul class="communes">
          <li>Brunoy</li><li>France entière</li><li>Europe de l’Est</li><li>Amérique latine</li><li>États-Unis</li><li>Afrique</li><li>Sur photo</li><li>Par la voix</li>
        </ul>
      </div>
    </div>
    <div class="transfo__cercle" aria-hidden="true"></div>
    <div class="transfo__appel">
      <canvas class="etincelles" aria-hidden="true"></canvas>
      <div class="conteneur etroit">
        <span class="surtitre" style="color:#FFF3DA">Prendre rendez-vous</span>
        <h2>Et si vous preniez <em>un moment pour vous&nbsp;?</em></h2>
        <p class="chapeau">Je reçois tous les jours, sur rendez-vous. Réservez en ligne le lundi ou le jeudi, ou écrivez-moi sur WhatsApp pour un autre jour.</p>
        <div class="actions">{wa()}<a class="bouton bouton--clair bouton--resa" href="contact.html#reserver" data-lien data-aimant data-curseur="Réserver"><span class="roule"><span>Choisir un créneau</span><span>Choisir un créneau</span></span></a></div>
      </div>
    </div>
  </div>
</section>
'''

# ---------------------------------------------------------------- SOINS
def bloc_soin(i, s):
    nom, duree, lieu, texte, points = s
    lis = "".join(f"<li>{p}</li>" for p in points)
    return f'''
    <article class="soin soin--pile" id="soin-{i+1}">
      <div class="soin__visuel" data-curseur="Respirer"><div class="portrait__image"></div><b>0{i+1}</b></div>
      <div>
        <h2 style="font-size:clamp(1.7rem,3vw,2.4rem)">{nom}</h2>
        <p>{texte}</p>
        <ul>{lis}</ul>
      </div>
      <aside class="soin__infos">
        <dl>
          <dt>Durée</dt><dd>{duree}</dd>
          <dt>Lieu</dt><dd>{lieu}</dd>
          <dt>Tarif</dt><dd>{'100 €' if 'magie' in nom else '80 €'}</dd>
        </dl>
        {wa("Réserver ce soin", soin=nom, curseur="Réserver")}
      </aside>
    </article>'''

FAQ = [
  ("Dois-je préparer quelque chose ?", "Non. Nous décidons ensemble, au moment de la séance, de ce qui est juste pour vous. Venez simplement comme vous êtes."),
  ("Comment se passe une séance à distance ?", "Nous échangeons une vingtaine de minutes, au téléphone ou sur WhatsApp, avec une photo ou simplement votre voix. Ensuite je vous libère et je travaille de mon côté. J’accompagne ainsi des personnes en France, en Europe de l’Est, en Amérique latine, aux États-Unis ou en Afrique."),
  ("Combien coûte une séance ?", "Toutes les séances sont à 80 €, en présence comme à distance, sauf la déprogrammation de magie à 100 €. En présence, une séance dure environ une heure."),
  ("Où ont lieu les séances ?", "Je vous reçois chez moi, à Brunoy. Je ne me déplace pas à domicile. Si vous ne pouvez pas venir, la séance peut se faire à distance."),
  ("Recevez-vous les enfants ?", "Oui. Pour les enfants de moins de 7 ans, les séances se font uniquement à distance. À partir de 7 ans, en présence à Brunoy ou à distance."),
  ("Comment prendre rendez-vous ?", "Je reçois tous les jours, sur rendez-vous. Le lundi et le jeudi, vous pouvez réserver directement un créneau libre sur la page Contact. Pour un autre jour, indiquez vos disponibilités sur la même page ou écrivez-moi sur WhatsApp : chaque bouton « Prendre rendez-vous » ouvre la conversation avec un message déjà prêt, et je vous propose un rendez-vous."),
  ("Les soins remplacent-ils un suivi médical ?", "Non. Mon accompagnement est complémentaire, y compris pendant un parcours de PMA ou après une opération. Ne modifiez jamais un traitement sans l’avis de votre médecin."),
]
faq = "".join(f'<details data-r="monte"><summary data-curseur="Ouvrir">{q}<span class="plus" aria-hidden="true"></span></summary><div class="faq__corps"><p>{r}</p></div></details>' for q,r in FAQ)

soins = f'''
<section class="ouverture ouverture--page" data-repere="Les soins">
  <canvas class="scene3d" aria-hidden="true" data-cristal-droite></canvas>
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  <div class="conteneur">
    <span class="surtitre" data-r="masque">Les soins</span>
    <h1 class="titre-xxl" data-xxl><span class="ligne">Des soins</span><span class="ligne"><em class="degrade-anime">sur mesure</em>,</span><span class="ligne">ici ou à distance</span></h1>
    <p class="chapeau" data-r="monte">Chaque séance s’adapte à ce que vous vivez au moment où nous nous voyons, à Brunoy ou à distance. Les durées sont indicatives et nous choisissons ensemble le soin le plus juste.</p>
  </div>
</section>

{defile(["Soin énergétique","Voyance","DTMA","Hypnose régressive","Reprogrammation cellulaire","Nettoyage des lieux","Karmas","Magie","À distance"])}

<section class="section" style="padding-top:60px" data-repere="Le détail">
  <div class="conteneur pile">{"".join(bloc_soin(i,s) for i,s in enumerate(SOINS))}
  </div>
  <div class="conteneur">
    <p class="avertissement" data-r="gauche">Les soins énergétiques sont un accompagnement complémentaire. Ils ne remplacent en aucun cas un diagnostic, un avis ou un traitement médical. Ne modifiez jamais un traitement en cours sans l’avis de votre médecin.</p>
  </div>
</section>

<section class="section section--sable" data-repere="Questions">
  <div class="liquide-fond" aria-hidden="true"><i></i><i></i></div>
  <div class="conteneur">
    <div class="entete-section"><span class="surtitre" data-r="masque">Questions fréquentes</span><h2 data-titre>Vous vous <em>demandez</em>…</h2></div>
    <div class="faq">{faq}</div>
  </div>
</section>

<section class="section section--nuit bandeau" data-repere="Rendez-vous">
  <div class="rayons" aria-hidden="true"></div>
  <canvas class="etincelles" aria-hidden="true"></canvas>
  <div class="conteneur etroit">
    <h2 data-titre>Vous hésitez entre <em>deux soins&nbsp;?</em></h2>
    <p class="chapeau" data-r="monte">Décrivez-moi simplement ce que vous ressentez, je vous orienterai vers le soin le plus adapté.</p>
    <div class="actions" data-r="zoom">{wa("Me demander conseil sur WhatsApp")}</div>
  </div>
</section>
'''

# ---------------------------------------------------------------- À PROPOS
fleur = '<svg class="fleur dessine" viewBox="0 0 200 200" aria-hidden="true" data-fleur>' + '<circle cx="100" cy="100" r="30"/>' + ''.join(
    f'<circle cx="{100+30*math.cos(math.radians(a)):.2f}" cy="{100+30*math.sin(math.radians(a)):.2f}" r="30"/>' for a in range(0,360,60)) + ''.join(
    f'<circle cx="{100+52*math.cos(math.radians(a)):.2f}" cy="{100+52*math.sin(math.radians(a)):.2f}" r="30"/>' for a in range(30,390,60)) + '<circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="96"/></svg>'

apropos = f'''
<section class="ouverture ouverture--page" data-repere="À propos">
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  {fleur}
  <div class="conteneur">
    <span class="surtitre" data-r="masque">À propos</span>
    <h1 class="titre-xxl" data-xxl><span class="ligne">Marie Eve</span><span class="ligne"><em class="degrade-anime">Lopez</em></span></h1>
    <p class="chapeau" data-r="monte">Médium depuis l’enfance, énergéticienne depuis 2010 et formatrice de praticiens, j’accompagne adultes et enfants à Brunoy et à distance.</p>
  </div>
</section>

<section class="section" data-repere="Mon histoire">
  <div class="conteneur">
    <div class="grille grille-2" style="align-items:center">
      <div class="devoile-cadre" data-devoile>{scene_portrait(cercle=False)}</div>
      <div>
        <span class="surtitre" data-r="masque">Mon chemin</span>
        <!-- >>> PARCOURS : d'après l'entretien. L'origine familiale (gens du voyage) n'est pas citée sans son accord. -->
        <p class="texte-revele" data-revele style="font-size:clamp(1.5rem,2.6vw,2.2rem)">Aussi loin que je me souvienne, j’ai vu et entendu ce que d’autres ne percevaient pas.</p>
        <p data-r="monte">Je viens d’une famille où les dons se transmettent : ma mère tire les cartes, ma grand-mère voyait l’avenir, et mon grand-oncle était rebouteux, j’ai appris à ses côtés. C’est ma mère qui m’a offert mon premier jeu de cartes, à 11 ans.</p>
        <p data-r="monte">J’ai pourtant d’abord suivi un chemin classique : un BTS, la banque à partir de 1997, puis assistante maternelle. En 2010, j’ai choisi d’écouter ce qui m’appelait depuis toujours et je me suis installée à mon compte.</p>
        <p data-r="monte">Je ne promets pas de miracle. Je m’engage à être pleinement présente, à vous écouter sans jugement et à vous accompagner à votre rythme.</p>
      </div>
    </div>
  </div>
</section>

<section class="section section--sable fond-anime" data-repere="Formations">
  <div class="conteneur">
    <div class="grille grille-2">
      <div>
        <span class="surtitre" data-r="masque">Ici et ailleurs</span>
        <h2 data-titre>Le soin <em>sans frontières</em></h2>
        <p data-r="monte">Je reçois à Brunoy, et j’accompagne aussi à distance des personnes en Amérique latine, en Europe de l’Est, aux États-Unis ou en Afrique. Une photo ou la voix suffisent pour percevoir l’état émotionnel, les chocs et les blocages. La plupart de mes clients viennent par le bouche-à-oreille.</p>
      </div>
      <!-- >>> FORMATIONS : d'après l'entretien ; organismes et années à compléter si elle le souhaite -->
      <div class="carte" data-r="droite" data-relief><i class="carte__reflet"></i>
        <span class="num">Formations</span>
        <h3>Se former, toujours</h3>
        <ul class="formations">
          <li>Bases de l’énergie <span>48 h</span></li>
          <li>Canalisation <span>48 h</span></li>
          <li>DTMA, désensibilisation des traumatismes</li>
          <li>Hypnose régressive</li>
          <li>Reprogrammation cellulaire</li>
        </ul>
        <p class="note">Depuis une dizaine d’années, je forme à mon tour des praticiens en énergie au sein de l’école New Paradigm MDT.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" data-repere="Engagements">
  <div class="liquide-fond" aria-hidden="true"><i></i><i></i></div>
  <div class="conteneur">
    <div class="entete-section"><span class="surtitre" data-r="masque">Mes engagements</span><h2 data-titre>Un cadre <em>clair et respectueux</em></h2></div>
    <div class="grille grille-2">
      <div class="carte" data-r="gauche" data-relief><i class="carte__reflet"></i><h3>Complémentaire de la médecine</h3><p>Mon accompagnement ne remplace jamais un avis, un diagnostic ou un traitement médical.</p></div>
      <div class="carte" data-r="droite" data-relief><i class="carte__reflet"></i><h3>Respect de votre libre arbitre</h3><p>Rien n’est fait sans votre accord, et vous restez libre d’arrêter à tout moment.</p></div>
      <div class="carte" data-r="gauche" data-relief><i class="carte__reflet"></i><h3>Confidentialité</h3><p>Ce qui se dit pendant la séance reste entre nous.</p></div>
      <div class="carte" data-r="droite" data-relief><i class="carte__reflet"></i><h3>Honnêteté</h3><p>Si votre situation relève d’un autre professionnel, je vous le dirai et je vous orienterai.</p></div>
    </div>
  </div>
</section>

<section class="section section--nuit bandeau" data-repere="Rendez-vous">
  <div class="rayons" aria-hidden="true"></div>
  <canvas class="etincelles" aria-hidden="true"></canvas>
  <div class="conteneur etroit">
    <h2 data-titre>Faisons <em>connaissance</em></h2>
    <p class="chapeau" data-r="monte">Une question avant de réserver ? Écrivez-moi, je vous réponds avec plaisir.</p>
    <div class="actions" data-r="zoom">{wa("Écrire sur WhatsApp")}</div>
  </div>
</section>
'''

# ---------------------------------------------------------------- CONTACT
options = "".join(f'<option value="{s[0]}">{s[0]}</option>' for s in SOINS)
OK = '<svg class="ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
contact = f'''
<section class="ouverture ouverture--page" data-repere="Contact">
  <canvas class="scene3d" aria-hidden="true" data-cristal-droite></canvas>
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  <div class="conteneur">
    <span class="surtitre" data-r="masque">Contact et rendez-vous</span>
    <h1 class="titre-xxl" data-xxl><span class="ligne">Prendre</span><span class="ligne"><em class="degrade-anime">rendez-vous</em></span></h1>
    <p class="chapeau" data-r="monte">Je reçois tous les jours, sur rendez-vous. Le lundi et le jeudi, réservez directement ci-dessous ; pour un autre jour, proposez vos disponibilités ou écrivez-moi sur WhatsApp : je vous réponds au plus vite.</p>
    <div class="actions" data-r="monte"><a class="bouton bouton--wa bouton--resa" href="#reserver" data-aimant data-curseur="Réserver"><span class="roule"><span>Choisir un créneau</span><span>Choisir un créneau</span></span></a>{wa("Écrire sur WhatsApp", cls="bouton bouton--clair")}</div>
  </div>
</section>

<section class="section reservation" id="reserver" style="padding-top:30px" data-repere="Réserver">
  <div class="conteneur">
    <div class="resa" data-resa>
      <div class="resa__tete">
        <div>
          <span class="surtitre" data-r="masque">Réservation en ligne</span>
          <h2 data-titre>Choisir <em>mon créneau</em></h2>
          <p class="chapeau" data-r="monte">Le lundi et le jeudi se réservent directement en ligne : choisissez un créneau libre, je vous confirme le rendez-vous au plus vite. Un autre jour vous arrange ? Je reçois aussi les autres jours : passez par l’onglet « Un autre jour ». Aucun paiement en ligne.</p>
        </div>
        <div class="resa__onglets" role="tablist" aria-label="Façon de réserver" data-r="monte">
          <button type="button" role="tab" aria-selected="true" data-resa-onglet="creneau" data-curseur="Choisir">Choisir un créneau</button>
          <button type="button" role="tab" aria-selected="false" data-resa-onglet="dispos" data-curseur="Proposer">Un autre jour</button>
          <i class="resa__indic" aria-hidden="true"></i>
        </div>
      </div>

      <form class="formulaire resa__panneau" data-resa-panneau="creneau" novalidate>
        <div class="resa__etape"><span class="resa__num">1</span><h3>Le soin</h3></div>
        <div class="champs-2">
          <div class="champ"><label for="r-soin">Soin souhaité</label>
            <select id="r-soin" name="soin"><option value="">Je ne sais pas encore</option>{options}</select><i class="champ__ligne"></i></div>
          <div class="champ"><span class="champ__titre">Où ?</span>
            <div class="pastilles" data-resa-modalite role="radiogroup" aria-label="Lieu de la séance">
              <button type="button" role="radio" aria-checked="true" data-k="presentiel">À Brunoy</button>
              <button type="button" role="radio" aria-checked="false" data-k="visio">En visio</button>
              <button type="button" role="radio" aria-checked="false" data-k="distance">À distance</button>
            </div>
            <p class="resa__aide" data-resa-aide-modalite></p>
          </div>
        </div>

        <div class="resa__etape"><span class="resa__num">2</span><h3>Le créneau</h3></div>
        <div class="agenda" data-agenda>
          <div class="agenda__nav">
            <button type="button" class="agenda__fleche" data-agenda-prec aria-label="Semaine précédente">←</button>
            <p class="agenda__titre" data-agenda-titre aria-live="polite">Chargement des créneaux…</p>
            <button type="button" class="agenda__fleche" data-agenda-suiv aria-label="Semaine suivante">→</button>
          </div>
          <div class="agenda__jours" data-agenda-jours><div class="agenda__chargement"><i></i><i></i><i></i></div></div>
          <p class="agenda__legende"><span><i class="libre"></i>Libre</span><span><i class="pris"></i>Déjà pris</span></p>
        </div>
        <p class="resa__choisi" data-resa-choisi hidden></p>

        <div class="resa__etape"><span class="resa__num">3</span><h3>Vos coordonnées</h3></div>
        <div class="champs-2">
          <div class="champ champ--flottant"><input id="r-prenom" name="prenom" autocomplete="given-name" required placeholder=" "><label for="r-prenom">Prénom *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez votre prénom.</div></div>
          <div class="champ champ--flottant"><input id="r-nom" name="nom" autocomplete="family-name" required placeholder=" "><label for="r-nom">Nom *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez votre nom.</div></div>
        </div>
        <div class="champ champ--flottant"><input id="r-tel" name="telephone" type="tel" inputmode="tel" autocomplete="tel" required placeholder=" "><label for="r-tel">Téléphone (WhatsApp de préférence) *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez un numéro valide.</div></div>
        <div class="champ champ--flottant"><textarea id="r-message" name="message" placeholder=" "></textarea><label for="r-message">Quelques mots sur ce que vous traversez (facultatif)</label><i class="champ__ligne"></i></div>
        <p class="resa__erreur" data-resa-erreur hidden></p>
        <button class="bouton bouton--wa bouton--resa-envoi" type="submit" data-aimant data-curseur="Réserver"><span class="roule"><span>Réserver ce créneau</span><span>Réserver ce créneau</span></span></button>
        <p class="note" style="margin-top:14px">Votre demande arrive directement dans l’agenda de Marie Eve, qui vous confirme le rendez-vous par message. Vos informations servent uniquement à organiser la séance (voir les mentions légales).</p>
      </form>

      <form class="formulaire resa__panneau" data-resa-panneau="dispos" hidden novalidate>
        <p class="resa__intro">Je reçois tous les jours de la semaine. Si le lundi et le jeudi ne vous conviennent pas, ou si tout est pris, indiquez vos disponibilités : je vous propose un rendez-vous au plus vite.</p>
        <div class="champs-2">
          <div class="champ champ--flottant"><input id="d-prenom" name="prenom" autocomplete="given-name" required placeholder=" "><label for="d-prenom">Prénom *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez votre prénom.</div></div>
          <div class="champ champ--flottant"><input id="d-nom" name="nom" autocomplete="family-name" required placeholder=" "><label for="d-nom">Nom *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez votre nom.</div></div>
        </div>
        <div class="champs-2">
          <div class="champ champ--flottant"><input id="d-tel" name="telephone" type="tel" inputmode="tel" autocomplete="tel" required placeholder=" "><label for="d-tel">Téléphone (WhatsApp de préférence) *</label><i class="champ__ligne"></i>{OK}<div class="msg">Indiquez un numéro valide.</div></div>
          <div class="champ"><label for="d-soin">Soin souhaité</label>
            <select id="d-soin" name="soin"><option value="">Je ne sais pas encore</option>{options}</select><i class="champ__ligne"></i></div>
        </div>
        <div class="champ"><span class="champ__titre">Les jours qui m’arrangent</span>
          <div class="pastilles pastilles--multi" data-dispos-jours>
            <button type="button" aria-pressed="false" data-fr="lundi">Lundi</button><button type="button" aria-pressed="false" data-fr="mardi">Mardi</button><button type="button" aria-pressed="false" data-fr="mercredi">Mercredi</button><button type="button" aria-pressed="false" data-fr="jeudi">Jeudi</button><button type="button" aria-pressed="false" data-fr="vendredi">Vendredi</button><button type="button" aria-pressed="false" data-fr="samedi">Samedi</button><button type="button" aria-pressed="false" data-fr="dimanche">Dimanche</button>
          </div></div>
        <div class="champ"><span class="champ__titre">Plutôt…</span>
          <div class="pastilles pastilles--multi" data-dispos-moments>
            <button type="button" aria-pressed="false" data-fr="le matin">Le matin</button><button type="button" aria-pressed="false" data-fr="l’après-midi">L’après-midi</button><button type="button" aria-pressed="false" data-fr="en fin de journée">En fin de journée</button>
          </div></div>
        <div class="champ champ--flottant"><textarea id="d-precisions" name="precisions" placeholder=" "></textarea><label for="d-precisions">Précisions (ex. à partir du 15, plutôt en visio…)</label><i class="champ__ligne"></i></div>
        <p class="resa__erreur" data-resa-erreur hidden></p>
        <button class="bouton bouton--wa bouton--resa-envoi" type="submit" data-aimant data-curseur="Envoyer"><span class="roule"><span>Envoyer mes disponibilités</span><span>Envoyer mes disponibilités</span></span></button>
      </form>

      <div class="resa__merci" data-resa-merci hidden tabindex="-1">
        <svg class="resa__coche" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36"/><path d="M24 41l11 11 22-24"/></svg>
        <h3 data-merci-titre>Merci&nbsp;!</h3>
        <p data-merci-texte></p>
        <div class="actions"><a class="bouton bouton--wa" href="#" data-merci-wa target="_blank" rel="noopener" data-curseur="WhatsApp">{WA_ICON}<span class="roule"><span>Prévenir aussi sur WhatsApp</span><span>Prévenir aussi sur WhatsApp</span></span></a>
        <button class="lien-fleche" type="button" data-merci-encore>Faire une autre demande</button></div>
      </div>
    </div>
  </div>
</section>

<section class="section section--sable" data-repere="Infos pratiques">
  <div class="conteneur">
    <div class="grille grille-2" style="align-items:start">
      <div>
        <div class="recit__lotus" data-lotus style="width:140px;margin:-20px 0 10px" aria-hidden="true"></div>
        <h2 style="font-size:2rem" data-titre>Informations <em>pratiques</em></h2>
        <p data-r="monte">Vous préférez écrire&nbsp;? WhatsApp reste le moyen le plus simple pour me joindre.</p>
        <div class="actions" data-r="monte">{wa("Écrire sur WhatsApp")}</div>
      </div>
      <ul class="coordonnees">
        <li data-r="droite"><strong>Rendez-vous</strong>En ligne sur cette page, ou sur WhatsApp</li>
        <li data-r="droite"><strong>E-mail</strong><a href="mailto:contact@marieevelopez.com" data-lien>contact@marieevelopez.com</a></li>
        <li data-r="droite"><strong>Jours de consultation</strong>Tous les jours, sur rendez-vous. Réservation directe en ligne le lundi et le jeudi.</li>
        <li data-r="droite"><strong>Lieu des séances</strong>Chez moi, à Brunoy (Essonne). Je ne me déplace pas à domicile.</li>
        <li data-r="droite"><strong>À distance</strong>Partout dans le monde, sur photo ou par la voix. Le nettoyage des lieux se fait uniquement à distance. La DTMA et l’hypnose régressive se font uniquement en présentiel.</li>
        <li data-r="droite"><strong>Enfants</strong>Moins de 7 ans : à distance uniquement</li>
        <li data-r="droite"><strong>Réponse</strong>Je vous réponds personnellement, au plus vite</li>
      </ul>
    </div>
    <p class="avertissement" data-r="gauche" style="margin-top:40px">Les soins énergétiques ne remplacent pas un suivi médical. En cas d’urgence, appelez le 15.</p>
  </div>
</section>
'''

# ---------------------------------------------------------------- FORMATIONS (boutique, maquette)
# >>> MAQUETTE demandée par Nj le 4 déc. 2026 : titres, contenus et prix sont des exemples à remplacer.
#     Aucun paiement n'est branché : le panier explique que la boutique ouvre bientôt.
FORMATIONS = [
  ("Les bases de l’énergie", "Comprendre et ressentir son corps énergétique", "Débuter", 8, "3 h 10", 120, "aube",
   ["Qu’est-ce que l’énergie ?", "Les chakras et les corps subtils", "Apprendre à ressentir", "Ancrage et centrage", "Premier auto-soin guidé", "Questions fréquentes"]),
  ("Se protéger au quotidien", "Nettoyer son énergie et garder sa bulle", "Tous niveaux", 5, "1 h 25", 49, "lavande",
   ["Reconnaître une fatigue énergétique", "Le nettoyage du matin", "La bulle de protection", "Après une journée difficile", "Rituel du soir"]),
  ("Harmoniser sa maison", "Purifier les lieux où l’on vit", "Tous niveaux", 4, "1 h 05", 39, "or",
   ["Sentir l’énergie d’une pièce", "Les gestes simples de purification", "Les objets et les plantes", "Garder un lieu apaisé"]),
  ("Méditations guidées", "Six voyages pour retrouver le calme", "Tous niveaux", 6, "1 h 20", 29, "nuit",
   ["Respiration de lumière", "Le jardin intérieur", "Lâcher les tensions", "Rencontre avec son guide", "Sommeil paisible", "Gratitude"]),
  ("Initiation à la canalisation", "Ouvrir son intuition en confiance", "Approfondir", 10, "4 h 30", 150, "aurore",
   ["Le cadre et la protection", "Développer son ressenti", "Recevoir des messages", "Écriture intuitive", "Exercices pratiques", "Partager un message avec tact"]),
  ("Libérer ses émotions", "Apaiser ce qui pèse, à son rythme", "Tous niveaux", 6, "2 h", 69, "sauge",
   ["Accueillir ce que l’on ressent", "Le corps garde la mémoire", "Exercices de libération", "Se pardonner", "Retrouver l’élan"]),
]
def carte_formation(i, f):
    titre, sous, niveau, nb, duree, prix, teinte, lecons = f
    return f'''
      <article class="forma" data-r="{'gauche' if i%2==0 else 'droite'}" data-relief data-forma="{i}">
        <button class="forma__visuel forma__visuel--{teinte}" type="button" data-forma-ouvrir="{i}" data-curseur="Aperçu" aria-label="Voir le programme : {titre}">
          <span class="forma__lecture" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>
          <span class="forma__duree">{nb} vidéos · {duree}</span>
          <span class="forma__niveau">{niveau}</span>
        </button>
        <div class="forma__corps">
          <h3>{titre}</h3>
          <p>{sous}</p>
          <div class="forma__pied">
            <span class="forma__prix">{prix} €</span>
            <button class="bouton bouton--clair forma__ajout" type="button" data-forma-ajout="{i}" data-curseur="Ajouter"><span class="roule"><span>Ajouter au panier</span><span>Ajouter au panier</span></span></button>
          </div>
        </div>
      </article>'''

formations = f'''
<section class="ouverture ouverture--page" data-repere="Formations">
  <canvas class="scene3d" aria-hidden="true" data-cristal-droite></canvas>
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  <div class="conteneur">
    <span class="surtitre" data-r="masque">Boutique · Formations vidéo</span>
    <h1 class="titre-xxl" data-xxl><span class="ligne">Apprendre</span><span class="ligne"><em class="degrade-anime">chez vous</em>,</span><span class="ligne">à votre rythme</span></h1>
    <p class="chapeau" data-r="monte">Des formations en vidéo pour prendre soin de votre énergie au quotidien, transmises avec la même douceur qu’en séance. À regarder quand vous voulez, autant de fois que vous le souhaitez.</p>
    <p class="bientot" data-r="monte"><i aria-hidden="true"></i>La boutique ouvre bientôt</p>
  </div>
</section>

{defile(["Formations vidéo","À votre rythme","Accès illimité","Énergie","Protection","Méditation"])}

<section class="section" data-repere="Catalogue">
  <div class="conteneur">
    <div class="entete-section">
      <span class="surtitre" data-r="masque">Le catalogue</span>
      <h2 data-titre>Les <em>formations</em></h2>
    </div>
    <div class="grille grille-3 formations-grille">{"".join(carte_formation(i,f) for i,f in enumerate(FORMATIONS))}
    </div>
  </div>
</section>

<section class="section section--sable fond-anime" data-repere="Comment ça marche">
  <div class="conteneur">
    <div class="entete-section"><span class="surtitre" data-r="masque">Comment ça marche</span><h2 data-titre>Simple, <em>en trois temps</em></h2></div>
    <div class="grille grille-3">
      <div class="carte" data-r="zoom" data-relief><i class="carte__reflet"></i><span class="num">i.</span><h3>Je choisis</h3><p>Une formation, ou plusieurs : elles se suivent dans l’ordre qui vous parle.</p></div>
      <div class="carte" data-r="zoom" data-relief><i class="carte__reflet"></i><span class="num">ii.</span><h3>Je reçois mon accès</h3><p>Un lien personnel par e-mail, valable sur téléphone, tablette et ordinateur.</p></div>
      <div class="carte" data-r="zoom" data-relief><i class="carte__reflet"></i><span class="num">iii.</span><h3>J’avance à mon rythme</h3><p>Les vidéos restent disponibles : revenez-y aussi souvent que nécessaire.</p></div>
    </div>
  </div>
</section>

<section class="section section--nuit bandeau" data-repere="Être prévenu">
  <div class="rayons" aria-hidden="true"></div>
  <canvas class="etincelles" aria-hidden="true"></canvas>
  <div class="conteneur etroit">
    <h2 data-titre>Être prévenu <em>de l’ouverture</em></h2>
    <p class="chapeau" data-r="monte">Écrivez-moi sur WhatsApp : je vous envoie un message dès que les formations sont disponibles.</p>
    <div class="actions" data-r="zoom"><a class="bouton bouton--wa" href="contact.html" data-wa-texte="prevenirFormations" data-curseur="WhatsApp" data-aimant>{WA_ICON}<span class="roule"><span>Me prévenir sur WhatsApp</span><span>Me prévenir sur WhatsApp</span></span></a></div>
  </div>
</section>

<aside class="panier" aria-label="Panier" aria-hidden="true">
  <div class="panier__fond" data-panier-fermer></div>
  <div class="panier__boite" role="dialog" aria-modal="true" aria-labelledby="panier-titre">
    <div class="panier__tete"><h2 id="panier-titre">Mon <em>panier</em></h2><button class="modale__fermer" type="button" data-panier-fermer aria-label="Fermer">×</button></div>
    <ul class="panier__liste" data-panier-liste></ul>
    <div class="panier__total"><span>Total</span><b data-panier-total>0 €</b></div>
    <button class="bouton bouton--wa panier__payer" type="button" disabled><span class="roule"><span>Paiement bientôt disponible</span><span>Paiement bientôt disponible</span></span></button>
    <p class="note">Maquette : la boutique n’est pas encore ouverte, aucun paiement n’est possible pour l’instant.</p>
  </div>
</aside>
<button class="panier__bouton" type="button" data-panier-ouvrir aria-label="Ouvrir le panier" data-curseur="Panier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><b data-panier-nb>0</b></button>
'''

# ---------------------------------------------------------------- MENTIONS LÉGALES
# >>> SIRET retrouvé dans l'annuaire public (EI « Marie Eve Lopez », Brunoy) : à faire confirmer par Marie Eve.
mentions = f'''
<section class="ouverture ouverture--page" data-repere="Mentions légales">
  <div class="halo halo--1" aria-hidden="true"></div><div class="halo halo--2" aria-hidden="true"></div>
  <div class="conteneur">
    <span class="surtitre" data-r="masque">Informations légales</span>
    <h1 class="titre-xxl" data-xxl><span class="ligne">Mentions</span><span class="ligne"><em class="degrade-anime">légales</em></span></h1>
  </div>
</section>
<section class="section" style="padding-top:30px" data-repere="Détail">
  <div class="conteneur etroit mentions">
    <h2>Éditrice du site</h2>
    <p>Marie Eve Lopez, entrepreneuse individuelle.<br>
    SIRET : 525 164 141 00018<br>
    Siège : Brunoy (91800), Essonne. <!-- >>> ADRESSE : la loi demande l'adresse de l'éditrice ; à compléter avec son accord (adresse complète ou domiciliation) -->
    <br>Contact : par WhatsApp, via les boutons du site, ou par e-mail à <a href="mailto:contact@marieevelopez.com" data-lien>contact@marieevelopez.com</a>.<br>
    Directrice de la publication : Marie Eve Lopez.</p>
    <h2>Hébergement</h2>
    <p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. vercel.com</p>
    <h2>Données personnelles</h2>
    <p>Lorsque vous réservez un créneau, indiquez vos disponibilités ou laissez vos coordonnées avant d’ouvrir WhatsApp, votre prénom, votre nom, votre numéro de téléphone, le soin souhaité, le créneau choisi ou vos disponibilités et votre message sont transmis à Marie Eve Lopez, qui les conserve dans un espace privé et protégé pour suivre votre demande et organiser vos rendez-vous. Ces informations ne sont ni vendues ni partagées. Elles sont hébergées dans l’Union européenne par Supabase (serveurs à Paris) et conservées le temps de votre suivi, puis au plus trois ans après le dernier contact.</p>
    <p>Vous pouvez à tout moment demander à consulter, corriger ou supprimer vos informations en écrivant à Marie Eve Lopez sur WhatsApp ou à <a href="mailto:contact@marieevelopez.com" data-lien>contact@marieevelopez.com</a>. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>
    <p>Les boutons WhatsApp ouvrent ensuite WhatsApp avec votre message prêt à envoyer ; les échanges sur WhatsApp sont soumis aux conditions de ce service. Aucun cookie de suivi ni outil de mesure d’audience n’est utilisé.</p>
    <h2>Avertissement</h2>
    <p>Les soins énergétiques et la guidance proposés sont un accompagnement complémentaire. Ils ne remplacent en aucun cas un diagnostic, un avis ou un traitement médical. Ne modifiez jamais un traitement en cours sans l’avis de votre médecin.</p>
    <h2>Musique</h2>
    <p>Musique d’ambiance : « Harpe de cristal 02 », Anne-Laure Glannaz. Elle démarre doucement dès votre premier geste sur la page ; vous pouvez la couper à tout moment avec le bouton « Musique » ou dans le menu.</p>
    <h2>Propriété intellectuelle</h2>
    <p>Les textes, visuels et éléments graphiques de ce site sont la propriété de Marie Eve Lopez, sauf mention contraire. Toute reproduction sans autorisation est interdite.</p>
  </div>
</section>
'''

pages = [
  ("accueil","index.html","Énergéticienne et médium à Brunoy (Essonne) — Marie Eve Lopez","Marie Eve Lopez, énergéticienne et médium à Brunoy (91) : soin énergétique, voyance, DTMA, hypnose. À Brunoy ou à distance, 80 €. Rendez-vous sur WhatsApp.",accueil),
  ("soins","soins.html","Soins énergétiques, voyance et hypnose à Brunoy — Marie Eve Lopez","Soin énergétique, guidance, DTMA, hypnose régressive, nettoyage des lieux, karmas, déprogrammation de magie : à Brunoy (Essonne) ou à distance, dès 80 €.",soins),
  ("apropos","a-propos.html","À propos — Marie Eve Lopez, médium et énergéticienne en Essonne","Médium depuis l’enfance, énergéticienne depuis 2010 et formatrice New Paradigm MDT : le parcours de Marie Eve Lopez, qui reçoit à Brunoy (Essonne).",apropos),
  ("formations","formations.html","Formations vidéo — Marie Eve Lopez, énergéticienne","Formations en vidéo pour prendre soin de votre énergie au quotidien, par Marie Eve Lopez, énergéticienne et médium à Brunoy. Ouverture prochaine.",formations),
  ("mentions","mentions-legales.html","Mentions légales — Marie Eve Lopez","Mentions légales du site de Marie Eve Lopez, énergéticienne et médium à Brunoy.",mentions),
  ("contact","contact.html","Prendre rendez-vous à Brunoy — Marie Eve Lopez, énergéticienne et médium","Réservez une séance à Brunoy (Essonne) ou à distance, tous les jours sur rendez-vous : créneaux en ligne le lundi et le jeudi, ou sur WhatsApp au 06 63 28 28 30.",contact),
]
COMMENTAIRE = re.compile(r"<!--.*?-->", re.S)
TEXTE = re.compile(r">([^<]+)<")
ATTRIBUT = re.compile(r'\b(aria-label|data-curseur|data-repere|data-mots|data-wa|data-suffixe|content|alt|title)="([^"]*)"')
manquants = []

def t(lang, fr):
    """Traduit une phrase française (telle qu'elle est écrite dans ce fichier)."""
    cle = fr.strip()
    if lang == "fr" or not re.search(r"[A-Za-zÀ-ÿ]", cle) or cle in GARDER or cle.startswith("https://") or cle in ("index, follow, max-image-preview:large", "summary_large_image", "1200", "630"): return fr
    if cle not in TR:
        if cle not in manquants: manquants.append(cle)
        return fr
    return fr.replace(cle, TR[cle][["en","es","pt"].index(lang)])

def traduire(html, lang):
    if lang == "fr": return html
    html = COMMENTAIRE.sub("", html)
    morceaux = re.split(r"(<script(?: type=\"application/ld\+json\")?>.*?</script>)", html, flags=re.S)
    for i in range(0, len(morceaux), 2):
        m = TEXTE.sub(lambda x: ">" + t(lang, x.group(1)) + "<", morceaux[i])
        m = ATTRIBUT.sub(lambda x: f'{x.group(1)}="{t(lang, x.group(2))}"', m)
        morceaux[i] = re.sub(r'(href|src)="assets/', r'\1="../assets/', m)
    return "".join(morceaux)

for lang, *_ in LANGUES:
    dossier = OUT if lang == "fr" else OUT / lang
    dossier.mkdir(exist_ok=True)
    for id_,f,ti,d,c in pages:
        html = traduire(page(id_,f,ti,d,c,lang), lang)
        if lang == "fr": html = re.sub(r" ([?!:;»])(?=[^<>]*<)", " \\1", html)
        (dossier/f).write_text(html, encoding="utf-8")

# Données des soins pour la fenêtre de détail, dans chaque langue
donnees = {l[0]: [{"nom":t(l[0],s[0]),"duree":t(l[0],s[1]),"lieu":t(l[0],s[2]),"texte":t(l[0],s[3]),"points":[t(l[0],p) for p in s[4]],"tarif":("100 €" if "magie" in s[0] else "80 €")} for s in SOINS] for l in LANGUES}
(OUT/"assets"/"soins-data.js").write_text("window.SOINS_LANGUES = " + json.dumps(donnees, ensure_ascii=False) + ";\nwindow.SOINS = window.SOINS_LANGUES[(document.documentElement.lang || \"fr\").slice(0, 2)] || window.SOINS_LANGUES.fr;\n", encoding="utf-8")
# Formations (boutique, maquette), dans chaque langue
forma = {l[0]: [{"titre":t(l[0],f[0]),"sous":t(l[0],f[1]),"niveau":t(l[0],f[2]),"nb":f[3],"duree":f[4],"prix":f[5],"teinte":f[6],"lecons":[t(l[0],x) for x in f[7]]} for f in FORMATIONS] for l in LANGUES}
(OUT/"assets"/"formations-data.js").write_text("window.FORMATIONS_LANGUES = " + json.dumps(forma, ensure_ascii=False) + ";\nwindow.FORMATIONS = window.FORMATIONS_LANGUES[(document.documentElement.lang || \"fr\").slice(0, 2)] || window.FORMATIONS_LANGUES.fr;\n", encoding="utf-8")
# Plan du site pour les moteurs de recherche (chaque page dans ses 4 langues) et robots.txt
import datetime
jour = datetime.date.today().isoformat()
PRIORITE = {"index.html": "1.0", "soins.html": "0.9", "contact.html": "0.8", "a-propos.html": "0.7", "formations.html": "0.5", "mentions-legales.html": "0.2"}
entrees = []
for lang, *_ in LANGUES:
    for _, f, *_ in pages:
        if f == "formations.html": continue  # boutique pas encore publique
        alt = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l[1]}" href="{adresse(f, l[0])}"/>' for l in LANGUES)
        alt += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{adresse(f, "fr")}"/>'
        entrees.append(f"  <url>\n    <loc>{adresse(f, lang)}</loc>\n    <lastmod>{jour}</lastmod>\n    <priority>{PRIORITE[f]}</priority>{alt}\n  </url>")
(OUT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(entrees) + "\n</urlset>\n", encoding="utf-8")
(OUT/"robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /espace/\n\nSitemap: {DOMAINE}/sitemap.xml\n", encoding="utf-8")
if manquants:
    print(f"{len(manquants)} phrase(s) sans traduction dans outils/traductions.py :")
    for m in manquants: print("  " + repr(m))
    sys.exit(1)
print("ok")
