// src/public/testiScene.js  [palacan-dic9]
//
// Testi delle pagine pubbliche rifatte "a scene" (Ecosistema e FAQ), in 5 lingue (inglese = predefinito e riserva).
// Seguono la lingua scelta nel selettore, come testiPagine.js e la home. Ogni frase deve essere VERA oggi: le fonti
// sono il codice dell'app e i documenti pubblici (docs/ARCHITECTURE.md, docs/THREAT_MODEL.md, docs/PROTOCOL.md).
// Tutte le lingue hanno le stesse voci (tests/paginePubblicheScene.test.jsx).
import { useTranslation } from 'react-i18next';

const en = {
  common: { start: 'Start for free', docs: 'technical documents' },
  visual: {  // [palacan-dic10] etichette dei disegni di Sicurezza e Tecnologia
    sample: "See you at 8?",
    pqEnvelope: "Post-quantum envelope",
    classicEnvelope: "Classical envelope",
    chatKey: "chat key",
    signatures: "signatures",
    principal: "Leo's principal key",
    phone: "Phone",
    laptop: "Laptop",
    unknown: "Unknown device",
    signed: "signed",
    excluded: "left out",
    passphrase: "your passphrase",
    inBrowser: "in your browser",
    backup: "encrypted backup",
    toServer: "server",
    neverLeaves: "the passphrase never leaves",
    chatKeyRow: "chat key",
    chatKeyWhen: "50 messages · 24 h",
    pqKeys: "post-quantum keys",
    pqWhen: "every week",
    deviceLeaves: "a device leaves",
    newKey: "new key",
    proofs: ["ProVerif", "Kani", "Tests with real browsers", "Reproducible build", "Signed releases", "Public code"],
    onDevice: "Your browser",
    stored: ["keys", "history", "drafts", "contacts"],
    nonExtractable: "non-extractable key, created by the browser",
  },
  code: {
    "canTitle": "You can",
    "can": [
      "read it",
      "build it",
      "verify it",
      "study it"
    ],
    "cannotTitle": "You cannot",
    "cannot": [
      "copy it elsewhere",
      "run it as a service"
    ],
    "verifyOk": "Palacan Verifica: everything matches",
    "filesChecked": "files checked",
    "allFiles": "all",
    "signature": "signature",
    "fingerprint": "fingerprint list"
  },  // [palacan-dic11] etichette dei disegni di Codice sorgente
  about: {
    "title": "Communicating should not cost you",
    "glow": "who you are.",
    "intro": "Palacan starts from a simple question: why should sending a message mean handing over your phone number, your email and your habits? We tried to build the opposite.",
    "principles": [
      {
        "title": "Nothing more",
        "dim": "than needed.",
        "text": "A username and a password. No email, no phone number, no ID documents. The best way to protect data is not to ask for it."
      },
      {
        "title": "To be checked,",
        "dim": "not believed.",
        "text": "The code that runs on your device is public, website releases are signed and the main properties are proven. We do not ask for your trust: we give you the tools to check."
      },
      {
        "title": "Honest",
        "dim": "about the limits.",
        "text": "We write clearly what the server can still see and what Palacan cannot protect you from. A security promise without limits is not a serious promise."
      },
      {
        "title": "Growing,",
        "dim": "in the open.",
        "text": "Palacan changes all the time, and every change to the public code can be followed on GitHub. Security reports are welcome and always get an answer."
      }
    ],
    "close": {
      "title": "Try it.",
      "dim": "Then, if you like, check it."
    }
  },  // [palacan-dic11] Chi siamo
  ecosystem: {
    title: 'Talk to anyone.',
    glow: 'Nobody listens in.',
    intro: 'Messages, groups, voice and video calls. All encrypted on your device, for you and for your company.',
    forYou: 'For you',
    forCompany: 'For your company',
    name: {
      title: 'No number.', dim: 'Just a name.',
      text: "You sign up with a username and a password. No email, no phone number: nothing in your account leads back to you.",
      label: 'USERNAME', example: 'maya.nord', crossed: ['email', 'phone', 'ID documents'],
    },
    chats: {
      title: 'Chats and groups', dim: 'the server knows nothing about.',
      text: "Your app creates them, not the server: it knows neither who is inside nor what they are called. Reactions, disappearing messages, and you can delete what you sent.",
      bubbles: ['Dinner at mine tonight? I\'ll bring wine', 'I\'m in. At 8'], timer: 'messages disappear after 1 hour',
    },
    calls: {
      title: 'Voice and video,', dim: 'just between you.',
      text: "Voice and video are encrypted between devices and never stored. Calls always go through a relay, so the other person never sees your IP address.",
      who: 'Leo', status: '02:14 · encrypted', mute: 'Microphone', video: 'Camera', end: 'End call',
    },
    verify: {
      title: 'You always know', dim: 'who you are talking to.',
      text: "Compare the safety number or scan the QR code. A new device only joins if you approve it from one you already have. If a key changes, Palacan stops and tells you.",
      label: 'SAFETY NUMBER · YOU AND LEO', ok: 'Same on both phones: it is really you two.',
    },
    server: {
      title: 'The server knows little.', dim: 'By design.',
      text: "Your contacts, requests and blocks stay on your device only. An invitation link is checked, not recorded. This is what the server sees of one of your private chats.",
      rows: ['chat', 'members', 'name', 'who wrote', 'messages'], encrypted: 'encrypted',
    },
    company: {
      eyebrow: 'FOR YOUR COMPANY',
      title: 'Your team, safe.', dim: 'No blind spots.',
      text: "A space of your own, separate from personal accounts. Employees, departments, tasks, roles and permissions in one panel. Password-protected rooms you can archive or lock when needed, and participants you can mute.",
      admin: "The admin can see who sent each message. What it says, no: not even the admin has the keys.",
      tip: 'A tip for employees: after your first sign-in, compare safety numbers with your colleagues.',
      panel: 'SALES DEPARTMENT · ADMIN VIEW', people: ['Giulia', 'Marco', 'Giulia'], hidden: 'Content not visible',
    },
    close: { title: 'Pick your name.', text: 'It takes a minute. The rest stays between you and whoever reads you.' },
  },
  faq: {
    title: 'Questions.',
    dim: 'Straight answers.',
    more: 'Did not find your answer? Everything is in the',
    groups: [
      { title: 'PRIVACY', items: [
        { q: 'Can the server read my messages?', a: 'No. Messages are encrypted on your device and the server has no keys. It cannot change them either: every message is signed by its author, so a change would be detected.' },
        { q: 'Why do you not ask for an email or a phone number?', a: 'Because they are not needed. Data we do not collect cannot be lost, sold or requested by anyone. A username and a password are enough.' },
        { q: 'What does the server know about me?', a: 'The minimum needed to deliver: your username, your devices with their public keys and when they are connected. For personal accounts it does not know who you talk to and stores no times.' },
        { q: 'Are calls encrypted?', a: 'Yes. Voice and video are encrypted between devices and never stored. Calls always go through a relay, so the other person does not see your IP address.' },
      ] },
      { title: 'ACCOUNT AND DEVICES', items: [
        { q: 'I forgot my password.', a: 'Use the recovery code you generated in the settings: it lets you choose a new password and closes every open session. The code is shown only once, so keep it safe.' },
        { q: 'What if I forget my backup passphrase?', a: 'It cannot be recovered: we do not know it. You can still get your chats back from a device that already has your keys.' },
        { q: 'Can I use Palacan on several devices?', a: 'Yes. A new device has to be approved from one you already have, and you can remove any device from the settings at any time.' },
        { q: 'How do I know I am talking to the right person?', a: 'Compare the safety number or scan your contact\'s QR code. If their key changes after you verified it, Palacan warns you and blocks messages and calls until you check.' },
      ] },
      { title: 'COMPANIES', items: [
        { q: 'Can the admin read employees\' messages?', a: 'No. The admin can see who sent each message, but not what it says: the keys stay on the employees\' devices.' },
        { q: 'What should I do after my first sign-in as an employee?', a: 'Choose your own password, then compare safety numbers with your colleagues: the first password was chosen by the admin.' },
      ] },
      { title: 'THE PROJECT', items: [
        { q: 'Is Palacan free?', a: 'Yes, personal accounts are free.' },
        { q: 'How can I check that the site runs the public code?', a: 'With the Palacan Verifica browser extension, which checks every file of the site each time you open it. Or by hand, following the guide in the documents.' },
        { q: 'What is post-quantum protection?', a: 'A second layer of encryption (ML-KEM-768) around every chat key, designed to hold even against the quantum computers of the future. Reading a message would mean breaking both.' },
      ] },
    ],
  },
};

