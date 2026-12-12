const WORKER_BASE_URL = 'https://iqlab.arpus.workers.dev';
const STORAGE_KEY = 'iqlab_v1_state';
const MAX_SQL_LEN = 600;
const MAX_CODE_LEN = 1400;

const SCHEMA_DEFAULT = {
  tables: {
    Employer: {
      cols: ['Id', 'Nom', 'Prenom', 'Age', 'Salaire', 'Ville', 'Code_postal', 'Ref'],
      types: { Id: 'INT', Nom: 'VARCHAR', Prenom: 'VARCHAR', Age: 'INT', Salaire: 'FLOAT', Ville: 'VARCHAR', Code_postal: 'VARCHAR', Ref: 'VARCHAR' },
      pk: 'Id',
      fk: { Ref: 'Agence.Ref' },
      rows: [
        { Id: 1, Nom: 'Gauthier', Prenom: 'Nelly', Age: 41, Salaire: 1650.99, Ville: 'Cergy', Code_postal: '95200', Ref: 'LIL01' },
        { Id: 2, Nom: 'Dupont', Prenom: 'Eric', Age: 52, Salaire: 1875.78, Ville: 'Nice', Code_postal: null, Ref: 'HAV01' },
        { Id: 3, Nom: 'Perez', Prenom: 'Frederic', Age: 27, Salaire: 1200.89, Ville: 'Nice', Code_postal: '06120', Ref: 'LIL02' },
        { Id: 4, Nom: 'Coquet', Prenom: 'Alex', Age: 41, Salaire: 1700.92, Ville: 'Lille', Code_postal: null, Ref: 'LIL01' }
      ]
    },
    Achat: {
      cols: ['id', 'client', 'tarif', 'date'],
      types: { id: 'INT', client: 'VARCHAR', tarif: 'FLOAT', date: 'DATE' },
      pk: 'id',
      fk: {},
      rows: [
        { id: 1, client: 'Pierre', tarif: 102, date: '2012-10-23' },
        { id: 2, client: 'Simon', tarif: 47, date: '2012-10-27' },
        { id: 3, client: 'Marie', tarif: 18, date: '2012-11-05' },
        { id: 4, client: 'Marie', tarif: 20, date: '2012-11-14' },
        { id: 5, client: 'Pierre', tarif: 160, date: '2012-12-03' }
      ]
    },
    Agence: {
      cols: ['Ref', 'Localite', 'Region'],
      types: { Ref: 'VARCHAR', Localite: 'VARCHAR', Region: 'VARCHAR' },
      pk: 'Ref',
      fk: {},
      rows: [
        { Ref: 'LIL01', Localite: 'Lille', Region: 'Hauts-de-France' },
        { Ref: 'LIL02', Localite: 'Lille', Region: 'Hauts-de-France' },
        { Ref: 'HAV01', Localite: 'Le Havre', Region: 'Normandie' }
      ]
    },
    Utilisateur: {
      cols: ['Id', 'Nom', 'Prenom', 'Email', 'Age', 'Pays', 'Ville', 'Code_postal'],
      types: { Id: 'INT', Nom: 'VARCHAR', Prenom: 'VARCHAR', Email: 'VARCHAR', Age: 'INT', Pays: 'VARCHAR', Ville: 'VARCHAR', Code_postal: 'VARCHAR' },
      pk: 'Id',
      fk: {},
      rows: [
        { Id: 1, Nom: 'Martin', Prenom: 'Lea', Email: 'lea@exemple.fr', Age: 29, Pays: 'France', Ville: 'Lyon', Code_postal: '69001' },
        { Id: 2, Nom: 'Bernard', Prenom: 'Lucas', Email: 'lucas@exemple.fr', Age: 34, Pays: 'France', Ville: 'Paris', Code_postal: '75010' }
      ]
    }
  }
};

const SQL_TEMPLATES = [
  {
    id: 'sql_1',
    concept: 'SELECT',
    diff: 'Débutant',
    xp: 20,
    startVerb: 'SELECT',
    prompt: 'Afficher toutes les colonnes et toutes les lignes de la table Employer.',
    hint: 'Utilise SELECT * suivi de FROM Employer;',
    requiredTokens: ['SELECT', '*', 'FROM', 'EMPLOYER'],
    solutions: ['SELECT * FROM Employer;'],
    explanation: 'SELECT * sélectionne toutes les colonnes de la table cible.'
  },
  {
    id: 'sql_2',
    concept: 'WHERE',
    diff: 'Débutant',
    xp: 25,
    startVerb: 'SELECT',
    prompt: 'Afficher le nom, le prénom et le salaire des employés habitant à Nice.',
    hint: "Filtre avec WHERE Ville = 'Nice'.",
    requiredTokens: ['SELECT', 'NOM', 'PRENOM', 'SALAIRE', 'FROM', 'EMPLOYER', 'WHERE', 'VILLE', 'NICE'],
    solutions: ["SELECT Nom, Prenom, Salaire FROM Employer WHERE Ville = 'Nice';"],
    explanation: 'La clause WHERE filtre les lignes selon une condition sur la colonne Ville.'
  },
  {
    id: 'sql_3',
    concept: 'ORDER BY',
    diff: 'Débutant',
    xp: 25,
    startVerb: 'SELECT',
    prompt: 'Afficher tous les employés triés par salaire décroissant.',
    hint: 'Utilise ORDER BY Salaire DESC.',
    requiredTokens: ['SELECT', 'FROM', 'EMPLOYER', 'ORDER BY', 'SALAIRE', 'DESC'],
    solutions: ['SELECT * FROM Employer ORDER BY Salaire DESC;'],
    explanation: 'ORDER BY Salaire DESC trie du plus grand salaire au plus petit.'
  },
  {
    id: 'sql_4',
    concept: 'Agrégation',
    diff: 'Intermédiaire',
    xp: 30,
    startVerb: 'SELECT',
    prompt: 'Calculer le salaire moyen de tous les employés.',
    hint: 'Utilise la fonction d’agrégation AVG(Salaire).',
    requiredTokens: ['SELECT', 'AVG', 'SALAIRE', 'FROM', 'EMPLOYER'],
    solutions: ['SELECT AVG(Salaire) FROM Employer;'],
    explanation: 'AVG() calcule la moyenne arithmétique d’une colonne numérique.'
  },
  {
    id: 'sql_5',
    concept: 'GROUP BY',
    diff: 'Intermédiaire',
    xp: 35,
    startVerb: 'SELECT',
    prompt: 'Afficher chaque client de la table Achat et le montant total de ses achats.',
    hint: 'Utilise SUM(tarif) avec GROUP BY client.',
    requiredTokens: ['SELECT', 'CLIENT', 'SUM', 'TARIF', 'FROM', 'ACHAT', 'GROUP BY', 'CLIENT'],
    solutions: ['SELECT client, SUM(tarif) FROM Achat GROUP BY client;'],
    explanation: 'GROUP BY regroupe les lignes par client avant d’appliquer SUM(tarif).'
  },
  {
    id: 'sql_6',
    concept: 'GROUP BY',
    diff: 'Expert',
    xp: 45,
    startVerb: 'SELECT',
    prompt: 'Afficher la ville et le salaire moyen des employés par ville, uniquement pour les villes où le salaire moyen dépasse 1500, triés par salaire moyen décroissant.',
    hint: 'Combine GROUP BY Ville, HAVING AVG(Salaire) > 1500 et ORDER BY AVG(Salaire) DESC.',
    requiredTokens: ['SELECT', 'VILLE', 'AVG', 'SALAIRE', 'FROM', 'EMPLOYER', 'GROUP BY', 'VILLE', 'HAVING', '1500', 'ORDER BY', 'DESC'],
    solutions: ['SELECT Ville, AVG(Salaire) AS salaire_moyen FROM Employer GROUP BY Ville HAVING AVG(Salaire) > 1500 ORDER BY salaire_moyen DESC;'],
    explanation: 'HAVING filtre les groupes créés par GROUP BY après calcul des agrégats.'
  },
  {
    id: 'sql_7',
    concept: 'JOIN',
    diff: 'Intermédiaire',
    xp: 35,
    startVerb: 'SELECT',
    prompt: 'Afficher le nom de chaque employé ainsi que la localité de son agence (jointure entre Employer et Agence).',
    hint: 'Relie Employer.Ref et Agence.Ref avec INNER JOIN Agence ON Employer.Ref = Agence.Ref.',
    requiredTokens: ['SELECT', 'NOM', 'LOCALITE', 'FROM', 'EMPLOYER', 'JOIN', 'AGENCE', 'ON', 'REF'],
    solutions: ['SELECT Employer.Nom, Agence.Localite FROM Employer INNER JOIN Agence ON Employer.Ref = Agence.Ref;'],
    explanation: 'INNER JOIN associe chaque employé à son agence via la clé étrangère Ref.'
  },
  {
    id: 'sql_8',
    concept: 'DML',
    diff: 'Débutant',
    xp: 30,
    startVerb: 'UPDATE',
    prompt: 'Augmenter de 100 le salaire de l’employé dont l’Id est 3.',
    hint: 'Utilise UPDATE Employer SET Salaire = Salaire + 100 WHERE Id = 3;',
    requiredTokens: ['UPDATE', 'EMPLOYER', 'SET', 'SALAIRE', 'WHERE', 'ID', '3'],
    solutions: ['UPDATE Employer SET Salaire = Salaire + 100 WHERE Id = 3;'],
    explanation: 'Toujours préciser WHERE dans un UPDATE pour ne modifier que la ligne ciblée.'
  }
];

