MESSY MIND - PREMIERE VERSION

1) Ouvre le dossier messy_mind dans VS Code.
2) Dans Supabase, crée un projet.
3) Dans Supabase > SQL Editor, ouvre database.sql, copie son contenu et exécute-le.
4) Dans Supabase > Project Settings > API, copie :
   - Project URL
   - anon/public key
5) Colle ces deux valeurs dans supabase.js à la place des textes COLLE_ICI.
   N'utilise jamais la clé service_role dans le navigateur.
6) Dans Supabase > Authentication > URL Configuration, ajoute l'adresse locale de ton site
   dans Site URL / Redirect URLs si nécessaire.
7) Lance index.html avec l'extension Live Server de VS Code.

FONCTIONNALITES DE CETTE PREMIERE VERSION
- Création de compte et connexion par e-mail/mot de passe.
- Données personnelles sauvegardées dans Supabase.
- Ramadan tracker, journal, vision board avec liens d'images,
  lettres futures, objectifs, habitudes, humeur, espace spirituel,
  gratitude, bucket list et citations quotidiennes.
- Interface responsive et mode nuit.

A SAVOIR
- Le journal est sauvegardé sur le compte connecté. La confidentialité repose sur
  les règles RLS du fichier database.sql : exécute bien ce SQL.
- La lettre future est masquée avant sa date d'ouverture dans l'interface.
  Ce n'est pas encore un système d'envoi automatique de notification.
- Pour une vraie mise en ligne, il faudra configurer les URL autorisées Supabase
  et tester le parcours de confirmation d'e-mail.
- Les images du vision board sont ajoutées par URL dans cette première version.