const it = {
  common: { start: 'Inizia gratis', docs: 'documenti tecnici' },
  visual: {  // [palacan-dic10] etichette dei disegni di Sicurezza e Tecnologia
    sample: "Ci vediamo alle 8?",
    pqEnvelope: "Busta post-quantum",
    classicEnvelope: "Busta classica",
    chatKey: "chiave della chat",
    signatures: "firme",
    principal: "Chiave principale di Leo",
    phone: "Telefono",
    laptop: "Portatile",
    unknown: "Dispositivo sconosciuto",
    signed: "firmato",
    excluded: "escluso",
    passphrase: "la tua passphrase",
    inBrowser: "nel tuo browser",
    backup: "backup cifrato",
    toServer: "server",
    neverLeaves: "la passphrase non parte mai",
    chatKeyRow: "chiave della chat",
    chatKeyWhen: "50 messaggi · 24 h",
    pqKeys: "chiavi post-quantum",
    pqWhen: "ogni settimana",
    deviceLeaves: "esce un dispositivo",
    newKey: "chiave nuova",
    proofs: ["ProVerif", "Kani", "Test con browser veri", "Build riproducibile", "Versioni firmate", "Codice pubblico"],
    onDevice: "Il tuo browser",
    stored: ["chiavi", "cronologia", "bozze", "rubrica"],
    nonExtractable: "chiave non estraibile, creata dal browser",
  },
  code: {
    "canTitle": "Puoi",
    "can": [
      "leggerlo",
      "compilarlo",
      "verificarlo",
      "studiarlo"
    ],
    "cannotTitle": "Non puoi",
    "cannot": [
      "copiarlo altrove",
      "offrirlo come servizio"
    ],
    "verifyOk": "Palacan Verifica: tutto corrisponde",
    "filesChecked": "file controllati",
    "allFiles": "tutti",
    "signature": "firma",
    "fingerprint": "elenco delle impronte"
  },  // [palacan-dic11] etichette dei disegni di Codice sorgente
  about: {
    "title": "Comunicare non dovrebbe costarti",
    "glow": "chi sei.",
    "intro": "Palacan nasce da una domanda semplice: perché per mandare un messaggio bisogna consegnare il proprio numero, la propria email, le proprie abitudini? Abbiamo provato a costruire il contrario.",
    "principles": [
      {
        "title": "Niente",
        "dim": "che non serva.",
        "text": "Un nome utente e una password. Niente email, niente telefono, niente documenti. Il modo migliore per proteggere un dato è non chiederlo."
      },
      {
        "title": "Da verificare,",
        "dim": "non da credere.",
        "text": "Il codice che gira sul tuo dispositivo è pubblico, le versioni del sito sono firmate e le proprietà principali sono dimostrate. Non ti chiediamo fiducia: ti diamo gli strumenti per controllare."
      },
      {
        "title": "Onesti",
        "dim": "sui limiti.",
        "text": "Scriviamo chiaramente cosa il server vede ancora e da cosa Palacan non può proteggerti. Una promessa di sicurezza senza limiti non è una promessa seria."
      },
      {
        "title": "In crescita,",
        "dim": "all'aperto.",
        "text": "Palacan cambia di continuo, e ogni cambiamento del codice pubblico si può seguire su GitHub. Le segnalazioni di sicurezza sono benvenute e ricevono sempre una risposta."
      }
    ],
    "close": {
      "title": "Provalo.",
      "dim": "Poi, se vuoi, controllalo."
    }
  },  // [palacan-dic11] Chi siamo
  ecosystem: {
    title: 'Parla con chi vuoi.',
    glow: 'Nessuno ascolta.',
    intro: 'Messaggi, gruppi, chiamate e video. Tutto cifrato sul tuo dispositivo, per te e per la tua azienda.',
    forYou: 'Per te',
    forCompany: 'Per la tua azienda',
    name: {
      title: 'Nessun numero.', dim: 'Solo un nome.',
      text: "Ti iscrivi con un nome utente e una password. Niente email, niente telefono: nel tuo account non c'è niente che porti a te.",
      label: 'NOME UTENTE', example: 'maya.nord', crossed: ['email', 'telefono', 'documenti'],
    },
    chats: {
      title: 'Chat e gruppi', dim: 'che il server non conosce.',
      text: "Li crea la tua app, non il server: lui non sa chi c'è dentro né come si chiamano. Reazioni, messaggi a tempo, e quello che hai scritto lo puoi eliminare.",
      bubbles: ['Stasera da me? Porto il vino', 'Ci sono. Alle 20'], timer: 'i messaggi spariscono dopo 1 ora',
    },
    calls: {
      title: 'Chiamate e video,', dim: 'tra voi e basta.',
      text: "Voce e video sono cifrati tra i dispositivi e non vengono mai salvati. La chiamata passa sempre da un relay, così l'altra persona non vede il tuo indirizzo IP.",
      who: 'Leo', status: '02:14 · cifrata', mute: 'Microfono', video: 'Videocamera', end: 'Chiudi la chiamata',
    },
    verify: {
      title: 'Sai sempre', dim: 'con chi parli.',
      text: "Confronta il numero di sicurezza o inquadra il QR. Un nuovo dispositivo entra solo se lo approvi da uno che hai già. Se una chiave cambia, Palacan si ferma e te lo dice.",
      label: 'NUMERO DI SICUREZZA · TU E LEO', ok: 'Uguale sui due telefoni: siete voi.',
    },
    server: {
      title: 'Il server sa poco.', dim: 'Per scelta.',
      text: "Rubrica, richieste e blocchi restano solo sul tuo dispositivo. Un link d'invito viene controllato, non registrato. Ecco cosa vede il server di una tua chat privata.",
      rows: ['chat', 'membri', 'nome', 'chi ha scritto', 'messaggi'], encrypted: 'cifrati',
    },
    company: {
      eyebrow: 'PER LA TUA AZIENDA',
      title: 'Il tuo team, al sicuro.', dim: "Senza zone d'ombra.",
      text: "Uno spazio tutto vostro, separato dagli account personali. Dipendenti, reparti, attività, ruoli e permessi da un unico pannello. Stanze con password, da archiviare o bloccare quando serve, e partecipanti da silenziare.",
      admin: "L'amministratore vede chi ha scritto ogni messaggio. Cosa c'è scritto, no: nemmeno lui ha le chiavi.",
      tip: 'Un consiglio ai dipendenti: dopo il primo accesso, confrontate il numero di sicurezza con i colleghi.',
      panel: 'REPARTO VENDITE · VISTA AMMINISTRATORE', people: ['Giulia', 'Marco', 'Giulia'], hidden: 'Contenuto non visibile',
    },
    close: { title: 'Scegli il tuo nome.', text: 'Ci vuole un minuto. Il resto resta tra te e chi ti legge.' },
  },
  faq: {
    title: 'Domande.',
    dim: 'Risposte dirette.',
    more: 'Non hai trovato la risposta? Trovi tutto nei',
    groups: [
      { title: 'PRIVACY', items: [
        { q: 'Il server può leggere i miei messaggi?', a: 'No. I messaggi si cifrano sul tuo dispositivo e il server non ha le chiavi. Non può nemmeno modificarli: ogni messaggio è firmato da chi lo scrive, e una modifica verrebbe scoperta.' },
        { q: 'Perché non chiedete email o numero di telefono?', a: 'Perché non servono. Un dato che non raccogliamo non può essere perso, venduto o chiesto da qualcuno. Bastano un nome utente e una password.' },
        { q: 'Cosa sa il server di me?', a: 'Il minimo per consegnare: il tuo nome utente, i tuoi dispositivi con le loro chiavi pubbliche e quando sono collegati. Per gli account personali non sa con chi parli e non conserva gli orari.' },
        { q: 'Le chiamate sono cifrate?', a: "Sì. Voce e video sono cifrati tra i dispositivi e non vengono salvati. Le chiamate passano sempre da un relay, così l'altra persona non vede il tuo indirizzo IP." },
      ] },
      { title: 'ACCOUNT E DISPOSITIVI', items: [
        { q: 'Ho dimenticato la password.', a: 'Usa il codice di recupero che hai generato nelle impostazioni: ti permette di sceglierne una nuova e chiude tutte le sessioni aperte. Il codice viene mostrato una sola volta, conservalo bene.' },
        { q: 'E se dimentico la passphrase del backup?', a: 'Non si può recuperare: non la conosciamo. Puoi ancora ritrovare le chat da un dispositivo che ha già le tue chiavi.' },
        { q: 'Posso usare Palacan su più dispositivi?', a: 'Sì. Un nuovo dispositivo va approvato da uno che hai già, e dalle impostazioni puoi toglierne uno quando vuoi.' },
        { q: 'Come so che sto parlando con la persona giusta?', a: "Confronta il numero di sicurezza o inquadra il QR del contatto. Se la sua chiave cambia dopo che l'hai verificato, Palacan ti avvisa e blocca invii e chiamate finché non controlli." },
      ] },
      { title: 'AZIENDE', items: [
        { q: "L'amministratore può leggere i messaggi dei dipendenti?", a: "No. Vede chi ha inviato ogni messaggio, ma non cosa c'è scritto: le chiavi restano sui dispositivi dei dipendenti." },
        { q: 'Cosa devo fare dopo il primo accesso come dipendente?', a: "Scegli una password tua, poi confronta il numero di sicurezza con i colleghi: la prima password l'ha scelta l'amministratore." },
      ] },
      { title: 'IL PROGETTO', items: [
        { q: 'Palacan è gratis?', a: "Sì, l'account personale è gratuito." },
        { q: 'Come verifico che il sito esegua il codice pubblico?', a: "Con l'estensione Palacan Verifica, che controlla ogni file del sito a ogni apertura. Oppure a mano, seguendo la guida nei documenti." },
        { q: "Cos'è la protezione post-quantum?", a: 'Una seconda cifratura (ML-KEM-768) attorno a ogni chiave di chat, pensata per reggere anche ai computer quantistici di domani. Per leggere un messaggio bisognerebbe romperle entrambe.' },
      ] },
    ],
  },
};