const DDL_EXERCISES = [
  {
    id: 'ddl_1',
    cat: 'CREATE',
    diff: 'Débutant',
    xp: 30,
    prompt: 'Créer une table Produit avec id (INT PRIMARY KEY), libelle (VARCHAR(100) NOT NULL) et prix (DECIMAL(10,2)).',
    hint: 'CREATE TABLE Produit (id INT PRIMARY KEY, libelle VARCHAR(100) NOT NULL, prix DECIMAL(10,2));',
    tableDesc: 'Nouvelle table Produit à créer dans la base.',
    cols: ['Colonne', 'Type', 'Contrainte'],
    beforeRows: [{ Colonne: '(aucune)', Type: '—', Contrainte: 'Table inexistante' }],
    afterRows: [
      { Colonne: 'id', Type: 'INT', Contrainte: 'PRIMARY KEY' },
      { Colonne: 'libelle', Type: 'VARCHAR(100)', Contrainte: 'NOT NULL' },
      { Colonne: 'prix', Type: 'DECIMAL(10,2)', Contrainte: 'NULL' }
    ],
    requiredTokens: ['CREATE TABLE', 'PRODUIT', 'ID', 'INT', 'PRIMARY KEY', 'LIBELLE', 'VARCHAR', 'PRIX'],
    solution: 'CREATE TABLE Produit (\n  id INT PRIMARY KEY,\n  libelle VARCHAR(100) NOT NULL,\n  prix DECIMAL(10,2)\n);',
    explanation: 'CREATE TABLE définit le schéma de la table, les types de colonnes et la clé primaire.'
  },
  {
    id: 'ddl_2',
    cat: 'ALTER',
    diff: 'Intermédiaire',
    xp: 35,
    prompt: 'Ajouter une colonne email de type VARCHAR(120) à la table Employer.',
    hint: 'Utilise ALTER TABLE Employer ADD COLUMN email VARCHAR(120);',
    tableDesc: 'Modification structurelle de la table Employer.',
    cols: ['Colonne', 'Type', 'Clé'],
    beforeRows: [
      { Colonne: 'Id', Type: 'INT', Clé: 'PRIMARY KEY' },
      { Colonne: 'Nom', Type: 'VARCHAR', Clé: '' },
      { Colonne: 'Salaire', Type: 'FLOAT', Clé: '' }
    ],
    afterRows: [
      { Colonne: 'Id', Type: 'INT', Clé: 'PRIMARY KEY' },
      { Colonne: 'Nom', Type: 'VARCHAR', Clé: '' },
      { Colonne: 'Salaire', Type: 'FLOAT', Clé: '' },
      { Colonne: 'email', Type: 'VARCHAR(120)', Clé: '' }
    ],
    requiredTokens: ['ALTER TABLE', 'EMPLOYER', 'ADD', 'EMAIL', 'VARCHAR'],
    solution: 'ALTER TABLE Employer ADD COLUMN email VARCHAR(120);',
    explanation: 'ALTER TABLE ... ADD COLUMN permet d’ajouter un attribut sans perdre les données existantes.'
  },
  {
    id: 'ddl_3',
    cat: 'UPDATE',
    diff: 'Débutant',
    xp: 25,
    prompt: "Mettre à jour le Code_postal de l'employé Eric Dupont (Id = 2) avec la valeur '76600'.",
    hint: "UPDATE Employer SET Code_postal = '76600' WHERE Id = 2;",
    tableDesc: 'Table Employer — Ligne Id = 2',
    cols: ['Id', 'Nom', 'Ville', 'Code_postal'],
    beforeRows: [{ Id: 2, Nom: 'Dupont', Ville: 'Nice', Code_postal: 'NULL' }],
    afterRows: [{ Id: 2, Nom: 'Dupont', Ville: 'Nice', Code_postal: "'76600'" }],
    requiredTokens: ['UPDATE', 'EMPLOYER', 'SET', 'CODE_POSTAL', '76600', 'WHERE', 'ID', '2'],
    solution: "UPDATE Employer SET Code_postal = '76600' WHERE Id = 2;",
    explanation: 'La clause WHERE Id = 2 garantit que seul Eric Dupont est mis à jour.'
  }
];

const MODEL_SCENARIOS = [
  {
    id: 'sc_biblio',
    title: '📚 Bibliothèque (Auteur & Livre)',
    theme: 'Bibliothèque',
    brief: 'Un auteur peut écrire plusieurs livres (1,N). Chaque livre est écrit par un seul auteur (1,1).',
    mcd: {
      entities: [
        { name: 'AUTEUR', attrs: ['id_auteur', 'nom_auteur', 'nationalite'] },
        { name: 'LIVRE', attrs: ['id_livre', 'titre', 'annee_pub'] }
      ],
      relation: { name: 'ÉCRIRE', card1: '1,N', card2: '1,1' }
    },
    step1Questions: [
      {
        q: 'Dans quelle table doit migrer la clé étrangère (#id_auteur) ?',
        options: ['Dans la table LIVRE (côté 1,1)', 'Dans la table AUTEUR (côté 1,N)', 'Dans une table de jointure'],
        answer: 0
      },
      {
        q: 'Quelle est la clé primaire de la table LIVRE ?',
        options: ['titre', 'id_livre', 'id_auteur'],
        answer: 1
      }
    ],
    mldHint: 'AUTEUR(id_auteur, nom_auteur, nationalite) — LIVRE(id_livre, titre, annee_pub, #id_auteur)',
    sqlStarter: 'CREATE TABLE Auteur (\n  id_auteur INT PRIMARY KEY,\n  nom_auteur VARCHAR(100) NOT NULL\n);\n\nCREATE TABLE Livre (\n  id_livre INT PRIMARY KEY,\n  titre VARCHAR(150) NOT NULL,\n  id_auteur INT,\n  FOREIGN KEY (id_auteur) REFERENCES Auteur(id_auteur)\n);'
  },
  {
    id: 'sc_commerce',
    title: '🛒 E-Commerce (Client & Commande)',
    theme: 'E-Commerce',
    brief: 'Un client passe zéro ou plusieurs commandes (0,N). Une commande appartient à un unique client (1,1).',
    mcd: {
      entities: [
        { name: 'CLIENT', attrs: ['id_client', 'nom', 'email'] },
        { name: 'COMMANDE', attrs: ['id_cmd', 'date_cmd', 'total'] }
      ],
      relation: { name: 'PASSER', card1: '0,N', card2: '1,1' }
    },
    step1Questions: [
      {
        q: 'Où se place la clé étrangère #id_client ?',
        options: ['Dans COMMANDE', 'Dans CLIENT', 'Nulle part'],
        answer: 0
      },
      {
        q: 'La clé étrangère #id_client peut-elle être NULL si la cardinalité côté COMMANDE est (1,1) ?',
        options: ['Non (NOT NULL)', 'Oui toujours'],
        answer: 0
      }
    ],
    mldHint: 'CLIENT(id_client, nom, email) — COMMANDE(id_cmd, date_cmd, total, #id_client)',
    sqlStarter: 'CREATE TABLE Client (\n  id_client INT PRIMARY KEY,\n  nom VARCHAR(80),\n  email VARCHAR(120)\n);'
  }
];

const BADGES = [
  { id: 'mcd_pro', name: 'Analyste MCD', desc: 'Valider les cardinalités MCD' },
  { id: 'mld_architect', name: 'Architecte MLD', desc: 'Construire un schéma MLD relationnel' },
  { id: 'ddl_builder', name: 'Bâtisseur SQL', desc: 'Générer les tables CREATE TABLE' },
  { id: 'polyglot_dev', name: 'Développeur Polyvalent', desc: 'Réussir un exercice de code' }
];

