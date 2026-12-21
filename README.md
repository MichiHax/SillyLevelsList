# Silly Levels List (SILL)

[View the rankings](https://michihax.github.io/SillyLevelsList/)

Impossible Geometry Dash levels by MichiHax, ranked from hardest to easiest.

## Updating the list

Edit [levels.js](levels.js). Move a whole entry to change its rank. The first entry is #1. The page calculates ranks, the top three badges and the total automatically.

For a new entry, include the level name, TPS, YouTube video ID and either a public level ID or the name of a file in [levels](levels/). Add a silent loop and a still image in [assets/previews](assets/previews/), named after the YouTube video ID with the extensions `.mp4` and `.webp`. The current previews are 640 × 316.

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and visit [localhost](http://127.0.0.1:8000/). The site uses browser modules and needs no build step.

GitHub Pages serves the repository root. The font licenses for Outfit and Archivo Black are included in [assets/fonts](assets/fonts/).