const fr = {
  common: { start: 'Commencer gratuitement', docs: 'documents techniques' },
  visual: {  // [palacan-dic10] etichette dei disegni di Sicurezza e Tecnologia
    sample: "On se voit à 20 h ?",
    pqEnvelope: "Enveloppe post-quantique",
    classicEnvelope: "Enveloppe classique",
    chatKey: "clé de la discussion",
    signatures: "signatures",
    principal: "Clé principale de Leo",
    phone: "Téléphone",
    laptop: "Ordinateur portable",
    unknown: "Appareil inconnu",
    signed: "signé",
    excluded: "exclu",
    passphrase: "ta phrase secrète",
    inBrowser: "dans ton navigateur",
    backup: "sauvegarde chiffrée",
    toServer: "serveur",
    neverLeaves: "la phrase secrète ne part jamais",
    chatKeyRow: "clé de la discussion",
    chatKeyWhen: "50 messages · 24 h",
    pqKeys: "clés post-quantiques",
    pqWhen: "chaque semaine",
    deviceLeaves: "un appareil part",
    newKey: "nouvelle clé",
    proofs: ["ProVerif", "Kani", "Tests avec de vrais navigateurs", "Build reproductible", "Versions signées", "Code public"],
    onDevice: "Ton navigateur",
    stored: ["clés", "historique", "brouillons", "contacts"],
    nonExtractable: "clé non extractible, créée par le navigateur",
  },
  code: {
    "canTitle": "Tu peux",
    "can": [
      "le lire",
      "le compiler",
      "le vérifier",
      "l'étudier"
    ],
    "cannotTitle": "Tu ne peux pas",
    "cannot": [
      "le copier ailleurs",
      "le proposer comme service"
    ],
    "verifyOk": "Palacan Verifica : tout correspond",
    "filesChecked": "fichiers vérifiés",
    "allFiles": "tous",
    "signature": "signature",
    "fingerprint": "liste des empreintes"
  },  // [palacan-dic11] etichette dei disegni di Codice sorgente
  about: {
    "title": "Communiquer ne devrait pas te coûter",
    "glow": "qui tu es.",
    "intro": "Palacan part d'une question simple : pourquoi envoyer un message obligerait-il à donner son numéro, son e-mail, ses habitudes ? Nous avons essayé de construire le contraire.",
    "principles": [
      {
        "title": "Rien",
        "dim": "de superflu.",
        "text": "Un nom d'utilisateur et un mot de passe. Pas d'e-mail, pas de téléphone, pas de pièce d'identité. La meilleure façon de protéger une donnée, c'est de ne pas la demander."
      },
      {
        "title": "À vérifier,",
        "dim": "pas à croire.",
        "text": "Le code qui tourne sur ton appareil est public, les versions du site sont signées et les propriétés principales sont démontrées. Nous ne te demandons pas de nous croire : nous te donnons les outils pour vérifier."
      },
      {
        "title": "Honnêtes",
        "dim": "sur les limites.",
        "text": "Nous écrivons clairement ce que le serveur voit encore et ce contre quoi Palacan ne peut pas te protéger. Une promesse de sécurité sans limites n'est pas une promesse sérieuse."
      },
      {
        "title": "En évolution,",
        "dim": "au grand jour.",
        "text": "Palacan évolue sans cesse, et chaque changement du code public peut être suivi sur GitHub. Les signalements de sécurité sont bienvenus et reçoivent toujours une réponse."
      }
    ],
    "close": {
      "title": "Essaie-le.",
      "dim": "Puis, si tu veux, vérifie-le."
    }
  },  // [palacan-dic11] Chi siamo
  ecosystem: {
    title: 'Parle à qui tu veux.',
    glow: "Personne n'écoute.",
    intro: 'Messages, groupes, appels vocaux et vidéo. Tout est chiffré sur ton appareil, pour toi et pour ton entreprise.',
    forYou: 'Pour toi',
    forCompany: 'Pour ton entreprise',
    name: {
      title: 'Pas de numéro.', dim: 'Juste un nom.',
      text: "Tu t'inscris avec un nom d'utilisateur et un mot de passe. Pas d'e-mail, pas de téléphone : rien dans ton compte ne remonte jusqu'à toi.",
      label: "NOM D'UTILISATEUR", example: 'maya.nord', crossed: ['e-mail', 'téléphone', "pièce d'identité"],
    },
    chats: {
      title: 'Des discussions et des groupes', dim: 'que le serveur ne connaît pas.',
      text: "C'est ton application qui les crée, pas le serveur : il ne sait ni qui en fait partie ni comment ils s'appellent. Réactions, messages éphémères, et tu peux supprimer ce que tu as envoyé.",
      bubbles: ['Dîner chez moi ce soir ? J\'apporte le vin', 'Je viens. À 20 h'], timer: 'les messages disparaissent après 1 heure',
    },
    calls: {
      title: 'Appels et vidéo,', dim: 'juste entre vous.',
      text: "La voix et la vidéo sont chiffrées entre les appareils et jamais enregistrées. Les appels passent toujours par un relais : l'autre personne ne voit jamais ton adresse IP.",
      who: 'Leo', status: '02:14 · chiffré', mute: 'Micro', video: 'Caméra', end: "Terminer l'appel",
    },
    verify: {
      title: 'Tu sais toujours', dim: 'à qui tu parles.',
      text: "Compare le numéro de sécurité ou scanne le code QR. Un nouvel appareil n'entre que si tu l'approuves depuis un appareil que tu as déjà. Si une clé change, Palacan s'arrête et te prévient.",
      label: 'NUMÉRO DE SÉCURITÉ · TOI ET LEO', ok: "Identique sur les deux téléphones : c'est bien vous.",
    },
    server: {
      title: 'Le serveur sait peu de choses.', dim: 'Par choix.',
      text: "Ton carnet d'adresses, tes demandes et tes blocages restent seulement sur ton appareil. Un lien d'invitation est vérifié, pas enregistré. Voici ce que le serveur voit d'une de tes discussions privées.",
      rows: ['discussion', 'membres', 'nom', 'auteur', 'messages'], encrypted: 'chiffrés',
    },
    company: {
      eyebrow: 'POUR TON ENTREPRISE',
      title: 'Ton équipe, en sécurité.', dim: "Sans zones d'ombre.",
      text: "Un espace à vous, séparé des comptes personnels. Employés, services, tâches, rôles et permissions dans un seul panneau. Des salons protégés par mot de passe, à archiver ou verrouiller si besoin, et des participants à rendre muets.",
      admin: "L'administrateur voit qui a envoyé chaque message. Ce qu'il contient, non : même lui n'a pas les clés.",
      tip: 'Un conseil aux employés : après votre première connexion, comparez votre numéro de sécurité avec vos collègues.',
      panel: 'SERVICE COMMERCIAL · VUE ADMINISTRATEUR', people: ['Giulia', 'Marco', 'Giulia'], hidden: 'Contenu non visible',
    },
    close: { title: 'Choisis ton nom.', text: "Il faut une minute. Le reste reste entre toi et ceux qui te lisent." },
  },
  faq: {
    title: 'Des questions.',
    dim: 'Des réponses directes.',
    more: "Tu n'as pas trouvé ta réponse ? Tout est dans les",
    groups: [
      { title: 'CONFIDENTIALITÉ', items: [
        { q: 'Le serveur peut-il lire mes messages ?', a: "Non. Les messages sont chiffrés sur ton appareil et le serveur n'a pas les clés. Il ne peut pas non plus les modifier : chaque message est signé par son auteur, une modification serait détectée." },
        { q: 'Pourquoi ne demandez-vous ni e-mail ni numéro de téléphone ?', a: "Parce qu'ils ne servent à rien. Une donnée que nous ne collectons pas ne peut être ni perdue, ni vendue, ni demandée par quelqu'un. Un nom d'utilisateur et un mot de passe suffisent." },
        { q: 'Que sait le serveur de moi ?', a: "Le minimum pour distribuer : ton nom d'utilisateur, tes appareils avec leurs clés publiques et le moment où ils sont connectés. Pour les comptes personnels, il ne sait pas à qui tu parles et ne conserve aucune heure." },
        { q: 'Les appels sont-ils chiffrés ?', a: "Oui. La voix et la vidéo sont chiffrées entre les appareils et jamais enregistrées. Les appels passent toujours par un relais : l'autre personne ne voit pas ton adresse IP." },
      ] },
      { title: 'COMPTE ET APPAREILS', items: [
        { q: "J'ai oublié mon mot de passe.", a: "Utilise le code de récupération généré dans les réglages : il permet d'en choisir un nouveau et ferme toutes les sessions ouvertes. Le code n'est affiché qu'une fois, garde-le bien." },
        { q: "Et si j'oublie la phrase secrète de la sauvegarde ?", a: "Elle ne peut pas être récupérée : nous ne la connaissons pas. Tu peux encore retrouver tes discussions depuis un appareil qui a déjà tes clés." },
        { q: 'Puis-je utiliser Palacan sur plusieurs appareils ?', a: "Oui. Un nouvel appareil doit être approuvé depuis un appareil que tu as déjà, et tu peux en retirer un à tout moment dans les réglages." },
        { q: 'Comment savoir que je parle à la bonne personne ?', a: "Compare le numéro de sécurité ou scanne le code QR de ton contact. Si sa clé change après vérification, Palacan te prévient et bloque messages et appels jusqu'à ce que tu vérifies." },
      ] },
      { title: 'ENTREPRISES', items: [
        { q: "L'administrateur peut-il lire les messages des employés ?", a: "Non. Il voit qui a envoyé chaque message, mais pas ce qu'il contient : les clés restent sur les appareils des employés." },
        { q: 'Que faire après ma première connexion en tant qu\'employé ?', a: "Choisis ton propre mot de passe, puis compare ton numéro de sécurité avec tes collègues : le premier mot de passe a été choisi par l'administrateur." },
      ] },
      { title: 'LE PROJET', items: [
        { q: 'Palacan est-il gratuit ?', a: 'Oui, les comptes personnels sont gratuits.' },
        { q: 'Comment vérifier que le site exécute le code public ?', a: "Avec l'extension Palacan Verifica, qui vérifie chaque fichier du site à chaque ouverture. Ou à la main, en suivant le guide dans les documents." },
        { q: "Qu'est-ce que la protection post-quantique ?", a: "Une deuxième couche de chiffrement (ML-KEM-768) autour de chaque clé de discussion, conçue pour résister même aux ordinateurs quantiques de demain. Pour lire un message, il faudrait casser les deux." },
      ] },
    ],
  },
};

