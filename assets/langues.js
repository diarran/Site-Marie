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
    bienvenue: "Le damos la bienvenida", bienvenueTexte: "Las citas se piden por WhatsApp. Marie Eve le responderá lo antes posible.",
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
    bienvenue: "Boas-vindas", bienvenueTexte: "Os agendamentos são feitos pelo WhatsApp. Marie Eve responde o mais rápido possível.",
    bonjour: "Olá, Marie Eve. Estou entrando em contato pelo seu site.",
    rdvSoin: "Gostaria de agendar uma sessão de “{soin}”. Quais são os seus horários disponíveis?",
    rdv: "Gostaria de agendar uma sessão de cura energética. Quais são os seus horários disponíveis?",
    prenom: "Nome", telephone: "Telefone", soin: "Terapia", villePays: "Cidade ou país", dispos: "Disponibilidade",
    messagePret: "Mensagem pronta", messagePretTexte: "O WhatsApp está abrindo com sua mensagem. Só falta enviar."
  }
};
window.t = function (cle) { var l = window.TEXTES[window.LANGUE] || window.TEXTES.fr; return l[cle] || window.TEXTES.fr[cle] || cle; };
