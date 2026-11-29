# Leonida — carte GTA VI

Cette première version ouvre une carte vide : aucun lieu n’est préchargé. Tu peux ajouter tes propres marqueurs, les classer, les retrouver avec la recherche et les enregistrer dans ton navigateur. Dans **Réglages → Carte → Version de carte**, tu peux choisir le style de carte du jeu (jour), ou les reconstructions communautaires Yanis V18, Yanis V15 et DupZor V51. Le style du jeu est sélectionné par défaut.

## Lancer en local

Dans PowerShell, ouvre ce dossier puis lance :

```powershell
py -m http.server 8000
```

Ouvre ensuite [http://localhost:8000](http://localhost:8000). Pour arrêter le serveur, fais `Ctrl+C` dans PowerShell. Les trois variantes sont stockées localement ; seules les tuiles affichées sont chargées pendant la navigation.

Les collections sont stockées localement dans le navigateur. Utilise **Gérer mes cartes → Exporter** pour sauvegarder ou transférer ta collection vers un autre navigateur.

## Sources et licences

- Code du dépôt GTADB : MIT, voir [LICENSE](LICENSE).
- Tuiles de la carte communautaire Yanis V18 : CC BY 4.0, créditées à GTADB.org et aux contributeurs. Les tuiles sont conservées telles quelles ; leurs chemins de chargement ont été adaptés pour fonctionner depuis ce dossier local. Voir [LICENSE-DATA](LICENSE-DATA) et [la licence CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Projet de fans non officiel, sans affiliation avec Rockstar Games ou Take-Two.