const es = {
  common: { start: 'Empieza gratis', docs: 'documentos técnicos' },
  visual: {  // [palacan-dic10] etichette dei disegni di Sicurezza e Tecnologia
    sample: "¿Nos vemos a las 8?",
    pqEnvelope: "Sobre poscuántico",
    classicEnvelope: "Sobre clásico",
    chatKey: "clave del chat",
    signatures: "firmas",
    principal: "Clave principal de Leo",
    phone: "Teléfono",
    laptop: "Portátil",
    unknown: "Dispositivo desconocido",
    signed: "firmado",
    excluded: "excluido",
    passphrase: "tu frase de contraseña",
    inBrowser: "en tu navegador",
    backup: "copia cifrada",
    toServer: "servidor",
    neverLeaves: "la frase nunca sale",
    chatKeyRow: "clave del chat",
    chatKeyWhen: "50 mensajes · 24 h",
    pqKeys: "claves poscuánticas",
    pqWhen: "cada semana",
    deviceLeaves: "sale un dispositivo",
    newKey: "clave nueva",
    proofs: ["ProVerif", "Kani", "Pruebas con navegadores reales", "Build reproducible", "Versiones firmadas", "Código público"],
    onDevice: "Tu navegador",
    stored: ["claves", "historial", "borradores", "contactos"],
    nonExtractable: "clave no extraíble, creada por el navegador",
  },
  code: {
    "canTitle": "Puedes",
    "can": [
      "leerlo",
      "compilarlo",
      "verificarlo",
      "estudiarlo"
    ],
    "cannotTitle": "No puedes",
    "cannot": [
      "copiarlo en otro sitio",
      "ofrecerlo como servicio"
    ],
    "verifyOk": "Palacan Verifica: todo coincide",
    "filesChecked": "archivos comprobados",
    "allFiles": "todos",
    "signature": "firma",
    "fingerprint": "lista de huellas"
  },  // [palacan-dic11] etichette dei disegni di Codice sorgente
  about: {
    "title": "Comunicar no debería costarte",
    "glow": "quién eres.",
    "intro": "Palacan nace de una pregunta sencilla: ¿por qué para enviar un mensaje hay que entregar tu número, tu correo y tus costumbres? Intentamos construir lo contrario.",
    "principles": [
      {
        "title": "Nada",
        "dim": "que no haga falta.",
        "text": "Un nombre de usuario y una contraseña. Sin correo, sin teléfono, sin documentos. La mejor forma de proteger un dato es no pedirlo."
      },
      {
        "title": "Para comprobar,",
        "dim": "no para creer.",
        "text": "El código que se ejecuta en tu dispositivo es público, las versiones del sitio están firmadas y las propiedades principales están demostradas. No te pedimos confianza: te damos las herramientas para comprobarlo."
      },
      {
        "title": "Honestos",
        "dim": "con los límites.",
        "text": "Escribimos claramente lo que el servidor sigue viendo y de qué no puede protegerte Palacan. Una promesa de seguridad sin límites no es una promesa seria."
      },
      {
        "title": "Creciendo,",
        "dim": "a la vista.",
        "text": "Palacan cambia continuamente, y cada cambio del código público se puede seguir en GitHub. Los avisos de seguridad son bienvenidos y siempre reciben respuesta."
      }
    ],
    "close": {
      "title": "Pruébalo.",
      "dim": "Luego, si quieres, compruébalo."
    }
  },  // [palacan-dic11] Chi siamo
  ecosystem: {
    title: 'Habla con quien quieras.',
    glow: 'Nadie escucha.',
    intro: 'Mensajes, grupos, llamadas y videollamadas. Todo cifrado en tu dispositivo, para ti y para tu empresa.',
    forYou: 'Para ti',
    forCompany: 'Para tu empresa',
    name: {
      title: 'Sin número.', dim: 'Solo un nombre.',
      text: 'Te registras con un nombre de usuario y una contraseña. Sin correo, sin teléfono: en tu cuenta no hay nada que lleve hasta ti.',
      label: 'NOMBRE DE USUARIO', example: 'maya.nord', crossed: ['correo', 'teléfono', 'documentos'],
    },
    chats: {
      title: 'Chats y grupos', dim: 'que el servidor no conoce.',
      text: 'Los crea tu app, no el servidor: no sabe quién está dentro ni cómo se llaman. Reacciones, mensajes temporales, y puedes borrar lo que enviaste.',
      bubbles: ['¿Cena en mi casa esta noche? Llevo el vino', 'Me apunto. A las 20'], timer: 'los mensajes desaparecen tras 1 hora',
    },
    calls: {
      title: 'Llamadas y vídeo,', dim: 'solo entre vosotros.',
      text: 'La voz y el vídeo se cifran entre los dispositivos y nunca se guardan. Las llamadas pasan siempre por un relay, así la otra persona no ve tu dirección IP.',
      who: 'Leo', status: '02:14 · cifrada', mute: 'Micrófono', video: 'Cámara', end: 'Colgar',
    },
    verify: {
      title: 'Siempre sabes', dim: 'con quién hablas.',
      text: 'Compara el número de seguridad o escanea el código QR. Un dispositivo nuevo solo entra si lo apruebas desde uno que ya tienes. Si una clave cambia, Palacan se detiene y te avisa.',
      label: 'NÚMERO DE SEGURIDAD · TÚ Y LEO', ok: 'Igual en los dos teléfonos: sois vosotros.',
    },
    server: {
      title: 'El servidor sabe poco.', dim: 'Por decisión propia.',
      text: 'Tus contactos, solicitudes y bloqueos se quedan solo en tu dispositivo. Un enlace de invitación se comprueba, no se registra. Esto es lo que ve el servidor de uno de tus chats privados.',
      rows: ['chat', 'miembros', 'nombre', 'quién escribió', 'mensajes'], encrypted: 'cifrados',
    },
    company: {
      eyebrow: 'PARA TU EMPRESA',
      title: 'Tu equipo, a salvo.', dim: 'Sin zonas oscuras.',
      text: 'Un espacio solo vuestro, separado de las cuentas personales. Empleados, departamentos, tareas, roles y permisos desde un único panel. Salas con contraseña, que puedes archivar o bloquear cuando haga falta, y participantes a los que silenciar.',
      admin: 'El administrador ve quién envió cada mensaje. Lo que dice, no: ni siquiera él tiene las claves.',
      tip: 'Un consejo para los empleados: tras el primer acceso, comparad el número de seguridad con vuestros compañeros.',
      panel: 'DEPARTAMENTO DE VENTAS · VISTA DEL ADMINISTRADOR', people: ['Giulia', 'Marco', 'Giulia'], hidden: 'Contenido no visible',
    },
    close: { title: 'Elige tu nombre.', text: 'Es cuestión de un minuto. Lo demás queda entre tú y quien te lee.' },
  },
  faq: {
    title: 'Preguntas.',
    dim: 'Respuestas directas.',
    more: '¿No encuentras la respuesta? Todo está en los',
    groups: [
      { title: 'PRIVACIDAD', items: [
        { q: '¿Puede el servidor leer mis mensajes?', a: 'No. Los mensajes se cifran en tu dispositivo y el servidor no tiene las claves. Tampoco puede modificarlos: cada mensaje lo firma su autor, y un cambio se detectaría.' },
        { q: '¿Por qué no pedís correo ni número de teléfono?', a: 'Porque no hacen falta. Un dato que no recogemos no se puede perder, vender ni solicitar. Basta con un nombre de usuario y una contraseña.' },
        { q: '¿Qué sabe el servidor de mí?', a: 'Lo mínimo para entregar: tu nombre de usuario, tus dispositivos con sus claves públicas y cuándo están conectados. En las cuentas personales no sabe con quién hablas y no guarda horas.' },
        { q: '¿Las llamadas están cifradas?', a: 'Sí. La voz y el vídeo se cifran entre los dispositivos y no se guardan. Las llamadas pasan siempre por un relay, así la otra persona no ve tu dirección IP.' },
      ] },
      { title: 'CUENTA Y DISPOSITIVOS', items: [
        { q: 'He olvidado la contraseña.', a: 'Usa el código de recuperación que generaste en los ajustes: te permite elegir una nueva y cierra todas las sesiones abiertas. El código se muestra una sola vez, guárdalo bien.' },
        { q: '¿Y si olvido la frase de contraseña de la copia?', a: 'No se puede recuperar: no la conocemos. Aún puedes recuperar tus chats desde un dispositivo que ya tenga tus claves.' },
        { q: '¿Puedo usar Palacan en varios dispositivos?', a: 'Sí. Un dispositivo nuevo debe aprobarse desde uno que ya tienes, y desde los ajustes puedes quitar cualquiera cuando quieras.' },
        { q: '¿Cómo sé que hablo con la persona correcta?', a: 'Compara el número de seguridad o escanea el código QR del contacto. Si su clave cambia después de verificarla, Palacan te avisa y bloquea mensajes y llamadas hasta que lo compruebes.' },
      ] },
      { title: 'EMPRESAS', items: [
        { q: '¿Puede el administrador leer los mensajes de los empleados?', a: 'No. Ve quién envió cada mensaje, pero no lo que dice: las claves se quedan en los dispositivos de los empleados.' },
        { q: '¿Qué debo hacer tras mi primer acceso como empleado?', a: 'Elige tu propia contraseña y compara el número de seguridad con tus compañeros: la primera contraseña la eligió el administrador.' },
      ] },
      { title: 'EL PROYECTO', items: [
        { q: '¿Palacan es gratis?', a: 'Sí, las cuentas personales son gratuitas.' },
        { q: '¿Cómo compruebo que el sitio ejecuta el código público?', a: 'Con la extensión Palacan Verifica, que comprueba cada archivo del sitio cada vez que lo abres. O a mano, siguiendo la guía de los documentos.' },
        { q: '¿Qué es la protección poscuántica?', a: 'Una segunda capa de cifrado (ML-KEM-768) alrededor de cada clave de chat, pensada para resistir incluso a los ordenadores cuánticos del futuro. Para leer un mensaje habría que romper las dos.' },
      ] },
    ],
  },
};

