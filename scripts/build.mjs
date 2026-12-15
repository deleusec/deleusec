// Génère le dessin du haut de page : mon parcours de 2019 à aujourd'hui.
// Deux fichiers sortent, un pour le thème sombre de GitHub et un pour le
// thème clair.
//
//   npm install
//   npm run build
//
// GitHub n'accepte ni CSS ni police dans un README. Tout le texte est donc
// converti en tracés : le dessin s'affiche pareil partout, sans rien charger.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = fontkit.openSync(join(root, 'scripts/fonts/Archivo.ttf'));

// ---------------------------------------------------------------------------
// Le contenu. C'est ici qu'on ajoute une étape ou qu'on change un texte.
// ---------------------------------------------------------------------------

const NOM = ['Corentin', 'Deleuse'];
const SOUS_TITRE = ['Développeur React / TypeScript', 'avec une expérience full-stack'];
const SOUS_TITRE_COURT = 'React / TypeScript et full-stack'; // sur petit écran

const DEPART = 2019.67; // septembre 2019, l'entrée à l'IUT
// Aujourd'hui avance tout seul : il suffit de régénérer le dessin.
const maintenant = new Date();
const AUJOURDHUI = maintenant.getFullYear() + (maintenant.getMonth() + maintenant.getDate() / 31) / 12;

// Chaque sommet est un diplôme. Sa hauteur est le niveau d'études : bac+2, +3, +5.
const DIPLOMES = [
  { quand: 2021.5, niveau: 2, nom: 'DUT MMI', lieu: 'IUT de Chambéry, 2021', court: 'DUT MMI' },
  { quand: 2022.5, niveau: 3, nom: 'Bachelor Développeur Web', lieu: 'MyDigitalSchool, 2022', court: 'Bachelor' },
  { quand: 2025.5, niveau: 5, nom: 'Master Lead Développeur Full Stack', lieu: 'IIM Digital School, 2025', court: 'Master' },
];
const ICI = { niveau: 6.45, nom: 'SynBird', lieu: 'depuis 2025', court: 'SynBird' };

// La forme de la courbe entre les sommets. Seuls les sommets ont une valeur
// réelle, les creux ne servent qu'au dessin.
const RELIEF = [
  [DEPART, 0.3],
  [2021.5, 2],
  [2021.84, 1.02],
  [2022.5, 3],
  [2022.98, 1.5],
  [2023.4, 1.86],
  [2023.68, 1.62],
  [2025.5, 5],
  [2025.97, 3.4],
  [AUJOURDHUI, ICI.niveau],
  [AUJOURDHUI + 0.94, ICI.niveau + 1.45], // la suite, pas encore tracée
];

// ---------------------------------------------------------------------------
// Les couleurs. Le bleu vient du fond de ma photo de profil, le rose est
// celui de Repster. Une seule couleur vive : le tracé.
// ---------------------------------------------------------------------------

const THEMES = {
  dark: {
    fond: '#0d1117',
    encre: '#e9ebff',
    discret: '#a3a8d6',
    filet: '#4a4f85',
    route: '#f43f5e',
    bandes: ['#1b1f5c', '#232879', '#2c3296', '#363cb3', '#4046cf', '#5158e6', '#6e74f0', '#8e93f6'],
  },
  light: {
    fond: '#ffffff',
    encre: '#14163a',
    discret: '#54588a',
    filet: '#b9bce0',
    route: '#e11d48',
    bandes: ['#e6e8ff', '#d3d6ff', '#bcc0fd', '#a3a8f8', '#878df1', '#6b71e8', '#5157dc', '#3d43cc'],
  },
};

// ---------------------------------------------------------------------------
// Géométrie
// ---------------------------------------------------------------------------

const W = 880;
const H = 492;
const SOL = 446; // la ligne de base du relief
const UNITE = 44; // hauteur d'une année d'études
const X_DEPART = 2;
const X_ICI = 800;
const PX_PAR_AN = (X_ICI - X_DEPART) / (AUJOURDHUI - DEPART);