const COURSE_LESSONS = [
  {
    domain: 'SQL',
    domainLabel: '⚡ SQL & BDD',
    level: 'Débutant',
    title: 'Les bases du SELECT, WHERE et ORDER BY',
    summary: 'Interroger une table relationnelle, filtrer les enregistrements et trier les résultats.',
    points: [
      'SELECT choisit les colonnes à afficher (* pour toutes).',
      'WHERE filtre les lignes avant affichage (=, >, <, LIKE, IN, IS NULL).',
      'ORDER BY trie le résultat en ASC (croissant) ou DESC (décroissant).'
    ],
    codeExample: "SELECT Nom, Salaire\nFROM Employer\nWHERE Ville = 'Nice'\nORDER BY Salaire DESC;"
  },
  {
    domain: 'SQL',
    domainLabel: '⚡ SQL & BDD',
    level: 'Intermédiaire',
    title: 'Jointures (INNER JOIN) et Agrégations (GROUP BY)',
    summary: 'Relier plusieurs tables par clé étrangère et calculer des statistiques par groupe.',
    points: [
      'INNER JOIN relie deux tables sur leur clé primaire / étrangère.',
      'GROUP BY regroupe les lignes identiques pour appliquer COUNT, SUM, AVG.',
      'HAVING filtre les groupes après le calcul d’agrégation.'
    ],
    codeExample: 'SELECT Ville, AVG(Salaire) AS moy\nFROM Employer\nGROUP BY Ville\nHAVING AVG(Salaire) > 1500;'
  },
  {
    domain: 'CPP',
    domainLabel: '⚙️ C++ POO',
    level: 'Débutant',
    title: 'Classes, Encapsulation et Constructeurs',
    summary: 'Structurer ses objets C++ avec attributs privés et méthodes publiques.',
    points: [
      'private: protège les données membres contre les accès directs.',
      'public: expose les constructeurs, getters et méthodes.',
      'Le constructeur initialise les attributs dès l’instanciation.'
    ],
    codeExample: 'class Capteur {\nprivate:\n  double valeur;\npublic:\n  Capteur(double v) : valeur(v) {}\n  double lire() const { return valeur; }\n};'
  },
  {
    domain: 'MICROPYTHON',
    domainLabel: '🔌 MicroPython',
    level: 'Débutant',
    title: 'Piloter les broches GPIO et PWM sur ESP32',
    summary: 'Contrôler une LED, un bouton ou un servomoteur avec le module machine.',
    points: [
      'Pin(num, Pin.OUT) configure une sortie numérique.',
      'PWM(Pin(num), freq=1000) génère un signal modulé.',
      'time.sleep_ms() gère les temporisations.'
    ],
    codeExample: 'from machine import Pin\nimport time\nled = Pin(2, Pin.OUT)\nled.value(1)\ntime.sleep_ms(500)\nled.value(0)'
  },
  {
    domain: 'PYTHON',
    domainLabel: '🐍 Python',
    level: 'Débutant',
    title: 'Listes, dictionnaires et fonctions propres',
    summary: 'Manipuler les structures de données natives de Python de manière idiomatique.',
    points: [
      'Utilise def nom(params): avec annotations de type si utile.',
      'Les compréhensions de listes condensent filtrage et transformation.',
      'Les dictionnaires associent clés uniques et valeurs.'
    ],
    codeExample: 'def filtrer_positifs(notes: list[float]) -> list[float]:\n    return [n for n in notes if n >= 10]'
  },
  {
    domain: 'WEB',
    domainLabel: '🌐 HTML / CSS / JS',
    level: 'Débutant',
    title: 'DOM, événements et Flexbox/Grid',
    summary: 'Rendre une page web interactive et responsive en JavaScript moderne.',
    points: [
      'document.querySelector() sélectionne un élément du DOM.',
      'addEventListener("click", ...) réagit aux actions utilisateur.',
      'Flexbox aligne sur un axe, Grid structure en 2 dimensions.'
    ],
    codeExample: 'const btn = document.querySelector("#themeBtn");\nbtn.addEventListener("click", () => {\n  btn.classList.toggle("dark");\n});'
  },
  {
    domain: 'PHPAJAX',
    domainLabel: '🐘 PHP / AJAX',
    level: 'Intermédiaire',
    title: 'Endpoint JSON en PHP et appel Fetch API',
    summary: 'Échanger des données asynchrones entre le navigateur et un serveur PHP.',
    points: [
      'header("Content-Type: application/json") indique une réponse JSON.',
      'json_encode() convertit un tableau associatif PHP en JSON.',
      'fetch() côté JS récupère la réponse sans recharger la page.'
    ],
    codeExample: '<?php\nheader("Content-Type: application/json");\necho json_encode(["status" => "ok", "count" => 4]);'
  },
  {
    domain: 'FLASK',
    domainLabel: '🌶️ Flask / Jinja2',
    level: 'Intermédiaire',
    title: 'Routes Python Flask et templates Jinja2',
    summary: 'Créer une application web ou API REST légère en Python.',
    points: [
      '@app.route("/...") associe une URL à une fonction Python.',
      'render_template("page.html", items=...) injecte des variables dans Jinja2.',
      'jsonify() renvoie une réponse JSON propre.'
    ],
    codeExample: '@app.route("/api/ping")\ndef ping():\n    return jsonify({"ok": True})'
  }
];

const CODE_DOMAINS = {
  CPP: { label: '⚙️ C++ POO', desc: 'Programmation Orientée Objet en C++ : classes, constructeurs, const-correctness et héritage.' },
  MICROPYTHON: { label: '🔌 MicroPython', desc: 'Programmation embarquée sur ESP32 / Raspberry Pi Pico avec le module machine.' },
  PYTHON: { label: '🐍 Python', desc: 'Algorithmique, structures de données, fonctions et compréhensions en Python 3.' },
  WEB: { label: '🌐 HTML / CSS / JS', desc: 'Manipulation du DOM, événements, Flexbox/Grid et JavaScript ES6+.' },
  PHPAJAX: { label: '🐘 PHP / AJAX', desc: 'Scripts serveur PHP, requêtes préparées PDO et échanges JSON asynchrones via fetch().' },
  FLASK: { label: '🌶️ Flask / Jinja2', desc: 'Micro-framework Python Flask : routes, requêtes JSON et gabarits Jinja2.' }
};

const CODE_TEMPLATES = [
  {
    id: 'cpp_1',
    domain: 'CPP',
    diff: 'Débutant',
    xp: 25,
    prompt: 'Écrire une classe C++ nommée Rectangle avec deux attributs privés largeur et hauteur (double), un constructeur et une méthode aire() qui retourne largeur * hauteur.',
    hint: 'Utilise class Rectangle { private: double largeur, hauteur; public: ... };',
    requiredTokens: ['CLASS', 'RECTANGLE', 'PRIVATE', 'PUBLIC', 'AIRE', 'RETURN'],
    solution: 'class Rectangle {\nprivate:\n  double largeur;\n  double hauteur;\npublic:\n  Rectangle(double l, double h) : largeur(l), hauteur(h) {}\n  double aire() const { return largeur * hauteur; }\n};',
    memo: 'class Nom {\nprivate:\n  type attr;\npublic:\n  Nom(type a) : attr(a) {}\n};',
    explanation: 'L’encapsulation protège les attributs en private et expose l’interface en public.'
  },
  {
    id: 'mpy_1',
    domain: 'MICROPYTHON',
    diff: 'Débutant',
    xp: 25,
    prompt: 'En MicroPython, importer Pin depuis machine, configurer la broche 2 en sortie (Pin.OUT) et allumer la LED avec .value(1).',
    hint: 'from machine import Pin puis led = Pin(2, Pin.OUT) et led.value(1).',
    requiredTokens: ['FROM MACHINE IMPORT PIN', 'PIN(2', 'PIN.OUT', 'VALUE(1)'],
    solution: 'from machine import Pin\n\nled = Pin(2, Pin.OUT)\nled.value(1)',
    memo: 'from machine import Pin, PWM, ADC\np = Pin(2, Pin.OUT)',
    explanation: 'Pin(2, Pin.OUT) initialise la broche GPIO2 en sortie numérique.'
  },
  {
    id: 'py_1',
    domain: 'PYTHON',
    diff: 'Débutant',
    xp: 25,
    prompt: 'Écrire une fonction Python moyenne(liste) qui retourne la moyenne des nombres d’une liste (ou 0 si elle est vide).',
    hint: 'Utilise def moyenne(liste): avec sum(liste) / len(liste).',
    requiredTokens: ['DEF', 'MOYENNE', 'SUM', 'LEN', 'RETURN'],
    solution: 'def moyenne(liste):\n    if not liste:\n        return 0\n    return sum(liste) / len(liste)',
    memo: 'def ma_fonction(items):\n    return sum(items) / len(items)',
    explanation: 'Tester if not liste évite une division par zéro (ZeroDivisionError).'
  },
  {
    id: 'web_1',
    domain: 'WEB',
    diff: 'Débutant',
    xp: 25,
    prompt: 'En JavaScript, sélectionner le bouton #themeBtn avec document.querySelector et ajouter un écouteur click qui bascule la classe "dark" sur document.body.',
    hint: 'Utilise addEventListener("click", () => document.body.classList.toggle("dark")).',
    requiredTokens: ['QUERYSELECTOR', 'ADDEVENTLISTENER', 'CLICK', 'CLASSLIST.TOGGLE'],
    solution: 'const btn = document.querySelector("#themeBtn");\nbtn.addEventListener("click", () => {\n  document.body.classList.toggle("dark");\n});',
    memo: 'el.addEventListener("click", () => el.classList.toggle("active"));',
    explanation: 'classList.toggle() ajoute la classe si absente et la retire si présente.'
  },
  {
    id: 'php_1',
    domain: 'PHPAJAX',
    diff: 'Intermédiaire',
    xp: 30,
    prompt: 'Écrire un script PHP qui définit l’en-tête Content-Type: application/json et affiche avec echo json_encode un tableau contenant "ok" => true.',
    hint: 'Utilise header("Content-Type: application/json"); et echo json_encode(["ok" => true]);',
    requiredTokens: ['<?PHP', 'HEADER', 'APPLICATION/JSON', 'JSON_ENCODE'],
    solution: '<?php\nheader("Content-Type: application/json");\necho json_encode(["ok" => true]);',
    memo: 'header("Content-Type: application/json");\necho json_encode($data);',
    explanation: 'L’en-tête Content-Type permet à fetch().json() d’interpréter correctement la réponse.'
  },
  {
    id: 'flask_1',
    domain: 'FLASK',
    diff: 'Intermédiaire',
    xp: 30,
    prompt: 'Créer une route Flask @app.route("/api/status") qui retourne jsonify({"service": "ok"}).',
    hint: 'Décore une fonction def status(): avec @app.route("/api/status") et return jsonify(...).',
    requiredTokens: ['@APP.ROUTE', '/API/STATUS', 'DEF', 'RETURN', 'JSONIFY'],
    solution: '@app.route("/api/status")\ndef status():\n    return jsonify({"service": "ok"})',
    memo: 'from flask import Flask, jsonify\n@app.route("/api/test")\ndef test():\n    return jsonify({"ok": True})',
    explanation: 'jsonify() sérialise le dictionnaire Python en réponse HTTP JSON.'
  }
];