const de = {
  common: { start: 'Kostenlos starten', docs: 'technischen Dokumenten' },
  visual: {  // [palacan-dic10] etichette dei disegni di Sicurezza e Tecnologia
    sample: "Sehen wir uns um 8?",
    pqEnvelope: "Post-Quanten-Umschlag",
    classicEnvelope: "Klassischer Umschlag",
    chatKey: "Chat-Schlüssel",
    signatures: "Signaturen",
    principal: "Hauptschlüssel von Leo",
    phone: "Telefon",
    laptop: "Laptop",
    unknown: "Unbekanntes Gerät",
    signed: "signiert",
    excluded: "ausgeschlossen",
    passphrase: "deine Passphrase",
    inBrowser: "in deinem Browser",
    backup: "verschlüsseltes Backup",
    toServer: "Server",
    neverLeaves: "die Passphrase verlässt nie dein Gerät",
    chatKeyRow: "Chat-Schlüssel",
    chatKeyWhen: "50 Nachrichten · 24 h",
    pqKeys: "Post-Quanten-Schlüssel",
    pqWhen: "jede Woche",
    deviceLeaves: "ein Gerät geht",
    newKey: "neuer Schlüssel",
    proofs: ["ProVerif", "Kani", "Tests mit echten Browsern", "Reproduzierbarer Build", "Signierte Versionen", "Öffentlicher Code"],
    onDevice: "Dein Browser",
    stored: ["Schlüssel", "Verlauf", "Entwürfe", "Kontakte"],
    nonExtractable: "nicht extrahierbarer Schlüssel, vom Browser erstellt",
  },
  code: {
    "canTitle": "Du darfst",
    "can": [
      "ihn lesen",
      "ihn bauen",
      "ihn prüfen",
      "ihn studieren"
    ],
    "cannotTitle": "Du darfst nicht",
    "cannot": [
      "ihn anderswo verwenden",
      "ihn als Dienst anbieten"
    ],
    "verifyOk": "Palacan Verifica: alles stimmt",
    "filesChecked": "geprüfte Dateien",
    "allFiles": "alle",
    "signature": "Signatur",
    "fingerprint": "Liste der Fingerabdrücke"
  },  // [palacan-dic11] etichette dei disegni di Codice sorgente
  about: {
    "title": "Kommunizieren sollte dich nicht kosten,",
    "glow": "wer du bist.",
    "intro": "Palacan beginnt mit einer einfachen Frage: Warum muss man für eine Nachricht seine Nummer, seine E-Mail und seine Gewohnheiten hergeben? Wir haben versucht, das Gegenteil zu bauen.",
    "principles": [
      {
        "title": "Nichts,",
        "dim": "was nicht nötig ist.",
        "text": "Ein Benutzername und ein Passwort. Keine E-Mail, keine Telefonnummer, kein Ausweis. Daten schützt man am besten, indem man sie nicht verlangt."
      },
      {
        "title": "Zum Prüfen,",
        "dim": "nicht zum Glauben.",
        "text": "Der Code auf deinem Gerät ist öffentlich, die Versionen der Website sind signiert und die wichtigsten Eigenschaften sind bewiesen. Wir verlangen kein Vertrauen: Wir geben dir die Werkzeuge zum Prüfen."
      },
      {
        "title": "Ehrlich",
        "dim": "bei den Grenzen.",
        "text": "Wir schreiben klar, was der Server noch sieht und wovor Palacan dich nicht schützen kann. Ein Sicherheitsversprechen ohne Grenzen ist kein ernsthaftes Versprechen."
      },
      {
        "title": "Wachsend,",
        "dim": "in aller Offenheit.",
        "text": "Palacan verändert sich ständig, und jede Änderung am öffentlichen Code lässt sich auf GitHub verfolgen. Sicherheitsmeldungen sind willkommen und bekommen immer eine Antwort."
      }
    ],
    "close": {
      "title": "Probier es aus.",
      "dim": "Und dann, wenn du willst, prüf es."
    }
  },  // [palacan-dic11] Chi siamo
  ecosystem: {
    title: 'Sprich mit wem du willst.',
    glow: 'Niemand hört mit.',
    intro: 'Nachrichten, Gruppen, Sprach- und Videoanrufe. Alles auf deinem Gerät verschlüsselt, für dich und für dein Unternehmen.',
    forYou: 'Für dich',
    forCompany: 'Für dein Unternehmen',
    name: {
      title: 'Keine Nummer.', dim: 'Nur ein Name.',
      text: 'Du registrierst dich mit Benutzername und Passwort. Keine E-Mail, keine Telefonnummer: Nichts in deinem Konto führt zu dir.',
      label: 'BENUTZERNAME', example: 'maya.nord', crossed: ['E-Mail', 'Telefon', 'Ausweis'],
    },
    chats: {
      title: 'Chats und Gruppen,', dim: 'die der Server nicht kennt.',
      text: 'Deine App erstellt sie, nicht der Server: Er weiß weder, wer dabei ist, noch wie sie heißen. Reaktionen, selbstlöschende Nachrichten, und Gesendetes kannst du löschen.',
      bubbles: ['Heute Abend bei mir? Ich bringe Wein mit', 'Bin dabei. Um 20 Uhr'], timer: 'Nachrichten verschwinden nach 1 Stunde',
    },
    calls: {
      title: 'Anrufe und Video,', dim: 'nur zwischen euch.',
      text: 'Sprache und Video werden zwischen den Geräten verschlüsselt und nie gespeichert. Anrufe laufen immer über ein Relay, so sieht die andere Person deine IP-Adresse nicht.',
      who: 'Leo', status: '02:14 · verschlüsselt', mute: 'Mikrofon', video: 'Kamera', end: 'Auflegen',
    },
    verify: {
      title: 'Du weißt immer,', dim: 'mit wem du sprichst.',
      text: 'Vergleiche die Sicherheitsnummer oder scanne den QR-Code. Ein neues Gerät kommt nur hinzu, wenn du es von einem vorhandenen aus bestätigst. Ändert sich ein Schlüssel, hält Palacan an und sagt es dir.',
      label: 'SICHERHEITSNUMMER · DU UND LEO', ok: 'Auf beiden Telefonen gleich: Ihr seid es wirklich.',
    },
    server: {
      title: 'Der Server weiß wenig.', dim: 'Mit Absicht.',
      text: 'Kontakte, Anfragen und Blockierungen bleiben nur auf deinem Gerät. Ein Einladungslink wird geprüft, nicht gespeichert. So sieht der Server einen deiner privaten Chats.',
      rows: ['Chat', 'Mitglieder', 'Name', 'Absender', 'Nachrichten'], encrypted: 'verschlüsselt',
    },
    company: {
      eyebrow: 'FÜR DEIN UNTERNEHMEN',
      title: 'Dein Team, geschützt.', dim: 'Ohne Grauzonen.',
      text: 'Ein eigener Bereich, getrennt von privaten Konten. Mitarbeitende, Abteilungen, Aufgaben, Rollen und Rechte in einem Panel. Räume mit Passwort, die sich archivieren oder sperren lassen, und Teilnehmende, die sich stummschalten lassen.',
      admin: 'Der Admin sieht, wer jede Nachricht gesendet hat. Was darin steht, nicht: Auch er hat die Schlüssel nicht.',
      tip: 'Ein Tipp für Mitarbeitende: Vergleicht nach der ersten Anmeldung eure Sicherheitsnummer mit den Kolleginnen und Kollegen.',
      panel: 'VERTRIEB · ANSICHT DES ADMINS', people: ['Giulia', 'Marco', 'Giulia'], hidden: 'Inhalt nicht sichtbar',
    },
    close: { title: 'Wähle deinen Namen.', text: 'Das dauert eine Minute. Der Rest bleibt zwischen dir und denen, die dich lesen.' },
  },
  faq: {
    title: 'Fragen.',
    dim: 'Klare Antworten.',
    more: 'Keine Antwort gefunden? Alles steht in den',
    groups: [
      { title: 'DATENSCHUTZ', items: [
        { q: 'Kann der Server meine Nachrichten lesen?', a: 'Nein. Nachrichten werden auf deinem Gerät verschlüsselt, und der Server hat keine Schlüssel. Er kann sie auch nicht verändern: Jede Nachricht ist von ihrem Absender signiert, eine Änderung würde auffallen.' },
        { q: 'Warum fragt ihr nicht nach E-Mail oder Telefonnummer?', a: 'Weil sie nicht nötig sind. Daten, die wir nicht sammeln, können weder verloren gehen noch verkauft oder angefordert werden. Benutzername und Passwort reichen.' },
        { q: 'Was weiß der Server über mich?', a: 'Das Minimum für die Zustellung: deinen Benutzernamen, deine Geräte mit ihren öffentlichen Schlüsseln und wann sie verbunden sind. Bei privaten Konten weiß er nicht, mit wem du sprichst, und speichert keine Uhrzeiten.' },
        { q: 'Sind Anrufe verschlüsselt?', a: 'Ja. Sprache und Video werden zwischen den Geräten verschlüsselt und nicht gespeichert. Anrufe laufen immer über ein Relay, so sieht die andere Person deine IP-Adresse nicht.' },
      ] },
      { title: 'KONTO UND GERÄTE', items: [
        { q: 'Ich habe mein Passwort vergessen.', a: 'Nutze den Wiederherstellungscode, den du in den Einstellungen erzeugt hast: Damit wählst du ein neues Passwort, und alle offenen Sitzungen werden beendet. Der Code wird nur einmal angezeigt, bewahre ihn gut auf.' },
        { q: 'Und wenn ich die Passphrase des Backups vergesse?', a: 'Sie lässt sich nicht wiederherstellen: Wir kennen sie nicht. Deine Chats bekommst du aber von einem Gerät zurück, das deine Schlüssel schon hat.' },
        { q: 'Kann ich Palacan auf mehreren Geräten nutzen?', a: 'Ja. Ein neues Gerät muss von einem vorhandenen aus bestätigt werden, und in den Einstellungen kannst du jedes Gerät jederzeit entfernen.' },
        { q: 'Woher weiß ich, dass ich mit der richtigen Person spreche?', a: 'Vergleiche die Sicherheitsnummer oder scanne den QR-Code des Kontakts. Ändert sich sein Schlüssel nach der Überprüfung, warnt dich Palacan und sperrt Nachrichten und Anrufe, bis du nachsiehst.' },
      ] },
      { title: 'UNTERNEHMEN', items: [
        { q: 'Kann der Admin die Nachrichten der Mitarbeitenden lesen?', a: 'Nein. Er sieht, wer jede Nachricht gesendet hat, aber nicht, was darin steht: Die Schlüssel bleiben auf den Geräten der Mitarbeitenden.' },
        { q: 'Was sollte ich nach meiner ersten Anmeldung als Mitarbeitende(r) tun?', a: 'Wähle ein eigenes Passwort und vergleiche dann die Sicherheitsnummer mit deinen Kolleginnen und Kollegen: Das erste Passwort hat der Admin gewählt.' },
      ] },
      { title: 'DAS PROJEKT', items: [
        { q: 'Ist Palacan kostenlos?', a: 'Ja, private Konten sind kostenlos.' },
        { q: 'Wie prüfe ich, dass die Website den öffentlichen Code ausführt?', a: 'Mit der Browser-Erweiterung Palacan Verifica, die bei jedem Öffnen jede Datei der Website prüft. Oder von Hand, mit der Anleitung in den Dokumenten.' },
        { q: 'Was ist Post-Quanten-Schutz?', a: 'Eine zweite Verschlüsselung (ML-KEM-768) um jeden Chat-Schlüssel, die auch den Quantencomputern von morgen standhalten soll. Um eine Nachricht zu lesen, müsste man beide brechen.' },
      ] },
    ],
  },
};

export const TESTI_SCENE = { en, it, fr, es, de };

/** Testi delle pagine a scene nella lingua scelta (inglese se la lingua non c'e'). */
export function useTestiScene() {
  const { i18n } = useTranslation();
  const lingua = String((i18n && (i18n.resolvedLanguage || i18n.language)) || 'en').split('-')[0];
  return TESTI_SCENE[lingua] || TESTI_SCENE.en;
}
