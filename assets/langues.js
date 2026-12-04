/* ==========================================================================
   Marie Eve Lopez — textes affichés par les scripts, dans les 4 langues.
   (Les textes des pages se traduisent dans outils/traductions.py.)
   ========================================================================== */
window.LANGUE = (document.documentElement.lang || "fr").slice(0, 2);
window.TEXTES = {
  fr: {
    "index.html": "Accueil", "soins.html": "Les soins", "a-propos.html": "À propos", "contact.html": "Contact", "mentions-legales.html": "Mentions légales",
    reserverSoin: "Réserver ce soin sur WhatsApp", lieuDefaut: "À Brunoy ou à distance", tarifWhatsApp: "Tarif communiqué sur WhatsApp.",
    activerSons: "Activer les sons", couperSons: "Couper les sons", amethyste: "Améthyste",
    bienvenue: "Bienvenue", bienvenueTexte: "Les rendez-vous se prennent sur WhatsApp. Marie Eve vous répond au plus vite.",
    bonjour: "Bonjour Marie Eve, je vous contacte depuis votre site.",
    rdvSoin: "Je souhaiterais prendre rendez-vous pour le soin « {soin} ». Quelles sont vos disponibilités ?",
    rdv: "Je souhaiterais prendre rendez-vous pour un soin énergétique. Quelles sont vos disponibilités ?",
    prenom: "Prénom", telephone: "Téléphone", soin: "Soin souhaité", villePays: "Ville ou pays", dispos: "Disponibilités",
    messagePret: "Message prêt", messagePretTexte: "WhatsApp s’ouvre avec votre message. Il ne reste qu’à l’envoyer."
  },
  en: {
    "index.html": "Home", "soins.html": "Treatments", "a-propos.html": "About", "contact.html": "Contact", "mentions-legales.html": "Legal notice",
    reserverSoin: "Book this treatment on WhatsApp", lieuDefaut: "In Brunoy or remotely", tarifWhatsApp: "Price confirmed on WhatsApp.",
    activerSons: "Turn sounds on", couperSons: "Turn sounds off", amethyste: "Amethyst",
    bienvenue: "Welcome", bienvenueTexte: "Sessions are booked on WhatsApp. Marie Eve will reply as soon as she can.",
    bonjour: "Hello Marie Eve, I’m contacting you from your website.",
    rdvSoin: "I would like to book a session for “{soin}”. When are you available?",
    rdv: "I would like to book an energy healing session. When are you available?",
    prenom: "First name", telephone: "Phone", soin: "Treatment", villePays: "City or country", dispos: "Availability",
    messagePret: "Message ready", messagePretTexte: "WhatsApp is opening with your message. All you have to do is send it."
  },
  es: {
    "index.html": "Inicio", "soins.html": "Terapias", "a-propos.html": "Sobre mí", "contact.html": "Contacto", "mentions-legales.html": "Aviso legal",
    reserverSoin: "Reservar esta terapia por WhatsApp", lieuDefaut: "En Brunoy o a distancia", tarifWhatsApp: "Precio confirmado por WhatsApp.",
    activerSons: "Activar los sonidos", couperSons: "Desactivar los sonidos", amethyste: "Amatista",
    bienvenue: "Bienvenida", bienvenueTexte: "Las citas se piden por WhatsApp. Marie Eve le responderá lo antes posible.",
    bonjour: "Hola, Marie Eve. Le escribo desde su sitio web.",
    rdvSoin: "Me gustaría pedir cita para la terapia “{soin}”. ¿Qué disponibilidad tiene?",
    rdv: "Me gustaría pedir cita para una sanación energética. ¿Qué disponibilidad tiene?",
    prenom: "Nombre", telephone: "Teléfono", soin: "Terapia", villePays: "Ciudad o país", dispos: "Disponibilidad",
    messagePret: "Mensaje listo", messagePretTexte: "WhatsApp se abre con su mensaje. Solo queda enviarlo."
  },
  pt: {
    "index.html": "Início", "soins.html": "Terapias", "a-propos.html": "Sobre mim", "contact.html": "Contato", "mentions-legales.html": "Aviso legal",
    reserverSoin: "Reservar esta terapia pelo WhatsApp", lieuDefaut: "Em Brunoy ou a distância", tarifWhatsApp: "Preço confirmado pelo WhatsApp.",
    activerSons: "Ativar os sons", couperSons: "Desativar os sons", amethyste: "Ametista",
    bienvenue: "Bem-vindo", bienvenueTexte: "Os agendamentos são feitos pelo WhatsApp. Marie Eve responde o mais rápido possível.",
    bonjour: "Olá, Marie Eve. Estou entrando em contato pelo seu site.",
    rdvSoin: "Gostaria de agendar uma sessão de “{soin}”. Quais são os seus horários disponíveis?",
    rdv: "Gostaria de agendar uma sessão de cura energética. Quais são os seus horários disponíveis?",
    prenom: "Nome", telephone: "Telefone", soin: "Terapia", villePays: "Cidade ou país", dispos: "Disponibilidade",
    messagePret: "Mensagem pronta", messagePretTexte: "O WhatsApp está abrindo com sua mensagem. Só falta enviar."
  }
};
/* Invitation à installer le site comme une application (assets/installer.js) */
(function (T) {
  var I = {
    fr: { appSur: "Application gratuite", appTitre: "Gardez Marie Eve à portée de main",
      appTexte: "Ajoutez le site à votre écran d’accueil : il s’ouvre comme une vraie application, en plein écran, et vous prenez rendez-vous en un geste.",
      appBouton: "Installer l’application", appPlusTard: "Plus tard", appFermer: "Fermer",
      appIos1: "Touchez {partager} Partager (sur iOS 26, il se trouve dans le menu « ··· »)",
      appIos2: "Choisissez « Sur l’écran d’accueil »", appIos3: "Touchez « Ajouter » : c’est prêt",
      appSafari: "Ouvrez d’abord cette page dans Safari, puis :",
      appMac: "Dans Safari, ouvrez le menu Fichier puis choisissez « Ajouter au Dock ».",
      appAndroid: "Ouvrez le menu ⋮ du navigateur, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».",
      appMerci: "Merci !", appMerciTexte: "L’application Marie Eve est maintenant sur votre écran d’accueil." },
    en: { appSur: "Free app", appTitre: "Keep Marie Eve close at hand",
      appTexte: "Add the site to your home screen: it opens like a real app, full screen, and you can book a session in one tap.",
      appBouton: "Install the app", appPlusTard: "Later", appFermer: "Close",
      appIos1: "Tap {partager} Share (on iOS 26, it is in the “···” menu)",
      appIos2: "Choose “Add to Home Screen”", appIos3: "Tap “Add”: you’re all set",
      appSafari: "First open this page in Safari, then:",
      appMac: "In Safari, open the File menu and choose “Add to Dock”.",
      appAndroid: "Open the browser menu ⋮, then “Install app” or “Add to Home screen”.",
      appMerci: "Thank you!", appMerciTexte: "The Marie Eve app is now on your home screen." },
    es: { appSur: "Aplicación gratuita", appTitre: "Tenga a Marie Eve siempre a mano",
      appTexte: "Añada el sitio a su pantalla de inicio: se abre como una aplicación de verdad, a pantalla completa, y puede pedir cita con un solo gesto.",
      appBouton: "Instalar la aplicación", appPlusTard: "Más tarde", appFermer: "Cerrar",
      appIos1: "Toque {partager} Compartir (en iOS 26 está en el menú «···»)",
      appIos2: "Elija «Añadir a pantalla de inicio»", appIos3: "Toque «Añadir»: listo",
      appSafari: "Abra primero esta página en Safari y luego:",
      appMac: "En Safari, abra el menú Archivo y elija «Añadir al Dock».",
      appAndroid: "Abra el menú ⋮ del navegador y elija «Instalar aplicación» o «Añadir a pantalla de inicio».",
      appMerci: "¡Gracias!", appMerciTexte: "La aplicación de Marie Eve ya está en su pantalla de inicio." },
    pt: { appSur: "Aplicativo gratuito", appTitre: "Tenha Marie Eve sempre por perto",
      appTexte: "Adicione o site à sua tela de início: ele abre como um aplicativo de verdade, em tela cheia, e você agenda sua sessão com um toque.",
      appBouton: "Instalar o aplicativo", appPlusTard: "Mais tarde", appFermer: "Fechar",
      appIos1: "Toque em {partager} Compartilhar (no iOS 26, fica no menu “···”)",
      appIos2: "Escolha “Adicionar à Tela de Início”", appIos3: "Toque em “Adicionar”: pronto",
      appSafari: "Abra primeiro esta página no Safari e depois:",
      appMac: "No Safari, abra o menu Arquivo e escolha “Adicionar ao Dock”.",
      appAndroid: "Abra o menu ⋮ do navegador e toque em “Instalar app” ou “Adicionar à tela inicial”.",
      appMerci: "Obrigada!", appMerciTexte: "O aplicativo Marie Eve já está na sua tela de início." }
  };
  for (var l in I) for (var k in I[l]) T[l][k] = I[l][k];
})(window.TEXTES);
window.t = function (cle) { var l = window.TEXTES[window.LANGUE] || window.TEXTES.fr; return l[cle] || window.TEXTES.fr[cle] || cle; };