const SQL_KEYWORDS = [
  'SELECT', 'DISTINCT', '*', 'FROM', 'WHERE', 'AND', 'OR', 'BETWEEN',
  'IN', 'LIKE', 'IS NOT NULL', 'ORDER BY', 'ASC', 'DESC', 'LIMIT',
  'COUNT', 'AVG', 'SUM', 'GROUP BY', 'HAVING', 'JOIN', 'ON',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM'
];

const DDL_KEYWORDS = [
  'CREATE TABLE', 'INT', 'VARCHAR(100)', 'DECIMAL(10,2)', 'DATE',
  'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'NOT NULL', 'UNIQUE',
  'ALTER TABLE', 'ADD COLUMN', 'MODIFY COLUMN', 'DROP COLUMN',
  'UPDATE', 'SET', 'WHERE'
];

const CODE_KEYWORDS_BY_DOMAIN = {
  CPP: ['class', 'public:', 'private:', 'protected:', 'virtual', 'override', 'const', 'std::cout', 'std::vector', 'return 0;'],
  MICROPYTHON: ['from machine import Pin, PWM, ADC', 'import time', 'Pin(2, Pin.OUT)', '.value(1)', '.duty_u16()', 'while True:', 'time.sleep_ms(200)'],
  PYTHON: ['def ', 'return ', 'for ', 'in ', 'if ', 'elif ', 'else:', 'len(', 'sum(', '[x for x in '],
  WEB: ['document.querySelector(', 'addEventListener(', 'classList.toggle(', 'fetch(', 'async ', 'await ', 'display: flex;'],
  PHPAJAX: ['<?php', 'header("Content-Type: application/json");', 'json_encode(', '$_GET', '$_POST', 'fetch("api.php")'],
  FLASK: ['@app.route("/api/', 'methods=["GET", "POST"]', 'request.get_json()', 'jsonify(', 'render_template(']
};

const FONT_STYLES = {
  sans: {
    label: 'Moderne (Sans)',
    sans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '400',
    style: 'normal',
    letterSpacing: '0em',
    lineHeight: '1.5'
  },
  mono: {
    label: 'Code & Technique (Mono)',
    sans: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '400',
    style: 'normal',
    letterSpacing: '-0.01em',
    lineHeight: '1.55'
  },
  serif: {
    label: 'Éditorial (Serif)',
    sans: 'Georgia, Cambria, "Times New Roman", Times, serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '400',
    style: 'normal',
    letterSpacing: '0em',
    lineHeight: '1.58'
  },
  rounded: {
    label: 'Doux & Arrondi',
    sans: '"Nunito", "Quicksand", "Trebuchet MS", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '500',
    style: 'normal',
    letterSpacing: '0.01em',
    lineHeight: '1.55'
  },
  slab: {
    label: 'Atelier Slab',
    sans: '"Rockwell", "Roboto Slab", Georgia, serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '500',
    style: 'normal',
    letterSpacing: '0em',
    lineHeight: '1.52'
  },
  display: {
    label: 'Impact & Titres',
    sans: '"Arial Black", "Impact", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    weight: '700',
    style: 'normal',
    letterSpacing: '0.015em',
    lineHeight: '1.45'
  }
};

const FONT_COLOR_PATTERNS = [
  {
    id: 'auto',
    label: 'Auto (Thème actif)',
    swatches: ['#38bdf8', '#c084fc', '#fbbf24'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      ['--tx', '--tx2', '--sky', '--ind', '--ok', '--warn', '--tok-kw', '--tok-str', '--tok-num']
        .forEach(v => root.style.removeProperty(v));
    }
  },
  {
    id: 'contrast',
    label: 'Contraste Max (Blanc / Or)',
    swatches: ['#ffffff', '#fde047', '#38bdf8'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#ffffff');
      root.style.setProperty('--tx2', '#e2e8f0');
      root.style.setProperty('--sky', '#fde047');
      root.style.setProperty('--tok-kw', '#fde047');
      root.style.setProperty('--tok-str', '#4ade80');
      root.style.setProperty('--tok-num', '#38bdf8');
    }
  },
  {
    id: 'aurora',
    label: 'Aurore Menthe & Glacier',
    swatches: ['#5eead4', '#7dd3fc'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#ecfeff');
      root.style.setProperty('--tx2', '#99f6e4');
      root.style.setProperty('--sky', '#5eead4');
      root.style.setProperty('--ind', '#7dd3fc');
      root.style.setProperty('--tok-kw', '#5eead4');
      root.style.setProperty('--tok-str', '#7dd3fc');
      root.style.setProperty('--tok-num', '#fde68a');
    }
  },
  {
    id: 'sunset',
    label: 'Coucher Soleil (Corail / Ambre)',
    swatches: ['#fb7185', '#fbbf24', '#f472b6'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#fff1f2');
      root.style.setProperty('--tx2', '#fecdd3');
      root.style.setProperty('--sky', '#fb7185');
      root.style.setProperty('--ind', '#fbbf24');
      root.style.setProperty('--tok-kw', '#fb7185');
      root.style.setProperty('--tok-str', '#fbbf24');
      root.style.setProperty('--tok-num', '#f472b6');
    }
  },
  {
    id: 'cyber',
    label: 'Néon Cyber (Cyan / Magenta)',
    swatches: ['#22d3ee', '#e879f9'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#f0f9ff');
      root.style.setProperty('--tx2', '#bae6fd');
      root.style.setProperty('--sky', '#22d3ee');
      root.style.setProperty('--ind', '#e879f9');
      root.style.setProperty('--tok-kw', '#22d3ee');
      root.style.setProperty('--tok-str', '#e879f9');
      root.style.setProperty('--tok-num', '#facc15');
    }
  },
  {
    id: 'royal',
    label: 'Lavande & Or Royal',
    swatches: ['#c4b5fd', '#facc15'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#faf5ff');
      root.style.setProperty('--tx2', '#e9d5ff');
      root.style.setProperty('--sky', '#c4b5fd');
      root.style.setProperty('--ind', '#facc15');
      root.style.setProperty('--tok-kw', '#c4b5fd');
      root.style.setProperty('--tok-str', '#facc15');
      root.style.setProperty('--tok-num', '#86efac');
    }
  },
  {
    id: 'copper',
    label: 'Terre & Cuivre Brut',
    swatches: ['#fdba74', '#f97316', '#fbbf24'],
    apply: (root) => {
      root.classList.remove('font-pattern-prism');
      root.style.setProperty('--tx', '#ffedd5');
      root.style.setProperty('--tx2', '#fed7aa');
      root.style.setProperty('--sky', '#fb923c');
      root.style.setProperty('--ind', '#fbbf24');
      root.style.setProperty('--tok-kw', '#fb923c');
      root.style.setProperty('--tok-str', '#fde047');
      root.style.setProperty('--tok-num', '#4ade80');
    }
  },
  {
    id: 'prism',
    label: 'Paterne Prisme Dégradé',
    swatches: ['#38bdf8', '#c084fc', '#4ade80', '#fbbf24'],
    apply: (root) => {
      root.classList.add('font-pattern-prism');
      root.style.setProperty('--tx', '#f8fafc');
      root.style.setProperty('--tx2', '#cbd5e1');
      root.style.setProperty('--sky', '#38bdf8');
      root.style.setProperty('--ind', '#c084fc');
      root.style.setProperty('--tok-kw', '#38bdf8');
      root.style.setProperty('--tok-str', '#4ade80');
      root.style.setProperty('--tok-num', '#fbbf24');
    }
  }
];

function cloneSchema(src = SCHEMA_DEFAULT) {
  return JSON.parse(JSON.stringify(src));
}

