# Site académique — Mohamed-Aymen Labiod

Site statique bilingue (FR/EN) publié par GitHub Pages à l'adresse
<https://mohamed-aymen-labiod.github.io/>.

## Branches

| Branche / étiquette | Rôle |
|---|---|
| `main` | Version en production (inchangée par la refonte). |
| `redesign-v2` | Refonte en cours : nouvelle page d'accueil et composants communs. |
| `v1-archive-2026-12-18` | Étiquette figeant la version en production avant la refonte. |

## Architecture (branche `redesign-v2`)

GitHub Pages compile le site avec **Jekyll**, sans plugin ni étape de construction
à lancer soi-même : il suffit de pousser les fichiers.

```
_config.yml            Identité, liens de profils, CV (champ vide tant qu'aucun PDF n'est déposé)
_data/                 Contenus (YAML, FR et EN côte à côte ; schéma documenté en tête de chaque fichier)
  navigation.yml         Menu principal
  i18n.yml               Libellés d'interface
  profile.yml            Fonction, signature, affiliations, présentation, parcours
  research_axes.yml      Trois axes : travaux réalisés, en cours, perspectives
  research_programme.yml Programme de recherche (perspectives à 1–10 ans)
  application_domains.yml Domaines d'application
  publications.yml       Toutes les publications (source unique, identifiants réutilisés partout)
  projects.yml           Projets financés et soumis (champs vides masqués)
  collaborations.yml     Collaborations scientifiques
  supervision.yml        Doctorants, stagiaires de master/ingénieur et de BUT/DUT
  platforms.yml          Plateformes, logiciels, jeux de données
  teaching.yml           Enseignements et démarche pédagogique
  service.yml            Responsabilités et service à la communauté
  news.yml               Actualités (la plus récente en premier)
_layouts/default.html  Gabarit commun
_includes/             En-tête, pied de page, <head> (SEO), page d'accueil,
                       project.html (projet ou collaboration : les champs vides sont omis)
.github/workflows/     Compilation de contrôle (aucun déploiement)
assets/css/main.css    Feuille de style unique (variables de couleur, thème sombre)
assets/js/site.js      Thème clair/sombre et menu mobile (sans dépendance)
assets/fonts/          Inter et Source Serif 4, auto-hébergées (licence SIL OFL)
*.html                 Pages FR / *-en.html pages EN : en-tête YAML + include de _includes/
```

## Tâches courantes

- **Ajouter une actualité** : copier un bloc en haut de `_data/news.yml`, renseigner
  `year`, `month` (facultatif), `type`, `fr`, `en`.
- **Changer les publications mises en avant** : éditer `_data/selected_publications.yml`
  (`featured: false` pour retirer une entrée de l'accueil).
- **Ajouter un projet** : copier le schéma en tête de `_data/projects.yml` ; tout champ
  laissé vide n'apparaît pas. `featured: true` l'affiche sur l'accueil.
- **Ajouter le CV** : déposer le PDF (par ex. `assets/cv/cv-labiod.pdf`) puis renseigner
  `cv_fr` / `cv_en` dans `_config.yml` ; le lien apparaît automatiquement.

Ces fichiers peuvent être modifiés directement depuis l'interface web de GitHub.

## Contrôle avant fusion

Chaque envoi sur `redesign-v2` (et chaque demande de fusion vers `main`) déclenche le
workflow **« Compilation du site (contrôle, sans déploiement) »** :

1. compilation par l'action officielle `actions/jekyll-build-pages` (même environnement
   que GitHub Pages) ; les erreurs Liquid font échouer la compilation (`error_mode: strict`) ;
2. recherche de balises Liquid non interprétées, présence des fichiers indispensables,
   validité XML du plan du site ;
3. contrôle des liens internes, images et scripts avec html-proofer ;
4. dépôt du site compilé comme artefact `site-compile-N` (onglet Actions, 14 jours).

Ne fusionner dans `main` que si ce workflow est au vert.

## Aperçu local (facultatif)

```
gem install jekyll -v 3.10.0 kramdown-parser-gfm webrick
jekyll serve
```
puis ouvrir <http://127.0.0.1:4000/>.

## Relations entre contenus

Les liens entre axes, publications, projets, doctorants et plateformes sont calculés à
partir de champs d'identifiants (`axes`, `students`, `projects`, `platforms`, `publications`) :
ajouter `axes: [axe-02]` à une publication suffit à la faire apparaître dans l'axe 02,
dans le filtre de la page Publications et dans le tableau des relations.

## Informations non publiées

Une entrée portant `draft: true` reste dans les données mais n'apparaît pas sur le site
(informations en attente de validation).

## Schémas, carte et confidentialité (phase 5)

- `_data/diagrams.yml` : libellés FR/EN des schémas SVG inline (`_includes/diagrams/*.html`), dessinés pour ce site ; ils thématisent clair/sombre via les variables CSS.
- `_data/geo.yml` + `_includes/diagrams/map-land.html` : carte des collaborations (projection conique conforme, fond Natural Earth via `world-atlas`), générée hors dépôt. Chaque lien correspond à un élément du site ; une co-publication ponctuelle n'est pas représentée comme un partenariat.
- `research_axes.yml` → `results` : uniquement des valeurs tirées de publications parues (champ `pub` obligatoire).
- `publications.yml` : `rank` conservé mais non affiché ; `hal` et `pdf` facultatifs. Export BibTeX/RIS côté client.
- Le dépôt est **public** : `draft: true` masque une entrée du site mais pas du dépôt. Les notes internes (`A_CONFIRMER.md`, `private/`) sont exclues par `.gitignore` et ne doivent jamais être versionnées.
