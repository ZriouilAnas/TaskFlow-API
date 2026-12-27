const db = require("./db");

const args = process.argv.slice(2);
const modeReset = args.includes("--reset");
const nombreArg = args.find((arg) => /^\d+$/.test(arg));
const NOMBRE_TACHES = nombreArg ? Number(nombreArg) : 200;

const PRIORITES = ["basse", "normale", "haute"];

const MODELES_TACHES = [
    {
        titre: "Finaliser les maquettes mobile",
        description: "Mettre à jour les écrans d'accueil, de détail et de profil selon les retours de l'équipe."
    },
    {
        titre: "Corriger le bug de pagination",
        description: "Vérifier le chargement des éléments suivants et éviter les doublons dans la liste."
    },
    {
        titre: "Rédiger la documentation API",
        description: "Décrire les routes REST, les codes de retour et les exemples de payloads JSON."
    },
    {
        titre: "Optimiser les requêtes SQL",
        description: "Analyser les requêtes lentes sur la table taches et ajouter les index nécessaires."
    },
    {
        titre: "Préparer la démonstration client",
        description: "Vérifier les scénarios principaux, les données de test et le support de présentation."
    },
    {
        titre: "Mettre à jour les dépendances",
        description: "Contrôler la compatibilité des paquets Expo et Node.js avant la mise en production."
    },
    {
        titre: "Ajouter des tests end-to-end",
        description: "Couvrir l'inscription, la connexion, la création, la modification et la suppression."
    },
    {
        titre: "Vérifier la synchronisation WebSocket",
        description: "Tester la diffusion temps réel entre deux téléphones connectés sur le même réseau."
    },
    {
        titre: "Revoir l'accessibilité des formulaires",
        description: "Améliorer les libellés, les contrastes et la lisibilité des messages d'erreur."
    },
    {
        titre: "Configurer les sauvegardes automatiques",
        description: "Planifier un export quotidien de la base taskflow et vérifier la restauration."
    },
    {
        titre: "Auditer la sécurité JWT",
        description: "Contrôler la durée de vie des tokens, la gestion du secret et les codes 401."
    },
    {
        titre: "Réorganiser les composants UI",
        description: "Factoriser les styles communs et uniformiser les boutons, champs et cartes."
    },
    {
        titre: "Vérifier l'upload des photos",
        description: "Tester la compression d'image, la limite de taille et l'affichage depuis le serveur."
    },
    {
        titre: "Analyser les performances de la FlatList",
        description: "Mesurer le défilement avec plus de 200 éléments sur un téléphone physique."
    },
    {
        titre: "Préparer la release Android",
        description: "Valider le build, les permissions caméra/localisation et les icônes de l'application."
    },
    {
        titre: "Nettoyer les branches Git",
        description: "Archiver les anciennes branches fusionnées et vérifier l'historique des commits."
    }
];

const LIEUX_DEMO = [
    { address: "10 Rue de Rivoli, 75004 Paris", latitude: 48.8566, longitude: 2.3522 },
    { address: "16 bis Avenue du Maréchal Foch, 95440 Écouen", latitude: 49.0712, longitude: 2.3361 },
    { address: "25 Cours Lafayette, 69006 Lyon", latitude: 45.7640, longitude: 4.8357 },
    { address: "42 La Canebière, 13001 Marseille", latitude: 43.2965, longitude: 5.3698 },
    { address: "8 Place du Capitole, 31000 Toulouse", latitude: 43.6047, longitude: 1.4442 },
    { address: "15 Rue Sainte-Catherine, 33000 Bordeaux", latitude: 44.8378, longitude: -0.5792 },
    { address: "5 Place Royale, 44000 Nantes", latitude: 47.2184, longitude: -1.5536 },
    { address: "12 Rue Nationale, 59800 Lille", latitude: 50.6292, longitude: 3.0573 },
    { address: "3 Place Kléber, 67000 Strasbourg", latitude: 48.5734, longitude: 7.7521 },
    { address: "19 Avenue Jean Médecin, 06000 Nice", latitude: 43.7102, longitude: 7.2620 }
];

function genererTaches(utilisateurs, categories, nombre) {
    const lignes = [];

    for (let i = 0; i < nombre; i++) {
        const modele = MODELES_TACHES[i % MODELES_TACHES.length];
        const utilisateur = utilisateurs[i % utilisateurs.length];
        const categorie = categories[Math.floor(i / utilisateurs.length) % categories.length];
        const priorite = PRIORITES[i % PRIORITES.length];
        const terminee = i % 3 === 0 ? 1 : 0;
        const avecLieu = i % 4 !== 0;
        const lieu = avecLieu ? LIEUX_DEMO[i % LIEUX_DEMO.length] : null;
        const numero = i + 1;

        lignes.push([
            `${modele.titre} #${numero}`,
            `${modele.description} (Tâche de démonstration #${numero})`,
            terminee,
            utilisateur.id,
            categorie.id,
            priorite,
            lieu ? Number((lieu.latitude + (i % 7) * 0.0005).toFixed(6)) : null,
            lieu ? Number((lieu.longitude + (i % 5) * 0.0005).toFixed(6)) : null,
            lieu ? lieu.address : null,
            null
        ]);
    }

    return lignes;
}

function terminer(code = 0) {
    db.end(() => {
        process.exit(code);
    });
}

function insererTaches(utilisateurs, categories) {
    const lignes = genererTaches(utilisateurs, categories, NOMBRE_TACHES);
    const sql = `
        INSERT INTO taches (
            titre,
            description,
            terminee,
            utilisateur_id,
            categorie_id,
            priorite,
            latitude,
            longitude,
            address,
            photo
        ) VALUES ?
    `;

    db.query(sql, [lignes], (err, result) => {
        if (err) {
            console.error("Erreur lors de l'insertion des tâches :", err.message);
            return terminer(1);
        }

        console.log(`${result.affectedRows} tâches de démonstration insérées !`);
        console.log(
            `Réparties sur ${utilisateurs.length} utilisateur(s) et ${categories.length} catégorie(s).`
        );
        terminer(0);
    });
}

function lancerSeed() {
    db.query("SELECT id FROM utilisateurs ORDER BY id", (errUsers, utilisateurs) => {
        if (errUsers) {
            console.error("Erreur lecture utilisateurs :", errUsers.message);
            return terminer(1);
        }

        if (utilisateurs.length === 0) {
            console.error("Aucun utilisateur trouvé dans la table utilisateurs.");
            return terminer(1);
        }

        db.query("SELECT id FROM categories ORDER BY id", (errCats, categories) => {
            if (errCats) {
                console.error("Erreur lecture catégories :", errCats.message);
                return terminer(1);
            }

            if (categories.length === 0) {
                console.error("Aucune catégorie trouvée dans la table categories.");
                return terminer(1);
            }

            if (modeReset) {
                db.query("DELETE FROM taches", (errDel) => {
                    if (errDel) {
                        console.error("Erreur lors de la suppression des tâches :", errDel.message);
                        return terminer(1);
                    }
                    console.log("Table taches vidée (--reset).");
                    insererTaches(utilisateurs, categories);
                });
                return;
            }

            insererTaches(utilisateurs, categories);
        });
    });
}

lancerSeed();