function createInitialWampState() {
  return {
    running: true,
    activeDb: 'cours_sql',
    activeTable: 'Employer',
    activeTab: 'overview',
    databases: {
      cours_sql: cloneSchema(SCHEMA_DEFAULT),
      tp_entreprise: {
        label: 'TP Entreprise (RH & Ventes)',
        tables: {
          Departement: {
            cols: ['id_dept', 'nom_dept', 'budget'],
            types: { id_dept: 'INT', nom_dept: 'VARCHAR', budget: 'FLOAT' },
            pk: 'id_dept',
            fk: {},
            rows: [
              { id_dept: 10, nom_dept: 'Informatique', budget: 120000 },
              { id_dept: 20, nom_dept: 'Commerce', budget: 95000 },
              { id_dept: 30, nom_dept: 'RH', budget: 60000 }
            ]
          },
          Salarie: {
            cols: ['matricule', 'nom', 'poste', 'salaire', 'id_dept'],
            types: { matricule: 'INT', nom: 'VARCHAR', poste: 'VARCHAR', salaire: 'FLOAT', id_dept: 'INT' },
            pk: 'matricule',
            fk: { id_dept: 'Departement.id_dept' },
            rows: [
              { matricule: 101, nom: 'Moreau', poste: 'Dev Fullstack', salaire: 3400, id_dept: 10 },
              { matricule: 102, nom: 'Leroy', poste: 'Admin BDD', salaire: 3800, id_dept: 10 },
              { matricule: 103, nom: 'Petit', poste: 'Commercial', salaire: 2750, id_dept: 20 }
            ]
          }
        }
      }
    }
  };
}

function defaultState() {
  return {
    xp: 0,
    scoreOk: 0,
    scoreTotal: 0,
    streak: 0,
    solvedIds: [],
    solvedDdlIds: [],
    solvedCodeIds: [],
    badges: [],
    activeTab: 'sql',
    activeCodeDomain: 'CPP',
    courseLevel: 'Débutant',
    courseDomain: 'ALL',
    sidebarCollapsed: false,
    schemaCollapsed: false,
    diff: 'Toutes',
    concept: 'Toutes',
    ddlCat: 'Toutes',
    codeDiff: 'Toutes',
    scenarioId: MODEL_SCENARIOS[0].id,
    modelStep: 1,
    mStep1Answers: {},
    mStep2Text: '',
    mStep3Text: '',
    ui: {
      theme: 'nuit-ardoise',
      scale: 100,
      fontSize: 15,
      fontStyle: 'sans',
      fontItalic: false,
      fontPattern: 'auto',
      fontColor: '',
      fontHue: null,
      examMode: false
    },
    wamp: createInitialWampState()
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      ui: { ...base.ui, ...(parsed.ui || {}) },
      wamp: parsed.wamp && parsed.wamp.databases ? parsed.wamp : createInitialWampState()
    };
  } catch {
    return defaultState();
  }
}

let state = loadState();
let schema = cloneSchema(SCHEMA_DEFAULT);
let customSchemaActive = false;
let currentQ = null;
let currentDdl = null;
let currentCodeQ = null;
let aiAvailable = null;
let aiProviders = { gemini: false, cloudflare: false };
let timerInterval = null;
let timerLeft = 90;
let sqlGenSeq = 0;
let codeGenSeq = 0;

const $ = (id) => document.getElementById(id);

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage indisponible
  }
}

function getLevelInfo(xp) {
  const level = Math.floor(xp / 100) + 1;
  const intoLevel = xp % 100;
  return { level, intoLevel, toNext: 100 - intoLevel };
}

function showAlert(msg) {
  const bar = $('alertBar');
  const txt = $('alertTxt');
  if (!bar || !txt) return;
  txt.textContent = msg;
  bar.classList.remove('hidden');
}

function hideAlert() {
  $('alertBar')?.classList.add('hidden');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightSqlTokens(sql) {
  const safe = escapeHtml(sql);
  const kwPattern = /\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|BETWEEN|IN|LIKE|IS NOT NULL|IS NULL|ORDER BY|ASC|DESC|LIMIT|COUNT|AVG|SUM|MIN|MAX|GROUP BY|HAVING|INNER JOIN|LEFT JOIN|RIGHT JOIN|JOIN|ON|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|CREATE TABLE|ALTER TABLE|ADD COLUMN|MODIFY COLUMN|DROP COLUMN|PRIMARY KEY|FOREIGN KEY|REFERENCES|NOT NULL|UNIQUE|INT|VARCHAR|DECIMAL|FLOAT|DATE)\b/gi;
  return safe
    .replace(/('[^']*')/g, '<span class="tok-str">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
    .replace(kwPattern, (m) => `<span class="tok-kw">${m.toUpperCase()}</span>`);
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function hslToHex(h, s, l) {
  const hue = ((Number(h) % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, Number(s))) / 100;
  const lig = Math.max(0, Math.min(100, Number(l))) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hue < 60) { r1 = c; g1 = x; }
  else if (hue < 120) { r1 = x; g1 = c; }
  else if (hue < 180) { g1 = c; b1 = x; }
  else if (hue < 240) { g1 = x; b1 = c; }
  else if (hue < 300) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

function syncFontPatternButtons() {
  const activeId = state.ui.fontPattern || 'auto';
  document.querySelectorAll('.font-pattern-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.pattern === activeId);
  });
}

function applyCustomFontColor(hexColor, hueDeg = null) {
  const root = document.documentElement;
  const normalized = (hexColor || '').trim();
  if (!normalized) {
    state.ui.fontColor = '';
    if (hueDeg === null) state.ui.fontHue = null;
    root.style.removeProperty('--font-custom-color');
    root.style.removeProperty('--font-custom-muted');
    root.style.removeProperty('--font-custom-accent');
    if ($('fontColorHex')) $('fontColorHex').value = '';
    if ($('fontColorHue') && hueDeg === null) $('fontColorHue').value = '200';
    applyUiSettings();
    saveState();
    return;
  }

  const rgb = hexToRgb(normalized);
  if (!rgb) return;
  const upperHex = normalized.startsWith('#') ? normalized.toUpperCase() : `#${normalized.toUpperCase()}`;
  state.ui.fontColor = upperHex;
  if (typeof hueDeg === 'number' && !Number.isNaN(hueDeg)) {
    state.ui.fontHue = hueDeg;
  }

  const accentHex = hslToHex(((state.ui.fontHue ?? 200) + 45) % 360, 88, 68);
  root.style.setProperty('--font-custom-color', upperHex);
  root.style.setProperty('--font-custom-muted', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.78)`);
  root.style.setProperty('--font-custom-accent', accentHex);

  if ($('fontColorPicker')) $('fontColorPicker').value = upperHex;
  if ($('fontColorHex')) $('fontColorHex').value = upperHex;
  if ($('fontColorHue') && typeof state.ui.fontHue === 'number') {
    $('fontColorHue').value = String(state.ui.fontHue);
  }

  applyUiSettings();
  saveState();
}

function ensureFontCustomizerControls() {
  const modal = $('settingsModal');
  if (!modal) return;
  const modalCard = modal.querySelector('.modal') || modal.querySelector('.modal-card') || modal.firstElementChild;
  if (!modalCard) return;

  let box = $('fontCustomizerBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'fontCustomizerBox';
    box.style.cssText = 'margin-top:12px;padding-top:12px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:10px;';

    const swatchesHtml = FONT_COLOR_PATTERNS.map((p) => {
      const dots = p.swatches
        .map((c) => `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${c};border:1px solid rgba(255,255,255,0.25);"></span>`)
        .join('');
      return `
        <button type="button" class="btn font-pattern-btn" data-pattern="${p.id}" style="justify-content:space-between;font-size:0.78rem;padding:6px 9px;">
          <span>${escapeHtml(p.label)}</span>
          <span style="display:inline-flex;gap:3px;align-items:center;margin-left:6px;">${dots}</span>
        </button>
      `;
    }).join('');

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <strong style="font-size:0.85rem;color:var(--sky);">🎨 Styles &amp; Paternes de Couleurs de Police</strong>
        <select id="fontStyleSel" class="wamp-in" style="max-width:210px;" aria-label="Style de police">
          ${Object.entries(FONT_STYLES).map(([k, v]) => `<option value="${k}">${escapeHtml(v.label)}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;cursor:pointer;">
          <input type="checkbox" id="italicTextChk" class="switch-chk">
          <span>Italique</span>
        </label>
        <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input type="color" id="fontColorPicker" value="#38bdf8" aria-label="Couleur personnalisée de la police" style="width:32px;height:28px;padding:0;border:none;background:none;cursor:pointer;">
          <input type="text" id="fontColorHex" class="wamp-in mono" maxlength="7" placeholder="#38BDF8" aria-label="Code hexadécimal couleur police" style="width:86px;">
          <input type="range" id="fontColorHue" min="0" max="359" step="1" value="200" aria-label="Teinte couleur police" style="width:90px;">
          <button type="button" id="resetFontColorBtn" class="btn" style="padding:4px 8px;font-size:0.74rem;">Réinit.</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;">
        ${swatchesHtml}
      </div>
    `;

    const footerRow = modalCard.querySelector('.flex-bt:last-child');
    if (footerRow) {
      modalCard.insertBefore(box, footerRow);
    } else {
      modalCard.appendChild(box);
    }

    $('fontStyleSel')?.addEventListener('change', (e) => {
      state.ui.fontStyle = e.target.value;
      applyUiSettings();
      saveState();
    });

    $('italicTextChk')?.addEventListener('change', (e) => {
      state.ui.fontItalic = Boolean(e.target.checked);
      applyUiSettings();
      saveState();
    });

    box.querySelectorAll('.font-pattern-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.fontPattern = btn.dataset.pattern || 'auto';
        state.ui.fontColor = '';
        state.ui.fontHue = null;
        if ($('fontColorHex')) $('fontColorHex').value = '';
        applyUiSettings();
        saveState();
      });
    });

    $('fontColorPicker')?.addEventListener('input', (e) => {
      state.ui.fontPattern = 'custom';
      applyCustomFontColor(e.target.value);
    });

    $('fontColorHex')?.addEventListener('change', (e) => {
      const val = e.target.value.trim();
      if (!val) {
        applyCustomFontColor('');
        return;
      }
      const withHash = val.startsWith('#') ? val : `#${val}`;
      if (hexToRgb(withHash)) {
        state.ui.fontPattern = 'custom';
        applyCustomFontColor(withHash);
      }
    });

    $('fontColorHue')?.addEventListener('input', (e) => {
      const hue = Number(e.target.value);
      const hex = hslToHex(hue, 92, 68);
      state.ui.fontPattern = 'custom';
      applyCustomFontColor(hex, hue);
    });

    $('resetFontColorBtn')?.addEventListener('click', () => {
      state.ui.fontPattern = 'auto';
      applyCustomFontColor('');
    });
  }

  if ($('fontStyleSel')) $('fontStyleSel').value = state.ui.fontStyle || 'sans';
  if ($('italicTextChk')) $('italicTextChk').checked = Boolean(state.ui.fontItalic);
  if ($('fontColorHex')) $('fontColorHex').value = state.ui.fontColor || '';
  if ($('fontColorPicker') && state.ui.fontColor) $('fontColorPicker').value = state.ui.fontColor;
  if ($('fontColorHue') && typeof state.ui.fontHue === 'number') $('fontColorHue').value = String(state.ui.fontHue);
  syncFontPatternButtons();
}