const X = (t) => X_DEPART + (t - DEPART) * PX_PAR_AN;
const Y = (h) => SOL - h * UNITE;
const r = (n) => Math.round(n * 100) / 100;

// Un hasard reproductible : le relief est le même à chaque génération.
function hasard(graine) {
  let a = graine;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bruit(graine, pas) {
  const alea = hasard(graine);
  const valeurs = Array.from({ length: 400 }, () => alea() * 2 - 1);
  return (x) => {
    const p = x / pas;
    const i = Math.floor(p);
    const f = p - i;
    const lisse = f * f * (3 - 2 * f);
    return valeurs[i % 400] * (1 - lisse) + valeurs[(i + 1) % 400] * lisse;
  };
}

// La ligne de crête : on relie les points du relief, puis on ajoute de petites
// aspérités qui s'annulent sur chaque point connu.
function crete() {
  const gros = bruit(7, 30);
  const fin = bruit(23, 8);
  const points = [];
  for (let i = 0; i < RELIEF.length - 1; i++) {
    const [t0, h0] = RELIEF[i];
    const [t1, h1] = RELIEF[i + 1];
    const x0 = X(t0);
    const x1 = X(t1);
    const n = Math.max(2, Math.round((x1 - x0) / 6));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      const doux = u * u * (3 - 2 * u);
      const pente = h0 + (h1 - h0) * (0.35 * u + 0.65 * doux);
      const x = x0 + (x1 - x0) * u;
      const enveloppe = Math.sin(Math.PI * u) ** 0.6;
      const ampleur = Math.min(0.17, 0.05 + (x1 - x0) / 900);
      const h = pente + (gros(x) * 0.6 + fin(x) * 0.4) * ampleur * enveloppe;
      points.push([x, Y(h)]);
    }
  }
  const [tFin, hFin] = RELIEF.at(-1);
  points.push([X(tFin), Y(hFin)]);
  return points;
}

// ---------------------------------------------------------------------------
// Texte converti en tracés
// ---------------------------------------------------------------------------

const instances = new Map();
function instance(wght, wdth) {
  const cle = `${wght}/${wdth}`;
  if (!instances.has(cle)) instances.set(cle, font.getVariation({ wght, wdth }));
  return instances.get(cle);
}

function texte(chaine, { x, y, taille, wght = 500, wdth = 100, ancre = 'debut', approche = 0, bordFranc = false }) {
  const inst = instance(wght, wdth);
  const run = inst.layout(chaine);
  const e = taille / font.unitsPerEm;
  const espace = approche * font.unitsPerEm;
  let plume = 0;
  const glyphes = run.glyphs.map((glyphe, i) => {
    const pos = run.positions[i];
    const place = { glyphe, x: plume + pos.xOffset, y: pos.yOffset };
    plume += pos.xAdvance + espace;
    return place;
  });
  // bordFranc : on cale l'encre de la première lettre sur x, pas sa boîte.
  const retrait = bordFranc ? run.glyphs[0].bbox.minX : 0;
  const largeur = (plume - espace - retrait) * e;
  const origine = (ancre === 'fin' ? x - largeur : ancre === 'milieu' ? x - largeur / 2 : x) - retrait * e;
  const d = glyphes
    .map((g) => g.glyphe.path.scale(e, -e).translate(origine + g.x * e, y - g.y * e).toSVG())
    .join('')
    .replace(/-?\d+\.\d+/g, (n) => String(Math.round(n * 10) / 10));
  return { d, largeur };
}

const trace = (chaine, options, classe) => `<path class="${classe}" d="${texte(chaine, options).d}"/>`;

// ---------------------------------------------------------------------------
// Assemblage
// ---------------------------------------------------------------------------

