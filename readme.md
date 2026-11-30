# Leonida — Carte interactive GTA VI

Carte personnelle de Leonida : chaque joueur peut ajouter ses propres repères, pictogrammes et zones. Les collections restent dans le navigateur et peuvent être exportées depuis l’interface.

## Lancer en local

Depuis ce dossier, lance `py -m http.server 8000`, puis ouvre <http://localhost:8000>.

## Styles de carte

Le fond **Day** affiche une couche discrète de noms de villes et de quartiers. Ces libellés sont dérivés de `map/data/6/landmarks.json` ; leur position est estimée à partir des coordonnées des lieux associés. Yanis V18 conserve les libellés déjà présents dans ses tuiles.

## Sources et licences

- Code GTADB : licence MIT, voir [LICENSE](LICENSE).
- Tuiles et données de lieux GTADB.org et contributeurs : licence CC BY 4.0, voir [LICENSE-DATA](LICENSE-DATA). Les libellés de la version Day sont générés à partir des données de lieux ; les chemins des tuiles ont été adaptés pour ce projet local.
- Projet de fans non officiel, sans affiliation avec Rockstar Games ou Take-Two.