function applyUiSettings() {
  const ui = state.ui;
  const root = document.documentElement;
  root.setAttribute('data-theme', ui.theme || 'nuit-ardoise');
  root.style.setProperty('--ui-scale', String((ui.scale || 100) / 100));
  root.style.setProperty('--font-size', `${ui.fontSize || 15}px`);
  root.style.setProperty('--code-size', `${Math.max(12, (ui.fontSize || 15) - 1)}px`);

  const fStyle = FONT_STYLES[ui.fontStyle] || FONT_STYLES.sans;
  root.style.setProperty('--font-sans', fStyle.sans);
  root.style.setProperty('--font-mono', fStyle.mono);
  root.style.setProperty('--ui-font-weight', fStyle.weight);
  root.style.setProperty('--ui-font-style', ui.fontItalic ? 'italic' : fStyle.style);
  root.style.setProperty('--ui-letter-spacing', fStyle.letterSpacing);
  root.style.setProperty('--ui-line-height', fStyle.lineHeight);
  root.classList.toggle('ui-italic-text', Boolean(ui.fontItalic));

  const patternObj = FONT_COLOR_PATTERNS.find((p) => p.id === (ui.fontPattern || 'auto')) || FONT_COLOR_PATTERNS[0];
  patternObj.apply(root);

  if (ui.fontColor && hexToRgb(ui.fontColor)) {
    const rgb = hexToRgb(ui.fontColor);
    root.style.setProperty('--tx', ui.fontColor);
    root.style.setProperty('--tx2', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.78)`);
  }

  if ($('themeSel')) $('themeSel').value = ui.theme || 'nuit-ardoise';
  if ($('scaleRange')) $('scaleRange').value = String(ui.scale || 100);
  if ($('scaleVal')) $('scaleVal').textContent = `${ui.scale || 100}%`;
  if ($('fontRange')) $('fontRange').value = String(ui.fontSize || 15);
  if ($('fontVal')) $('fontVal').textContent = `${ui.fontSize || 15}px`;
  if ($('examChk')) $('examChk').checked = Boolean(ui.examMode);

  ensureFontCustomizerControls();
  syncTimerVisibility();
}

function updateHeaderStats() {
  const info = getLevelInfo(state.xp);
  if ($('lvlDisp')) $('lvlDisp').textContent = String(info.level);
  if ($('xpDisp')) $('xpDisp').textContent = `${state.xp} XP`;
  if ($('scoreDisp')) $('scoreDisp').textContent = `${state.scoreOk} / ${state.scoreTotal}`;
  if ($('streakDisp')) $('streakDisp').textContent = `${state.streak} 🔥`;
}

function awardPoints(pts, isCorrect) {
  state.scoreTotal += 1;
  if (isCorrect) {
    state.scoreOk += 1;
    state.streak += 1;
    state.xp += pts;
  } else {
    state.streak = 0;
  }
  updateHeaderStats();
  saveState();
}

function syncTimerVisibility() {
  const pill = $('timerPill');
  if (!pill) return;
  if (state.ui.examMode && state.activeTab === 'sql') {
    pill.classList.remove('hidden');
    startQuestionTimer();
  } else {
    pill.classList.add('hidden');
    stopQuestionTimer();
  }
}

function startQuestionTimer() {
  stopQuestionTimer();
  timerLeft = 90;
  renderTimer();
  timerInterval = setInterval(() => {
    timerLeft -= 1;
    renderTimer();
    if (timerLeft <= 0) {
      stopQuestionTimer();
      const fb = $('fbBox');
      if (fb) {
        fb.className = 'fb ko';
        fb.classList.remove('hidden');
        fb.innerHTML = `<strong>⏱️ Temps écoulé !</strong> Clique sur <em>Régénérer une question</em> pour continuer.`;
      }
    }
  }, 1000);
}

function stopQuestionTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function renderTimer() {
  const pill = $('timerPill');
  if (!pill) return;
  const mins = String(Math.floor(timerLeft / 60)).padStart(2, '0');
  const secs = String(timerLeft % 60).padStart(2, '0');
  pill.textContent = `⏱️ ${mins}:${secs}`;
}

function applySidebarState() {
  const sb = $('leftSidebar');
  const btn = $('sbToggleBtn');
  if (!sb || !btn) return;
  sb.classList.toggle('collapsed', Boolean(state.sidebarCollapsed));
  btn.textContent = state.sidebarCollapsed ? '»' : '«';
  btn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
}

function setActiveTab(tabName) {
  state.activeTab = tabName;
  saveState();

  const views = {
    sql: $('sqlView'),
    ddl: $('ddlView'),
    model: $('modelView'),
    course: $('courseView'),
    code: $('codeView'),
    wamp: $('wampView')
  };
  Object.entries(views).forEach(([key, el]) => {
    if (el) el.classList.toggle('hidden', key !== tabName);
  });

  const filterBoxes = {
    sql: $('sqlFiltersBox'),
    ddl: $('ddlFiltersBox'),
    model: $('modelFiltersBox'),
    course: $('courseFiltersBox'),
    code: $('codeFiltersBox'),
    wamp: $('wampFiltersBox')
  };
  Object.entries(filterBoxes).forEach(([key, el]) => {
    if (el) el.classList.toggle('hidden', key !== tabName);
  });

  $('tabSqlBtn')?.classList.toggle('active', tabName === 'sql');
  $('tabDdlBtn')?.classList.toggle('active', tabName === 'ddl');
  $('tabModelBtn')?.classList.toggle('active', tabName === 'model');
  $('tabCourseBtn')?.classList.toggle('active', tabName === 'course');
  $('tabWampBtn')?.classList.toggle('active', tabName === 'wamp');

  document.querySelectorAll('#allDomainsNav .domain-btn[data-cdom]').forEach((btn) => {
    btn.classList.toggle('active', tabName === 'code' && btn.dataset.cdom === state.activeCodeDomain);
  });

  $('miniCourseBtn')?.classList.toggle('active', tabName === 'course');
  $('miniSqlBtn')?.classList.toggle('active', tabName === 'sql');
  $('miniCodeBtn')?.classList.toggle('active', tabName === 'code');
  $('miniDdlBtn')?.classList.toggle('active', tabName === 'ddl');
  $('miniModelBtn')?.classList.toggle('active', tabName === 'model');
  $('miniWampBtn')?.classList.toggle('active', tabName === 'wamp');

  if (tabName === 'sql') {
    if (!currentQ) pickSqlQuestion();
    renderSchema();
  } else if (tabName === 'ddl') {
    if (!currentDdl) pickDdlQuestion();
    renderDdlLiveTable();
  } else if (tabName === 'model') {
    renderModelView();
  } else if (tabName === 'course') {
    renderCourseView();
  } else if (tabName === 'code') {
    if (!currentCodeQ) pickCodeQuestion();
    renderCodeReference();
  } else if (tabName === 'wamp') {
    renderWampView();
  }

  syncTimerVisibility();
}

function renderSchema() {
  const body = $('schemaBody');
  if (!body) return;
  const restoreBtn = $('restoreDbBtn');
  if (restoreBtn) {
    restoreBtn.classList.toggle('hidden', !customSchemaActive);
  }
  if (state.schemaCollapsed) {
    body.innerHTML = `<p style="font-size:.8rem;color:var(--tx2);">Schéma replié. Clique sur <strong>Déplier</strong> pour afficher les tables.</p>`;
    return;
  }

  const tables = schema.tables || {};
  body.innerHTML = Object.entries(tables).map(([tName, tbl], idx) => {
    const cls = idx % 3 === 1 ? 'c-mes' : idx % 3 === 2 ? 'c-mnd' : '';
    const colsDesc = (tbl.cols || []).map((c) => `${c} (${(tbl.types && tbl.types[c]) || 'TEXT'})`).join(', ');
    const pkHtml = tbl.pk ? `<span class="key-tag">PK: ${escapeHtml(tbl.pk)}</span>` : '';
    const fkHtml = Object.keys(tbl.fk || {}).map((k) => `<span class="key-tag fk">FK: ${escapeHtml(k)}</span>`).join(' ');
    const headers = (tbl.cols || []).map((c) => `<th>${escapeHtml(c)}</th>`).join('');
    const rowsHtml = (tbl.rows || []).map((r) => {
      const tds = (tbl.cols || []).map((c) => {
        const val = r[c];
        if (val === null || val === undefined) return `<td style="color:var(--tx2);">NULL</td>`;
        if (typeof val === 'number') return `<td class="mono" style="color:var(--warn);">${val}</td>`;
        return `<td class="mono" style="color:var(--ok);">'${escapeHtml(val)}'</td>`;
      }).join('');
      return `<tr>${tds}</tr>`;
    }).join('');

    return `
      <div class="tbl-card ${cls}">
        <div class="flex-bt">
          <strong>${escapeHtml(tName)}</strong>
          <div class="row">${pkHtml} ${fkHtml}</div>
        </div>
        <div class="meta mono">${escapeHtml(colsDesc)}</div>
        <div class="tbl-wrap">
          <table>
            <thead><tr>${headers}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }).join('');
}