function dessin(theme) {
  const c = THEMES[theme];
  const ligne = crete();
  const iIci = ligne.findIndex(([x]) => x >= X_ICI - 0.01);
  const parcouru = ligne.slice(0, iIci + 1);
  const suite = ligne.slice(iIci);

  const chemin = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('');

  // Longueur cumulée, pour faire apparaître chaque repère quand le tracé y passe.
  const longueurs = [0];
  for (let i = 1; i < parcouru.length; i++) {
    const [x0, y0] = parcouru[i - 1];
    const [x1, y1] = parcouru[i];
    longueurs.push(longueurs[i - 1] + Math.hypot(x1 - x0, y1 - y0));
  }
  const total = longueurs.at(-1);
  const DUREE = 2.6;
  const delai = (x) => {
    const i = parcouru.findIndex(([px]) => px >= x - 0.01);
    return r(0.25 + (longueurs[Math.max(0, i)] / total) * DUREE);
  };

  // Le relief est rempli par bandes : une bande par année d'études.
  const ECART = 6; // le vide entre la route et le relief
  const masse = `${chemin(parcouru.map(([x, y]) => [x, y + ECART]))}L${X_ICI} ${SOL}L${X_DEPART} ${SOL}Z`;
  const bandes = c.bandes
    .map((couleur, k) => `<rect x="0" y="${Y(k + 1)}" width="${W}" height="${UNITE + 0.5}" fill="${couleur}"/>`)
    .join('');

  // L'axe des années.
  const annees = [];
  for (let an = Math.floor(DEPART); an <= Math.floor(AUJOURDHUI); an++) {
    const debut = Math.max(X(an), X_DEPART);
    const fin = Math.min(X(an + 1), X_ICI);
    if (X(an) > X_DEPART) annees.push(`<path class="filet" d="M${r(X(an))} ${SOL + 8}v7"/>`);
    // Une année entamée (la première) est trop étroite pour centrer son chiffre :
    // on le cale alors sur le bord gauche pour qu'il ne sorte pas du dessin.
    const etiquette = (taille, wdth, y, classe) => {
      const large = texte(String(an), { x: 0, y, taille, wght: 500, wdth }).largeur;
      const x = Math.max((debut + fin) / 2, large / 2);
      return trace(String(an), { x, y, taille, wght: 500, wdth, ancre: 'milieu' }, `discret ${classe}${an % 2 ? '' : ' pair'}`);
    };
    annees.push(etiquette(15, 88, SOL + 34, 'fin'), etiquette(27, 80, SOL + 44, 'gros'));
  }

  // Les repères : un trait, un point sur la route, un nom.
  const reperes = DIPLOMES.map((col, i) => {
    const x = X(col.quand);
    const y = Y(col.niveau);
    const haut = y - [76, 92, 62][i];
    const aGauche = i !== 1;
    const tx = aGauche ? x - 9 : x + 9;
    const ancre = aGauche ? 'fin' : 'debut';
    return `<g class="repere" style="animation-delay:${delai(x)}s">
      <path class="filet" d="M${r(x)} ${r(y - 11)}V${r(haut)}"/>
      <circle class="point" cx="${r(x)}" cy="${r(y)}" r="5.5"/>
      <g class="fin">
        ${trace(col.nom, { x: tx, y: haut + 15, taille: 20, wght: 650, wdth: 84, ancre }, 'encre')}
        ${trace(col.lieu, { x: tx, y: haut + 35, taille: 15, wght: 450, wdth: 88, ancre }, 'discret')}
        ${trace(`Bac+${col.niveau}`, { x: tx, y: haut + 54, taille: 15, wght: 450, wdth: 88, ancre }, 'discret')}
      </g>
      <g class="gros">
        ${trace(col.court, { x: tx, y: haut + 22, taille: 30, wght: 650, wdth: 80, ancre }, 'encre')}
      </g>
    </g>`;
  }).join('\n');

  const xi = X_ICI;
  const yi = Y(ICI.niveau);
  const ici = `<g class="repere" style="animation-delay:${r(0.25 + DUREE)}s">
      <circle class="onde" cx="${xi}" cy="${r(yi)}" r="8"/>
      <circle class="ici" cx="${xi}" cy="${r(yi)}" r="7.5"/>
      <g class="fin">
        ${trace(ICI.nom, { x: xi - 20, y: yi - 16, taille: 20, wght: 650, wdth: 84, ancre: 'fin' }, 'encre')}
        ${trace(ICI.lieu, { x: xi - 20, y: yi + 4, taille: 15, wght: 450, wdth: 88, ancre: 'fin' }, 'discret')}
      </g>
      <g class="gros">
        ${trace(ICI.court, { x: xi - 22, y: yi - 4, taille: 30, wght: 650, wdth: 80, ancre: 'fin' }, 'encre')}
      </g>
    </g>`;

  const nom = NOM.map((mot, i) =>
    trace(mot, { x: 0, y: 64 + i * 77, taille: 84, wght: 800, wdth: 125, approche: -0.012, bordFranc: true }, 'encre'),
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">Corentin Deleuse, développeur React / TypeScript avec une expérience full-stack</title>
<desc id="d">Mon parcours de 2019 à aujourd'hui, dessiné comme une courbe qui monte : DUT MMI à l'IUT de Chambéry en 2021, Bachelor Développeur Web à MyDigitalSchool en 2022, Master Lead Développeur Full Stack à l'IIM Digital School en 2025, puis SynBird depuis 2025.</desc>
<style>
  .encre { fill: ${c.encre} }
  .discret { fill: ${c.discret} }
  .filet { fill: none; stroke: ${c.filet}; stroke-width: 1.25 }
  .route, .suite { fill: none; stroke: ${c.route}; stroke-width: 3.5; stroke-linejoin: round; stroke-linecap: round }
  .suite { stroke-dasharray: 0.1 9.5 }
  .point { fill: ${c.fond}; stroke: ${c.route}; stroke-width: 3 }
  .ici { fill: ${c.route} }
  .onde { fill: none; stroke: ${c.route}; stroke-width: 2; opacity: 0; transform-box: fill-box; transform-origin: center }
  .gros { display: none }

  .route { stroke-dasharray: 1; animation: tracer ${DUREE}s linear 0.25s both }
  .repere, .suite { animation: poser 0.45s ease-out both }
  .suite { animation-delay: ${r(0.25 + DUREE)}s }
  .onde { animation: onde 2.8s ease-out ${r(0.6 + DUREE)}s infinite }
  @keyframes tracer { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
  @keyframes poser { from { opacity: 0 } to { opacity: 1 } }
  @keyframes onde { from { opacity: 0.7; transform: scale(1) } 70%, to { opacity: 0; transform: scale(3.2) } }

  /* Sur un petit écran le dessin rétrécit : on garde moins de texte, plus gros. */
  @media (max-width: 600px) {
    .fin { display: none }
    .gros { display: inline }
    .gros.pair { display: none }
  }
  @media (prefers-reduced-motion: reduce) {
    .route, .repere, .suite, .onde { animation: none }
  }
</style>
<clipPath id="relief"><path d="${masse}"/></clipPath>
${nom}
${SOUS_TITRE.map((ligne, i) => trace(ligne, { x: 1, y: 180 + i * 26, taille: 21, wght: 450, wdth: 100 }, 'discret fin')).join('\n')}
${trace(SOUS_TITRE_COURT, { x: 1, y: 190, taille: 31, wght: 450, wdth: 92 }, 'discret gros')}
<g clip-path="url(#relief)">${bandes}</g>
<path class="route" pathLength="1" d="${chemin(parcouru)}"/>
<path class="suite" d="${chemin(suite)}"/>
${annees.join('\n')}
${reperes}
${ici}
</svg>
`;
}

mkdirSync(join(root, 'assets'), { recursive: true });
for (const theme of Object.keys(THEMES)) {
  const fichier = join(root, `assets/profil-${theme}.svg`);
  const svg = dessin(theme);
  writeFileSync(fichier, svg);
  console.log(`${fichier}  ${(svg.length / 1024).toFixed(1)} Ko`);
}
