# J'VAIS LE NIKER MUSTAFA

Ouvre index.html dans Edge et crée un compte local. Pour récupérer la progression antérieure sans compte, coche la case de transfert pendant la création du compte. Cette option ne peut servir qu’une fois. Reconnecte-toi après chaque rechargement. Profil → Se déconnecter permet de changer de compte. Le profil permet de sauvegarder et de restaurer la collection.

Les pochettes présentent les cartes dans l’ordre de sélection. Le catalogue permet de consulter les cartes et de les mettre en favoris. Les cartes rejoignent automatiquement le classeur à l’ouverture des pochettes.

## Confidentialité

IndexedDB conserve les créations dans ton profil de navigateur. Les comptes séparent la progression dans l’interface. Les données locales ne sont pas chiffrées. Une personne ayant accès au profil du navigateur peut les lire avec les outils de développement. Les fichiers exportés ne contiennent pas le mot de passe. Il n’existe pas de récupération du mot de passe ni de synchronisation entre appareils. Les onglets ouverts simultanément peuvent écraser les modifications des autres. Utilise un seul onglet. Exporte régulièrement depuis Profil → Importer et sauvegarder. Le JSON contient les photos et doit rester privé. Une restauration remplace les données locales.

## GitHub Pages

Place index.html, css, js et images-public à la racine du site. Aucun processus de compilation. Ne joins aucune sauvegarde. À la connexion sur le site hébergé, js/catalogue.js complète le compte local. Chaque ligne contient un numéro permanent, le nom, l’édition et éventuellement un quatrième champ avec le nom exact du fichier dans images-public/ (par exemple [1, "Nom", 0, "001.jpg"]). Ne place dans images-public/ que des images autorisées à la diffusion publique. Sans fichier déclaré, la carte affiche l’éclair. Chaque origine dispose de son propre stockage. Pour changer d’appareil ou passer du fichier local à Pages, exporte puis importe sur la destination. Privilégie une origine dédiée, car des sites sur le même domaine peuvent partager IndexedDB.

## Tests

Avec Node et Edge installés, lance npm ci puis node tests/check.cjs depuis la racine du projet. Les tests d’interface commencent avec un catalogue vide.

## Catalogue privé

Ouvre index.html directement pour charger une fois le catalogue généré dans image/catalogue.private.js. Ce fichier contient des copies JPEG privées. Ne publie jamais le dossier image, même si tu ajoutes les fichiers manuellement. Pour ajouter des photos privées sur ton appareil, utilise Profil → Importer et sauvegarder → Importer les photos et sélectionne image. Les fichiers identiques sont ignorés par empreinte. Les cartes supprimées peuvent être réimportées par une nouvelle sélection volontaire.

Pour régénérer le catalogue de démarrage destiné aux nouveaux profils, lance node tests/import.cjs --build dans Mustafa. Les formats JPG, JPEG, PNG et WebP sont acceptés. Les cinq raretés du groupe sont PNJ, En roue libre, Masterclass, Monument national et Légende du groupe. Utilise les noms de ces cinq raretés pour les sous-dossiers.