function insertAtCursor(textarea, snippet) {
  if (!textarea) return;
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  const needsSpaceBefore = before.length > 0 && !/\s$/.test(before);
  const inserted = `${needsSpaceBefore ? ' ' : ''}${snippet} `;
  const maxLen = Number(textarea.getAttribute('maxlength')) || MAX_CODE_LEN;
  textarea.value = `${before}${inserted}${after}`.slice(0, maxLen);
  textarea.focus();
  const pos = Math.min(textarea.value.length, start + inserted.length);
  textarea.setSelectionRange(pos, pos);
}

function renderKeywordBar(containerId, list, targetId) {
  const bar = $(containerId);
  if (!bar) return;
  bar.innerHTML = list.map((kw) => `<button type="button" class="kw" data-kw="${escapeHtml(kw)}">${escapeHtml(kw)}</button>`).join('');
  bar.querySelectorAll('.kw').forEach((btn) => {
    btn.addEventListener('click', () => insertAtCursor($(targetId), btn.dataset.kw));
  });
}

function getFilteredSqlTemplates() {
  return SQL_TEMPLATES.filter((q) => {
    const diffOk = state.diff === 'Toutes' || q.diff === state.diff;
    const conceptOk = state.concept === 'Toutes' || q.concept === state.concept;
    return diffOk && conceptOk;
  });
}

function formatProviderBadge(provider) {
  if (provider === 'gemini') return 'Gemini';
  if (provider === 'cloudflare') return 'Workers AI';
  return 'Local';
}

function applySqlQuestionToUi(q, providerLabel = 'Local') {
  currentQ = q;
  if ($('bConcept')) $('bConcept').textContent = q.concept;
  if ($('bDiff')) $('bDiff').textContent = q.diff;
  if ($('bEngine')) $('bEngine').textContent = providerLabel;
  if ($('promptBox')) $('promptBox').textContent = q.prompt;
  if ($('hintBox')) {
    $('hintBox').textContent = q.hint;
    $('hintBox').classList.add('hidden');
  }
  const solved = state.solvedIds.includes(q.id);
  if ($('statusLbl')) {
    $('statusLbl').textContent = solved ? '✅ Déjà résolu' : 'À résoudre';
    $('statusLbl').style.color = solved ? 'var(--ok)' : 'var(--tx2)';
  }
  if ($('fbBox')) {
    $('fbBox').className = 'hidden';
    $('fbBox').innerHTML = '';
  }
  if (state.ui.examMode && state.activeTab === 'sql') {
    startQuestionTimer();
  }
}

function pickLocalSqlQuestion() {
  const pool = getFilteredSqlTemplates();
  const list = pool.length ? pool : SQL_TEMPLATES;
  const candidates = list.filter((item) => !currentQ || item.id !== currentQ.id);
  const picked = (candidates.length ? candidates : list)[Math.floor(Math.random() * (candidates.length ? candidates.length : list.length))];
  applySqlQuestionToUi(picked, 'Local');
}

async function fetchRemoteExercise(payload) {
  const resp = await fetch(`${WORKER_BASE_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20_000)
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.exercise) {
    throw new Error(data?.error || `HTTP ${resp.status}`);
  }
  return data;
}

function buildSqlTokensFromSolution(sql) {
  const upper = String(sql || '').toUpperCase();
  const tokens = [];
  for (const kw of ['SELECT', 'FROM', 'WHERE', 'ORDER BY', 'GROUP BY', 'HAVING', 'JOIN', 'INSERT INTO', 'UPDATE', 'DELETE FROM']) {
    if (upper.includes(kw)) tokens.push(kw);
  }
  return tokens.length ? tokens : ['SELECT', 'FROM'];
}

async function pickSqlQuestion() {
  const seq = ++sqlGenSeq;
  if (!currentQ) {
    pickLocalSqlQuestion();
  }

  const regenIcon = $('regenIcon');
  if (regenIcon) regenIcon.classList.add('spin');

  try {
    const data = await fetchRemoteExercise({
      type: 'sql',
      diff: state.diff,
      concept: state.concept
    });
    if (seq !== sqlGenSeq) return;
    const ex = data.exercise;
    const firstWord = (String(ex.solution || '').trim().split(/\s+/)[0] || 'SELECT').toUpperCase();
    const mapped = {
      id: `ai_sql_${Date.now()}_${seq}`,
      concept: ex.concept || (state.concept !== 'Toutes' ? state.concept : 'SELECT'),
      diff: ex.diff || (state.diff !== 'Toutes' ? state.diff : 'Intermédiaire'),
      xp: 35,
      startVerb: firstWord,
      prompt: ex.prompt,
      hint: ex.hint,
      requiredTokens: buildSqlTokensFromSolution(ex.solution),
      solutions: [ex.solution],
      explanation: `Exercice généré via ${formatProviderBadge(data.provider)}.`
    };
    aiAvailable = true;
    applySqlQuestionToUi(mapped, formatProviderBadge(data.provider));
  } catch {
    if (seq !== sqlGenSeq) return;
    pickLocalSqlQuestion();
  } finally {
    if (seq === sqlGenSeq && regenIcon) regenIcon.classList.remove('spin');
  }
}

function normalizeSql(sql) {
  return sql.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim().toUpperCase();
}

function evaluateSqlAnswer(userSql, tpl) {
  const clean = userSql.trim();
  if (!clean) {
    return { ok: false, message: 'Écris une requête SQL avant de valider.' };
  }
  const norm = normalizeSql(clean);
  const expectedNorms = (tpl.solutions || []).map(normalizeSql);
  if (expectedNorms.includes(norm)) {
    return { ok: true, message: 'Requête exacte ! Bien joué.' };
  }
  const requiredTokens = tpl.requiredTokens || [];
  const missing = requiredTokens.filter((tok) => !norm.includes(tok.toUpperCase()));
  if (missing.length === 0 && norm.startsWith(tpl.startVerb || 'SELECT')) {
    return { ok: true, message: 'Requête valide et conforme à l’attendu !' };
  }
  return {
    ok: false,
    message: missing.length
      ? `Vérifie la structure attendue (éléments clés : ${missing.join(', ')}).`
      : 'La requête ne correspond pas encore à l’attendu de cet exercice.'
  };
}

function handleValidateSql() {
  if (!currentQ) return;
  const editor = $('editor');
  const fb = $('fbBox');
  if (!editor || !fb) return;

  const res = evaluateSqlAnswer(editor.value, currentQ);
  const firstTime = !state.solvedIds.includes(currentQ.id);
  const bonus = state.ui.examMode && timerLeft > 0 ? 10 : 0;
  const gained = res.ok ? (firstTime ? (currentQ.xp || 25) + bonus : 5) : 0;

  if (res.ok && firstTime) {
    state.solvedIds.push(currentQ.id);
    if ($('statusLbl')) {
      $('statusLbl').textContent = '✅ Déjà résolu';
      $('statusLbl').style.color = 'var(--ok)';
    }
  }
  awardPoints(gained, res.ok);

  fb.className = `fb ${res.ok ? 'ok' : 'ko'}`;
  fb.classList.remove('hidden');
  fb.innerHTML = `
    <div class="flex-bt">
      <strong>${res.ok ? '✅ Validé' : '❌ À revoir'} — ${escapeHtml(res.message)}</strong>
      ${res.ok ? `<span class="pill ai">+${gained} XP</span>` : ''}
    </div>
    <p class="res-note">${escapeHtml(currentQ.explanation || '')}</p>
  `;
}

function handleShowSqlSolution() {
  if (!currentQ || !$('fbBox')) return;
  const sol = (currentQ.solutions && currentQ.solutions[0]) || '';
  $('fbBox').className = 'fb info';
  $('fbBox').classList.remove('hidden');
  $('fbBox').innerHTML = `
    <strong>💡 Solution de référence</strong>
    <pre class="sol-pre">${highlightSqlTokens(sol)}</pre>
    <p class="res-note">${escapeHtml(currentQ.explanation || '')}</p>
  `;
}

function getFilteredDdlExercises() {
  if (state.ddlCat === 'Toutes') return DDL_EXERCISES;
  return DDL_EXERCISES.filter((ex) => ex.cat === state.ddlCat);
}

function pickDdlQuestion() {
  const pool = getFilteredDdlExercises();
  const list = pool.length ? pool : DDL_EXERCISES;
  const candidates = list.filter((ex) => !currentDdl || ex.id !== currentDdl.id);
  currentDdl = (candidates.length ? candidates : list)[Math.floor(Math.random() * (candidates.length ? candidates.length : list.length))];

  if ($('ddlCatPill')) $('ddlCatPill').textContent = currentDdl.cat;
  if ($('ddlDiffPill')) $('ddlDiffPill').textContent = currentDdl.diff;
  if ($('ddlPrompt')) $('ddlPrompt').textContent = currentDdl.prompt;
  if ($('ddlHintBox')) {
    $('ddlHintBox').textContent = currentDdl.hint;
    $('ddlHintBox').classList.add('hidden');
  }
  if ($('ddlStatusLbl')) {
    const done = state.solvedDdlIds.includes(currentDdl.id);
    $('ddlStatusLbl').textContent = done ? '✅ Déjà validé' : 'À exécuter';
    $('ddlStatusLbl').style.color = done ? 'var(--ok)' : 'var(--tx2)';
  }
  if ($('ddlFbBox')) {
    $('ddlFbBox').className = 'hidden';
    $('ddlFbBox').innerHTML = '';
  }
  renderDdlLiveTable();
}

function renderDdlLiveTable(modified = false) {
  if (!currentDdl) return;
  if ($('ddlStateTag')) {
    $('ddlStateTag').textContent = modified ? 'Après modification' : 'Avant modification';
    $('ddlStateTag').className = modified ? 'pill ai' : 'pill';
  }
  if ($('ddlTableDesc')) {
    $('ddlTableDesc').textContent = currentDdl.tableDesc || '';
  }
  const wrap = $('ddlLiveTableWrap');
  if (!wrap) return;
  const cols = currentDdl.cols || ['colonne', 'type', 'contrainte'];
  const rows = modified && currentDdl.afterRows ? currentDdl.afterRows : (currentDdl.beforeRows || []);
  wrap.innerHTML = `
    <table>
      <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
      <tbody>
        ${rows.map((r) => `<tr>${cols.map((c) => `<td class="mono">${escapeHtml(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}
      </tbody>
    </table>
  `;
}

function handleValidateDdl() {
  if (!currentDdl || !$('ddlEditor') || !$('ddlFbBox')) return;
  const raw = $('ddlEditor').value.trim();
  if (!raw) {
    $('ddlFbBox').className = 'fb ko';
    $('ddlFbBox').classList.remove('hidden');
    $('ddlFbBox').innerHTML = `<strong>⚠️ Saisis une instruction SQL DDL/DML avant de valider.</strong>`;
    return;
  }
  const norm = normalizeSql(raw);
  const ok = (currentDdl.requiredTokens || []).every((t) => norm.includes(t.toUpperCase()));
  const first = !state.solvedDdlIds.includes(currentDdl.id);
  const pts = ok ? (first ? (currentDdl.xp || 30) : 5) : 0;

  if (ok && first) state.solvedDdlIds.push(currentDdl.id);
  awardPoints(pts, ok);
  renderDdlLiveTable(ok);

  $('ddlFbBox').className = `fb ${ok ? 'ok' : 'ko'}`;
  $('ddlFbBox').classList.remove('hidden');
  $('ddlFbBox').innerHTML = `
    <div class="flex-bt">
      <strong>${ok ? '✅ Structure / donnée mise à jour !' : '❌ Instruction incomplète'}</strong>
      ${ok ? `<span class="pill ai">+${pts} XP</span>` : ''}
    </div>
    <p class="res-note">${escapeHtml(currentDdl.explanation || '')}</p>
  `;
}

function populateScenarioSelect() {
  const sel = $('scenarioSel');
  if (!sel) return;
  sel.innerHTML = MODEL_SCENARIOS.map((sc) => `<option value="${escapeHtml(sc.id)}">${escapeHtml(sc.title)}</option>`).join('');
  sel.value = state.scenarioId;
}

function getActiveScenario() {
  return MODEL_SCENARIOS.find((s) => s.id === state.scenarioId) || MODEL_SCENARIOS[0];
}

function renderBadges() {
  const list = $('badgeList');
  const count = $('badgeCount');
  if (!list) return;
  const unlocked = state.badges || [];
  if (count) count.textContent = `${unlocked.length} / ${BADGES.length}`;
  list.innerHTML = BADGES.map((b) => {
    const isOk = unlocked.includes(b.id);
    return `<span class="bdg ${isOk ? 'unlocked' : ''}" title="${escapeHtml(b.desc)}">${isOk ? '🏅' : '🔒'} ${escapeHtml(b.name)}</span>`;
  }).join('');
}

function renderMcdSvg(sc) {
  const box = $('mcdSvgBox');
  if (!box) return;
  const e1 = sc.mcd.entities[0];
  const e2 = sc.mcd.entities[1];
  const rel = sc.mcd.relation;
  box.innerHTML = `
    <svg viewBox="0 0 560 175" role="img" aria-label="Diagramme MCD">
      <rect x="18" y="24" width="165" height="125" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
      <line x1="18" y1="54" x2="183" y2="54" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="100" y="43" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="bold">${escapeHtml(e1.name)}</text>
      ${e1.attrs.map((a, idx) => `<text x="28" y="${74 + idx * 20}" fill="${idx === 0 ? '#fbbf24' : '#e2e8f0'}" font-size="11" text-decoration="${idx === 0 ? 'underline' : 'none'}">${escapeHtml(a)}</text>`).join('')}

      <line x1="183" y1="86" x2="235" y2="86" stroke="#94a3b8" stroke-width="2"/>
      <text x="208" y="76" text-anchor="middle" fill="#cbd5e1" font-size="11">${escapeHtml(rel.card1)}</text>

      <polygon points="280,46 335,86 280,126 225,86" fill="#1e1b4b" stroke="#818cf8" stroke-width="2"/>
      <text x="280" y="90" text-anchor="middle" fill="#c7d2fe" font-size="12" font-weight="bold">${escapeHtml(rel.name)}</text>

      <line x1="335" y1="86" x2="385" y2="86" stroke="#94a3b8" stroke-width="2"/>
      <text x="360" y="76" text-anchor="middle" fill="#cbd5e1" font-size="11">${escapeHtml(rel.card2)}</text>

      <rect x="385" y="24" width="157" height="125" rx="8" fill="#0f172a" stroke="#4ade80" stroke-width="2"/>
      <line x1="385" y1="54" x2="542" y2="54" stroke="#4ade80" stroke-width="1.5"/>
      <text x="463" y="43" text-anchor="middle" fill="#4ade80" font-size="13" font-weight="bold">${escapeHtml(e2.name)}</text>
      ${e2.attrs.map((a, idx) => `<text x="395" y="${74 + idx * 20}" fill="${idx === 0 ? '#fbbf24' : '#e2e8f0'}" font-size="11" text-decoration="${idx === 0 ? 'underline' : 'none'}">${escapeHtml(a)}</text>`).join('')}
    </svg>
  `;
}

function renderModelView() {
  const sc = getActiveScenario();
  if ($('mThemeTag')) $('mThemeTag').textContent = sc.theme;
  if ($('mBrief')) $('mBrief').textContent = sc.brief;
  renderMcdSvg(sc);
  renderBadges();

  const step = state.modelStep || 1;
  [$('st1'), $('st2'), $('st3')].forEach((el, idx) => {
    if (!el) return;
    const sNum = idx + 1;
    el.classList.toggle('active
