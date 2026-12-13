// Proposition de direction artistique « Application » (planche des visuels, 12/12/2026).
// L'affiche : des aplats de la palette de l'app, sans texture, comme une affiche de voyage Art déco. L'image occupe le
// haut de la carte à la couleur du deck (soleil de sable doré, montagnes en deux tons, en attendant l'illustration) ;
// le nom s'y écrit en grand, en petites capitales crème, sous le type en capitales étroites espacées. À gauche, une
// colonne d'encre, rayée des fins traits en biais du dos et bordée d'or, porte tous les chiffres : rareté, coûts, ATK,
// PV. Dessous, le papier crème de l'app pour les grilles et le texte. Le dos garde la nuit de l'app et le logo.

import { NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS } from '../moteur/types.ts';
import type { Deck } from '../moteur/types.ts';
import { decor, decorPartage, echapper, famillesCadre, gabaritDe, motif, notation } from './carte.ts';
import type { CarteDuDos, Fiche, Gabarit, OptionsCarte } from './carte.ts';
import { cleFamilles, svg } from './dessin.ts';
import type { Famille } from './dessin.ts';
import { LOGO_ERASER } from './logo-eraser.ts';

export interface Theme {
  id: string;
  carte?: (f: Fiche, o: OptionsCarte) => string;
  defs?: () => string;
  pastille?: (genre: 'passif' | 'actif', etat?: 'neutre' | 'disponible' | 'utilise') => string;
  surcouche?: (f: Fiche, o: OptionsCarte) => string;
  dos?: (famille: Famille, nom: string, carte?: CarteDuDos, variante?: string) => string;
  grain?: boolean;
  tailles?: { nom?: number; texte?: number; texteSort?: number; ambiance?: number };
}

const n2 = (v: number) => Number(v.toFixed(2));

// La palette de l'application.
const CARTE = '#FAF7EF', TEXTE = '#211E1A', BORDEAUX = '#7F3430', SECONDAIRE = '#E6DDCC';
const NUIT = '#191817', SURVOL = '#2C2925', OR = '#D3A96A', OR_ANNEAU = '#B78B55', TEXTE_NUIT = '#EEE7DA';
const BRONZE = '#927640';
/** Le bronze des ombres du logo, pour le cadre du dos. */
const BRONZE_LOGO = '#9a7a3e';

/** La couleur de chaque deck : exactement la teinte des vagues de l'image (le « milieu » des camaïeux du Dark Tarot),
 * pour les coûts, les grilles, les niveaux et le dos. */
const DECK_C: Record<Famille, string> = {
  khim_tay: '#7c5a8c', hera: '#9a4430', filitus: '#6f7a3a', renanda: '#4f7f78', universelles: '#8a5f33', neutre: '#8a5f33',
};

const TITRE = "font-family:'IM Fell English SC',serif;";
const LIBELLE = "font-family:'Barlow Semi Condensed',sans-serif;font-weight:600;";

/** Géométrie de l'affiche : la colonne d'encre à gauche, l'image en haut à droite jusqu'à HAUT, le papier dessous. */
/** Les grilles des pions : cases de 9, à x 78 et 192, sous l'image à H + 30. */
const GC = 9, GX = [78, 194], GY = 30;
/** Le premier rond des coûts, en haut de la colonne (sous le libellé « COÛT »). */
const COUT_Y = 52;
/** La largeur du filet de métal entre la colonne et le reste de la carte. */
const FILET = 4;
const COL = 58, SABLE = '#F6D49B', ROSE = '#E89186';

/** Le métal des filets selon la rareté : fer pour une commune, cuivre pour une rare, or pour une épique, en métal poli
 * (dégradé). Il remplace le laiton beige : filet de la colonne, séparations des hybrides, libellés de la colonne,
 * losanges de rareté et ligne de type (style.css). Les autres manières essayées le 13/12/2026 restent possibles :
 * « plat » (une teinte par métal) et « filets » (libellés et ligne de type en sable). */
const METAL: string = 'degrade';
type Metal = 'fer' | 'cuivre' | 'or';
const METAUX: Record<Metal, { plat: string; clair: string; stops: string[] }> = {
  fer: { plat: '#9C978E', clair: '#C9C4BA', stops: ['#DAD5CB', '#77726A', '#BCB7AD', '#5E5A54', '#D0CBC1'] },
  cuivre: { plat: '#B8643E', clair: '#E39A74', stops: ['#F3AE88', '#93452A', '#DA8460', '#74311A', '#EBA27C'] },
  or: { plat: OR, clair: SABLE, stops: ['#F7E2A4', '#A9802F', '#E6C27A', '#8C6620', '#F4DA98'] },
};
/** Le métal des filets posés sur le papier : un dégradé horizontal sans ses arrêts les plus clairs, pour se lire sur
 * le crème ; en full art, le métal ordinaire sur le verre fumé. */
const METAUX_PAPIER: Record<Metal, string[]> = {
  fer: ['#77726A', '#BCB7AD', '#5E5A54', '#9C978E', '#77726A'],
  cuivre: ['#93452A', '#DA8460', '#74311A', '#B8643E', '#93452A'],
  or: ['#A9802F', '#E6C27A', '#8C6620', '#D3A96A', '#A9802F'],
};
const peintPapier = (m: Metal, fa = false) => (fa ? peint(m) : `url(#ap-mp-${m})`);
const metalDe = (r: string): Metal => (r === 'Épique' ? 'or' : r === 'Rare' ? 'cuivre' : 'fer');
/** La peinture d'un élément de métal : un filet, ou un élément clair (losange, libellé). */
const peint = (m: Metal, clair = false) => (METAL === 'plat' ? METAUX[m][clair ? 'clair' : 'plat'] : `url(#ap-m-${m})`);
const peintLibelle = (m: Metal) => (METAL === 'filets' ? OR : peint(m, true));
const HAUT: Record<Gabarit, number> = { grilles: 196, sort: 282, plein: 230 };

/** Les encres du panneau : celles de l'app sur le papier ; en full art, crème sur le verre fumé (portée en rose,
 * étiquettes et filets d'or). */
type Encres = { encre: string; portee: string; case: string; etiquette: string; filet: string };
const ENCRES_PAPIER: Encres = { encre: TEXTE, portee: BORDEAUX, case: SECONDAIRE, etiquette: BRONZE, filet: TEXTE };
const ENCRES_VERRE: Encres = { encre: TEXTE_NUIT, portee: '#E89186', case: 'rgba(238,231,218,.14)', etiquette: OR, filet: 'rgba(211,169,106,.7)' };

const libelle = (x: number, y: number, texte: string, couleur: string, ancre = 'middle', taille = 7.6, ls = 1.8) => `<text x="${x}" y="${y}" text-anchor="${ancre}" style="${LIBELLE}font-size:${taille}px;letter-spacing:${ls}px;fill:${couleur}">${texte}</text>`;
const chiffre = (x: number, y: number, t: string, couleur: string, taille = 28, ancre = 'middle') => `<text x="${x}" y="${y}" text-anchor="${ancre}" style="${LIBELLE}font-size:${taille}px;fill:${couleur}">${echapper(t)}</text>`;

/** Le fond de l'image, repris du Dark Tarot : camaïeu du deck, voile, rubans de fumée et grain, des rayons de lumière venus d'au-dessus de la carte, puis les rubans de fumée par-dessus. */
type Camaieu = { fond: string; ombre: string; milieu: string; lumiere: string };
const CAMAIEUX: Record<Famille, Camaieu> = {
  khim_tay: { fond: '#2a2030', ombre: '#4a3557', milieu: '#7c5a8c', lumiere: '#c7a6c9' },
  hera: { fond: '#2c1814', ombre: '#5a241b', milieu: '#9a4430', lumiere: '#e0a06e' },
  filitus: { fond: '#22261a', ombre: '#3e4624', milieu: '#6f7a3a', lumiere: '#c8c27a' },
  renanda: { fond: '#172625', ombre: '#2a4744', milieu: '#4f7f78', lumiere: '#a9cdb8' },
  universelles: { fond: '#2a2019', ombre: '#4d3522', milieu: '#8a5f33', lumiere: '#d6a65e' },
  neutre: { fond: '#2a2019', ombre: '#4d3522', milieu: '#8a5f33', lumiere: '#d6a65e' },
};
/** Couleurs d'essai pour d'autres dos de decks, sans deck attaché ; même construction de camaïeu. */
const AUTRES_CAMAIEUX: Record<string, Camaieu> = {
  'jaune-orange': { fond: '#2c2010', ombre: '#5e3f12', milieu: '#b07a22', lumiere: '#f0c870' },
  rose: { fond: '#2c1a20', ombre: '#5a2c3c', milieu: '#a85a74', lumiere: '#eab0c0' },
  'gris-fonce': { fond: '#1b1a19', ombre: '#353331', milieu: '#5a5754', lumiere: '#aaa59d' },
  'gris-clair': { fond: '#4a4844', ombre: '#6e6b65', milieu: '#a6a198', lumiere: '#ece7dc' },
};
const camaieu = (f: string): Camaieu => AUTRES_CAMAIEUX[f] ?? CAMAIEUX[f as Famille];
const NOIR_DT = '#0d0b0a';
function hasard(graine: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < graine.length; i++) h = Math.imul(h ^ graine.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Les mêmes dessins que le Dark Tarot (image de x 24 à 296, de y 36 à bas), étirés sur l'image de l'affiche.
/** Le fond et son voile, sous les rayons. */
function fondDT(f: string, bas: number): string {
  const c = camaieu(f), X0 = 24, X1 = 296, HT = 36;
  return `<rect x="${X0 - 40}" y="${HT - 40}" width="${X1 - X0 + 80}" height="${bas - HT + 80}" fill="${c.fond}"/><rect x="${X0 - 40}" y="${HT}" width="${X1 - X0 + 80}" height="${bas - HT}" fill="url(#ap-voile)"/>`;
}
/** Les vagues, par-dessus les rayons. */
function peinture(f: string, bas: number, r: () => number, nb = 4, haut = 56, masque = false): string {
  const c = camaieu(f), X0 = 24, X1 = 296;
  let s = '';
  for (let i = 0; i < nb; i++) {
    const y = haut + r() * (bas - 20 - haut), l = 8 + r() * 12, sens = r() > 0.5 ? 1 : -1;
    const d = `M${X0 - 20} ${n2(y)} C${n2(70 + r() * 40)} ${n2(y - sens * (30 + r() * 40))} ${n2(150 + r() * 40)} ${n2(y + sens * (40 + r() * 40))} ${n2(220 + r() * 30)} ${n2(y - sens * 10)} S${X1 + 20} ${n2(y + sens * (20 + r() * 30))} ${X1 + 30} ${n2(y - sens * 20)}`;
    if (masque) { s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${n2(l + 3)}"/>`; continue; }
    s += `<path d="${d}" fill="none" stroke="${c.ombre}" stroke-width="${n2(l + 3)}" opacity=".9"/><path d="${d}" fill="none" stroke="${i % 2 ? c.milieu : c.ombre}" stroke-width="${n2(l)}"/>`;
    s += `<path d="${d}" fill="none" stroke="${c.lumiere}" stroke-width="1.1" opacity=".75" transform="translate(0 ${n2(-l / 2 + 1)})"/><path d="${d}" fill="none" stroke="${NOIR_DT}" stroke-width="1" opacity=".6" transform="translate(0 ${n2(l / 2 - 0.5)})"/>`;
  }
  return s;
}
function image(familles: readonly Famille[], H: number, cle: string, X0 = COL, plein = false, m: Metal = 'or'): string {
  const n = familles.length, W = 320 - X0, id = `ap-bloc-${cle}`;
  const limite = (i: number) => X0 + (W * i) / n;
  const bande = (i: number) => {
    const g0 = i === 0 ? `${X0} 0` : `${n2(limite(i) + 46)} 0`, g1 = i === 0 ? `${X0} ${H}` : `${n2(limite(i) - 46)} ${H}`;
    const d0 = i === n - 1 ? `330 0` : `${n2(limite(i + 1) + 46)} 0`, d1 = i === n - 1 ? `330 ${H}` : `${n2(limite(i + 1) - 46)} ${H}`;
    return `M${g0} L${d0} L${d1} L${g1}Z`;
  };
  // Le dessin du Dark Tarot (36 à bas, 272 de large) est mis à l'échelle de l'image de l'affiche (0 à H, 262 de large).
  // En full art, le dessin garde ses proportions et descend sur toute la hauteur de la carte.
  const k = W / 272, bas = plein ? 36 + H / k : 206, ky = plein ? k : H / (bas - 36);
  const cadre = `transform="translate(${X0} 0) scale(${n2(k)} ${n2(ky)}) translate(-24 -36)"`;
  // Les rayons de lumière partent d'au-dessus de la carte : on ne voit pas où ils se rejoignent.
  const rayons = (c: string) => {
    const cx = n2(X0 + W / 2), cy = -150, R = H + 420, nb = 52;
    let t = '';
    for (let i = 0; i < nb; i++) {
      const a0 = Math.PI * (0.06 + (i / nb) * 0.88), a1 = Math.PI * (0.06 + ((i + 0.5) / nb) * 0.88);
      t += `<path d="M${cx} ${cy} L${n2(cx + Math.cos(a0) * R)} ${n2(cy + Math.sin(a0) * R)} L${n2(cx + Math.cos(a1) * R)} ${n2(cy + Math.sin(a1) * R)}Z" fill="${c}" opacity=".07"/>`;
    }
    return t;
  };
  let s = `<clipPath id="${id}"><rect x="${X0}" y="0" width="${W}" height="${H}"/></clipPath><g clip-path="url(#${id})">`;
  familles.forEach((f, i) => {
    const dessin = `<g ${cadre}>${fondDT(f, bas)}</g>${rayons(CAMAIEUX[f].lumiere)}<g ${cadre}>${peinture(f, bas, hasard(`${f}|${H}`), plein ? 8 : 4)}</g>`;
    s += n === 1 ? dessin : `<clipPath id="${id}-${i}"><path d="${bande(i)}"/></clipPath><g clip-path="url(#${id}-${i})">${dessin}</g>`;
  });
  for (let i = 1; i < n; i++) s += `<path d="M${n2(limite(i) + 46)} 0 L${n2(limite(i) - 46)} ${H}" stroke="${peint(m)}" stroke-width="${METAL === 'plat' ? 1 : 1.4}"/>`;
  s += `<rect x="${X0}" width="${W}" height="${H}" fill="url(#ap-grain)" opacity=".6"/>`;
  return s + '</g>';
}

/** Ce qui ne change pas d'une carte à l'autre de mêmes decks et même gabarit. */
function fond(familles: readonly Famille[], gabarit: Gabarit, ambiance: boolean, fa = false, m: Metal = 'or'): string {
  // Les étiquettes du panneau, son séparateur et le filet sous l'image prennent aussi le métal de la rareté.
  const etiquette = peintPapier(m, fa);
  const cle = `${cleFamilles(familles)}-${gabarit}`.replace(/[^\w-]/g, '_'), H = HAUT[gabarit];
  // Le papier n'est posé que sous l'image : deux couches arrondies l'une sur l'autre laisseraient un liseré clair aux coins.
  let s = '<g clip-path="url(#ap-carte)">';
  if (fa) {
    // Full art : l'image sous toute la carte ; le panneau du texte et la colonne deviennent du verre fumé.
    s += image(familles, 448, `${cle}-fa-${m}`, 0, true, m);
    s += `<rect x="${COL}" y="${H}" width="${320 - COL}" height="${448 - H}" fill="${NUIT}" opacity=".76"/><rect x="${COL}" y="${H}" width="${320 - COL}" height="1" fill="${peint(m)}" opacity=".85"/>`;
    s += `<rect width="${COL}" height="448" fill="${NUIT}" opacity=".62"/><rect width="${COL}" height="448" fill="url(#ap-hachures-nuit)"/><rect x="${COL}" width="${FILET}" height="448" fill="${peint(m)}"/>`;
  } else {
    s += `<rect x="${COL}" y="${H}" width="${320 - COL}" height="${448 - H}" fill="${CARTE}"/>${image(familles, H, `${cle}-${m}`, COL, false, m)}`;
    // La colonne d'encre, rayée comme le dos, bordée d'un filet d'or.
    s += `<rect width="${COL}" height="448" fill="${NUIT}"/><rect width="${COL}" height="448" fill="url(#ap-hachures-nuit)"/><rect x="${COL}" width="${FILET}" height="448" fill="${peint(m)}"/>`;
  }
  s += libelle(29, COUT_Y - 22, 'COÛT', peintLibelle(m));
  if (gabarit === 'grilles') {
    s += libelle(29, 344, 'ATK', peintLibelle(m)) + libelle(29, 398, 'PV', peintLibelle(m));
    s += libelle(GX[0] + 31.5, H + 19, 'DÉPLACEMENT', etiquette) + libelle(GX[1] + 31.5, H + 19, 'PORTÉE', etiquette);
    s += `<path d="M76 ${H + 110} H304" stroke="${peintPapier(m, fa)}" stroke-width="1.6"/>`;
  } else if (gabarit === 'plein') s += libelle(29, 398, 'PV', peintLibelle(m));
  if (ambiance) s += `<path d="M76 400 H112" stroke="${peintPapier(m, fa)}" stroke-width="1.6"/>`;
  if (!fa) s += `<rect x="${COL}" y="${H - 0.8}" width="${320 - COL}" height="1.6" fill="${peint(m)}"/>`;
  return s + '</g>';
}

/** Grille de déplacement ou de portée : des cases franches, le déplacement à la couleur du deck, la portée cerclée de
 * bordeaux. */
function grille(x: number, y: number, c: number, m: ReturnType<typeof motif>, genre: 'dep' | 'por', deck: string, e: Encres = ENCRES_PAPIER): string {
  let s = '';
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const dx = i - 3, dy = 3 - j, X = n2(x + i * c), Y = n2(y + j * c);
    if (!dx && !dy) s += `<circle cx="${n2(X + c / 2)}" cy="${n2(Y + c / 2)}" r="${n2(c * 0.38)}" fill="${e.encre}"/>`;
    else if (m.marquee(dx, dy)) s += genre === 'dep' ? `<rect x="${n2(X + 0.6)}" y="${n2(Y + 0.6)}" width="${n2(c - 1.2)}" height="${n2(c - 1.2)}" fill="${deck}"/>`
      : `<rect x="${n2(X + 0.9)}" y="${n2(Y + 0.9)}" width="${n2(c - 1.8)}" height="${n2(c - 1.8)}" fill="none" stroke="${e.portee}" stroke-width="1.1"/><circle cx="${n2(X + c / 2)}" cy="${n2(Y + c / 2)}" r="1.1" fill="${e.portee}"/>`;
    else s += `<rect x="${n2(X + 1)}" y="${n2(Y + 1)}" width="${n2(c - 2)}" height="${n2(c - 2)}" fill="${e.case}"/>`;
  }
  for (const [dx, dy] of m.fleches) {
    const k = dx && dy ? 3.95 : 4.2, cx = x + 3.5 * c + dx * k * c, cy = y + 3.5 * c - dy * k * c, a = (Math.atan2(-dy, dx) * 180) / Math.PI;
    s += `<path transform="translate(${n2(cx)} ${n2(cy)}) rotate(${n2(a)}) scale(${n2(c / 6.4)})" d="M-2.2 -2.8 L2.4 0 L-2.2 2.8Z" fill="${genre === 'dep' ? e.encre : e.portee}"/>`;
  }
  return s;
}

/** La rareté : un fanion d'encre accroché au haut de l'image, à droite, bordé du métal de la rareté, comme un bout de
 * la colonne ; un losange dedans. Commune : le losange vide, un contour épais de fer. Rare : plein, de cuivre. Épique :
 * plein, d'or, dans un second losange en filet (un halo), et un second filet d'or dans le fanion (retenu le 13/12/2026). */
const formeGemme = (x: number, y: number, a: number) => `M${x} ${n2(y - a)} L${n2(x + a * 0.78)} ${y} L${x} ${n2(y + a)} L${n2(x - a * 0.78)} ${y}Z`;
function gemme(r: string, masque = false): string {
  const m = metalDe(r), metal = masque ? '#fff' : `url(#ap-g-${m})`, filet = masque ? '#fff' : peint(m);
  const x = 284, y = 23, bord = `M${x - 14} 0 V38 L${x} 49 L${x + 14} 38 V0`;
  let s = masque ? '' : `<path d="${bord}Z" fill="${NUIT}"/><path d="${bord}Z" fill="url(#ap-hachures-nuit)"/>`;
  s += `<path d="${bord}" fill="none" stroke="${filet}" stroke-width="1.4" stroke-linejoin="miter"/>`;
  if (m === 'fer') s += `<path d="${formeGemme(x, y, 6.55)}" fill="none" stroke="${metal}" stroke-width="1.9" stroke-linejoin="miter"/>`;
  else if (m === 'cuivre') s += `<path d="${formeGemme(x, y, 7.5)}" fill="${metal}"/>`;
  else {
    s += `<path d="M${x - 11} 0 V36.4 L${x} 45 L${x + 11} 36.4 V0" fill="none" stroke="${filet}" stroke-width=".7" stroke-linejoin="miter"/>`;
    s += `<path d="${formeGemme(x, y, 6)}" fill="${metal}"/><path d="${formeGemme(x, y, 10.5)}" fill="none" stroke="${metal}" stroke-width="1"/>`;
  }
  return masque ? s : `<g data-info="Rareté : ${echapper(r)}.">${s}</g>`;
}

/** Les coûts, empilés dans la colonne : un rond à la couleur du deck par faveur, un rond de sable pour les PO. */
function couts(f: Fiche): string {
  const liste: { n: string; d: Deck | null }[] = [];
  for (const d of DECKS) { const n = f.coutFaveurs[d]; if (n !== undefined) liste.push({ n: String(n), d }); }
  if (f.coutDollars) liste.push({ n: String(f.coutDollars), d: null });
  let s = '';
  liste.forEach((e, i) => {
    const cy = COUT_Y + i * 34, info = e.d ? `${e.n} faveur${e.n === '1' ? '' : 's'} ${NOMS_DECKS[e.d]}.` : `${e.n} PO (Pièces d'Or).`;
    s += `<g data-info="${info}"><circle cx="29" cy="${cy}" r="13" fill="${e.d ? DECK_C[e.d] : SABLE}"/>`;
    s += e.d ? chiffre(29, cy + 6.3, e.n, CARTE, e.n.length > 1 ? 15 : 18)
      : `<text x="29" y="${cy + 4.6}" text-anchor="middle" style="${LIBELLE}font-size:${e.n.length > 1 ? 11 : 13}px;fill:${NUIT}">${echapper(e.n)}<tspan style="font-size:6.5px" dx="1">PO</tspan></text>`;
    s += '</g>';
  });
  return s;
}

/** Les niveaux d'un bâtiment : trois cases, le niveau actuel à la couleur du deck. */
function niveaux(f: Fiche, H: number, deck: string, e: Encres = ENCRES_PAPIER, m: Metal = 'or', fa = false): string {
  const c = f.coutAmelioration!, y = H + 16;
  let s = '';
  ['I', 'II', 'III'].forEach((rom, i) => {
    const x = 76 + i * 78, actuel = (f.niveau ?? 1) === i + 1, encre = actuel ? CARTE : e.encre;
    s += `<rect x="${x}" y="${y}" width="72" height="38" fill="${actuel ? deck : e.case}"/>`;
    s += chiffre(x + 36, y + 19, rom, encre, 16) + libelle(x + 36, y + 31, i === 0 ? 'BASE' : `${c[(i + 1) as 2 | 3]} PO`, actuel ? SABLE : peintPapier(m, fa), 'middle', 7.4, 1.4);
  });
  return `<g data-info="Niveaux : amélioration au niveau 2 pour ${c[2]} PO, au niveau 3 pour ${c[3]} PO.">${s}<path d="M76 ${y + 50} H304" stroke="${peintPapier(m, fa)}" stroke-width="1.6"/></g>`;
}

function vie(f: Fiche): string {
  const blesse = f.pvMax !== undefined && typeof f.pv === 'number' && f.pv < f.pvMax;
  return `<g data-info="Points de vie${f.pvMax !== undefined ? ` (maximum ${f.pvMax})` : ''} : à 0, ${f.categorie === 'Bâtiment' ? 'le bâtiment est détruit' : 'le pion est éliminé'}.">${chiffre(29, 428, String(f.pv), blesse ? SABLE : ROSE)}</g>`;
}

function carte(f: Fiche, o: OptionsCarte = {}): string {
  const familles = famillesCadre(f), gabarit = gabaritDe(f), deck = DECK_C[familles[0]!], H = HAUT[gabarit];
  const ambiance = !!(f.ambiance ?? '').trim();
  // Une carte full art : la classe « full-art » dans les options (version spéciale d'une carte).
  const fa = !!o.classes?.includes('full-art'), e = fa ? ENCRES_VERRE : ENCRES_PAPIER, px = fa ? 'apfa' : 'ap6';
  const m = metalDe(f.rarete);
  let s = decor(`${fa ? 'apfa' : 'apdt3'}-fond-${cleFamilles(familles)}-${gabarit}-${ambiance ? 'a' : ''}-${m}-${METAL}`.replace(/[^\w-]/g, '_'), () => fond(familles, gabarit, ambiance, fa, m));
  s += couts(f) + gemme(f.rarete);
  if (gabarit === 'grilles') {
    const dep = motif(f.deplacement!), por = motif(f.portee!);
    s += `<g data-info="Déplacement : ${notation(f.deplacement!)}.">${decorPartage(`${px}-grille-d-${familles[0]}`, grille(GX[0], H + GY, GC, dep, 'dep', fa ? CAMAIEUX[familles[0]!].lumiere : deck, e))}${chiffre(GX[0] + 70, H + GY + 41, dep.nombre, e.encre, 26, 'start')}</g>`;
    s += `<g data-info="Portée : ${notation(f.portee!)}.">${decorPartage(`${px}-grille-p`, grille(GX[1], H + GY, GC, por, 'por', deck, e))}${chiffre(GX[1] + 70, H + GY + 41, por.nombre, e.portee, 26, 'start')}</g>`;
    s += `<g data-info="Attaque : dégâts infligés par chaque attaque.">${chiffre(29, 374, String(f.atk), TEXTE_NUIT)}</g>` + vie(f);
  } else if (gabarit === 'plein') {
    if (f.coutAmelioration) s += niveaux(f, H, deck, e, m, fa);
    if (f.pv !== null) s += vie(f);
  }
  return svg('0 0 320 448', s, 'dessin-carte');
}

/** Dos d'une carte : la bordure rayée et le cadre laiton du dos du deck, mais l'image du recto réduite à un bandeau
 * (logo à gauche, le deck et « Eraser » à côté) ; tout le reste est le papier du recto, libre pour écrire. */
function dosCarte(famille: Famille, nom: string): string {
  const id = `ap-dosc-${famille}`, X = 12, Y = 12, W = 296, HB = 114;
  // Le bandeau : le dessin du Dark Tarot mis à l'échelle, les rayons venus d'au-dessus, les vagues, le grain.
  const bas = 206, cadre = `transform="translate(${X} ${Y}) scale(${n2(W / 272)} ${n2(HB / (bas - 36))}) translate(-24 -36)"`;
  const cx = X + W / 2, cy = Y - 150, R = HB + 420, nb = 52;
  let rayons = '';
  for (let i = 0; i < nb; i++) {
    const a0 = Math.PI * (0.06 + (i / nb) * 0.88), a1 = Math.PI * (0.06 + ((i + 0.5) / nb) * 0.88);
    rayons += `<path d="M${cx} ${cy} L${n2(cx + Math.cos(a0) * R)} ${n2(cy + Math.sin(a0) * R)} L${n2(cx + Math.cos(a1) * R)} ${n2(cy + Math.sin(a1) * R)}Z" fill="${CAMAIEUX[famille].lumiere}" opacity=".07"/>`;
  }
  let s = `<rect width="320" height="448" rx="15" fill="${NUIT}"/><rect width="320" height="448" rx="15" fill="url(#ap-hachures-nuit)"/>`;
  s += `<clipPath id="${id}-i"><rect x="${X}" y="${Y}" width="${W}" height="424" rx="4"/></clipPath><clipPath id="${id}-b"><rect x="${X}" y="${Y}" width="${W}" height="${HB}"/></clipPath>`;
  s += `<g clip-path="url(#${id}-i)"><rect x="${X}" y="${Y + HB}" width="${W}" height="${424 - HB}" fill="${CARTE}"/>`;
  s += `<g clip-path="url(#${id}-b)"><g ${cadre}>${fondDT(famille, bas)}</g>${rayons}<g ${cadre}>${peinture(famille, bas, hasard(`${famille}|dos`), 5)}</g><rect x="${X}" y="${Y}" width="${W}" height="${HB}" fill="url(#ap-grain)" opacity=".6"/></g></g>`;
  s += `<rect x="${X}" y="${Y}" width="${W}" height="424" rx="4" fill="none" stroke="${BRONZE_LOGO}" stroke-width="3.4"/>`;
  s += `<image href="${LOGO_ERASER}" x="31" y="33" width="70" height="72.14"/>`;
  s += `<text x="114" y="64" style="${LIBELLE}font-size:8.6px;letter-spacing:2.2px;fill:${SABLE}">${echapper(nom.toUpperCase())}</text>`;
  s += `<text x="112" y="96" style="${TITRE}font-size:34px;letter-spacing:.4px;fill:${CARTE}">Eraser</text>`;
  // Le papier : une étiquette et un filet noir comme au recto, puis la place pour écrire ; le losange du deck en pied.
  s += libelle(160, 160, 'CHRONIQUE', BRONZE) + `<path d="M34 169 H286" stroke="${TEXTE}" stroke-width="1.2"/>`;
  s += `<path d="M120 408 H152 M168 408 H200" stroke="${BRONZE}" stroke-width=".9"/><path d="M160 403.5 L164.5 408 L160 412.5 L155.5 408Z" fill="${DECK_C[famille]}" stroke="${BRONZE}" stroke-width=".9"/>`;
  return svg('0 0 320 448', s, 'dessin-dos');
}

/** Dos : une bordure à la couleur du deck, puis le laiton plein, puis la nuit de l'app rayée de fins traits en biais,
 * le logo officiel, « Eraser » en petites capitales crème et le nom du deck en or. */
function dos(famille: Famille, nom: string, carte?: CarteDuDos, variante?: string): string {
  if (carte) return dosCarte(famille, nom);
  // Variantes de la planche : « neutre », un seul dos sans deck (la nuit rayée partout, ni nom ni couleur) ;
  // ou l'une des AUTRES_CAMAIEUX, un dos de deck dans une couleur d'essai, sans nom de deck.
  const neutre = variante === 'neutre', essai = variante !== undefined && variante in AUTRES_CAMAIEUX;
  const pal = essai ? variante! : famille, c = essai ? AUTRES_CAMAIEUX[variante!]!.milieu : DECK_C[famille];
  // La bordure extérieure : la nuit de l'app, rayée de fins traits en biais.
  let s = `<rect width="320" height="448" rx="15" fill="${NUIT}"/><rect width="320" height="448" rx="15" fill="url(#ap-hachures-nuit)"/>`;
  if (neutre) s += `<rect x="12" y="12" width="296" height="424" rx="4" fill="url(#ap-hachures-nuit)"/>`;
  else {
    // L'intérieur : la même image que le recto (camaïeu, voile, rayons venus d'au-dessus, vagues, grain).
    const bas = 36 + (424 * 272) / 296, k = n2(296 / 272), cadre = `transform="translate(12 12) scale(${k}) translate(-24 -36)"`;
    const cx = 160, cy = -150, R = 900, nb = 52;
    let rayons = '';
    for (let i = 0; i < nb; i++) {
      const a0 = Math.PI * (0.06 + (i / nb) * 0.88), a1 = Math.PI * (0.06 + ((i + 0.5) / nb) * 0.88);
      rayons += `<path d="M${cx} ${cy} L${n2(cx + Math.cos(a0) * R)} ${n2(cy + Math.sin(a0) * R)} L${n2(cx + Math.cos(a1) * R)} ${n2(cy + Math.sin(a1) * R)}Z" fill="${camaieu(pal).lumiere}" opacity=".07"/>`;
    }
    const clip = essai ? `ap-dos-int-${pal}` : 'ap-dos-int';
    s += `<clipPath id="${clip}"><rect x="12" y="12" width="296" height="424" rx="4"/></clipPath><g clip-path="url(#${clip})"><g ${cadre}>${fondDT(pal, bas)}</g>${rayons}<g ${cadre}>${peinture(pal, bas, hasard(`${pal}|dos`), 7, 205)}</g><rect x="12" y="12" width="296" height="424" fill="url(#ap-grain)" opacity=".6"/></g>`;
  }
  s += `<rect x="12" y="12" width="296" height="424" rx="4" fill="none" stroke="${BRONZE_LOGO}" stroke-width="3.4"/>`;
  s += `<rect x="20" y="20" width="280" height="408" rx="2" fill="none" stroke="${OR}" stroke-width=".8" opacity=".55"/>`;
  if (neutre) {
    // Le dos neutre : le grand logo au centre et « Eraser » dessous, ni nom ni couleur.
    s += `<circle cx="160" cy="190" r="98" fill="none" stroke="${OR_ANNEAU}" stroke-width=".9" stroke-dasharray="2 4" opacity=".8"/>`;
    s += `<image href="${LOGO_ERASER}" x="72" y="99" width="176" height="182"/>`;
    s += `<text x="160" y="342" text-anchor="middle" style="${TITRE}font-size:38px;letter-spacing:2.5px;fill:${TEXTE_NUIT}">Eraser</text>`;
    s += `<path d="M96 360 H150 M170 360 H224" stroke="${OR}" stroke-width=".9" opacity=".8"/><path d="M160 354 L166 360 L160 366 L154 360Z" fill="${NUIT}" stroke="${OR}" stroke-width="1"/>`;
  } else {
    // Un deck : « Eraser », le filet et le titre que le joueur donne à son deck, en haut, au-dessus des vagues.
    const titre = echapper(nom.toUpperCase()), n = Math.max(nom.length, 1);
    const taille = n2(Math.min(12, 250 / (n * 0.95))), ls = n2(Math.min(4.4, taille * 0.37));
    s += `<text x="160" y="84" text-anchor="middle" style="${TITRE}font-size:44px;letter-spacing:2.8px;fill:${TEXTE_NUIT}">Eraser</text>`;
    s += `<path d="M92 104 H150 M170 104 H228" stroke="${OR}" stroke-width=".9" opacity=".8"/><path d="M160 98 L166 104 L160 110 L154 104Z" fill="${c}" stroke="${OR}" stroke-width="1"/>`;
    s += `<text x="160" y="134" text-anchor="middle" style="${LIBELLE}font-size:${taille}px;letter-spacing:${ls}px;fill:${OR}">${titre}</text>`;
  }
  return svg('0 0 320 448', s, 'dessin-dos');
}

/** Pastilles du texte, celles de l'app : un cercle en pointillé et son point pour un passif, un éclair pour un actif. */
function pastille(genre: 'passif' | 'actif', etat: 'neutre' | 'disponible' | 'utilise' = 'neutre'): string {
  if (genre === 'passif') return svg('0 0 100 100', `<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="8" stroke-dasharray="13 9.5"/><circle cx="50" cy="50" r="11" fill="currentColor"/>`, 'pastille pastille-passif');
  const c = etat === 'utilise' ? '#a49a8c' : TEXTE;
  return svg('0 0 100 100', `<circle cx="50" cy="50" r="48" fill="${etat === 'utilise' ? SECONDAIRE : '#E9E2D4'}"/><path d="M56 14 L28 56 H49 L43 86 L72 42 H51Z" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round"/>`, `pastille pastille-actif etat-${etat}`);
}

/** Holographique : une carte devient holographique par la classe « holo-<variante> » (planche : section des cartes
 * holographiques). Chaque variante dit quelles parties de la carte sont en foil et avec quelle texture ; la carte
 * s'incline en 3D sous la souris et le foil change de teinte avec l'inclinaison. */
const ZONES: Record<string, string[]> = {
  laiton: ['laiton'], 'laiton-creme': ['laiton', 'creme'], 'laiton-vagues': ['laiton', 'vagues'], vagues: ['vagues'],
  colonne: ['colonne', 'laiton'], liquide: ['laiton', 'vagues'], fusion: ['carte'],
  // Le trio retenu : la colonne en foil sombre, le laiton en bandes, et le nom en foil (style.css).
  trio: ['colonne', 'laiton'],
};
const LIQUIDES = ['vagues', 'liquide', 'colonne', 'fusion'];
/** La texture d'une zone : en remous fondus (liquide) ou en bandes pailletées. */
const texture = (holo: string, zone: string) => (holo === 'trio' ? (zone === 'colonne' ? 'liquide' : 'bandes') : LIQUIDES.includes(holo) ? 'liquide' : 'bandes');

/** Les vagues de l'image, en blanc, pour un masque : le même dessin et le même tirage que image(). */
function vaguesMasque(familles: readonly Famille[], H: number, X0: number, plein: boolean): string {
  const n = familles.length, W = 320 - X0, limite = (i: number) => X0 + (W * i) / n;
  const bande = (i: number) => {
    const g0 = i === 0 ? `${X0} 0` : `${n2(limite(i) + 46)} 0`, g1 = i === 0 ? `${X0} ${H}` : `${n2(limite(i) - 46)} ${H}`;
    const d0 = i === n - 1 ? `330 0` : `${n2(limite(i + 1) + 46)} 0`, d1 = i === n - 1 ? `330 ${H}` : `${n2(limite(i + 1) - 46)} ${H}`;
    return `M${g0} L${d0} L${d1} L${g1}Z`;
  };
  const k = W / 272, bas = plein ? 36 + H / k : 206, ky = plein ? k : H / (bas - 36);
  const cadre = `transform="translate(${X0} 0) scale(${n2(k)} ${n2(ky)}) translate(-24 -36)"`;
  let s = `<clipPath id="i"><rect x="${X0}" width="${W}" height="${H}"/></clipPath><g clip-path="url(#i)">`;
  familles.forEach((f, i) => {
    const dessin = `<g ${cadre}>${peinture(f, bas, hasard(`${f}|${H}`), plein ? 8 : 4, 56, true)}</g>`;
    s += n === 1 ? dessin : `<clipPath id="b${i}"><path d="${bande(i)}"/></clipPath><g clip-path="url(#b${i})">${dessin}</g>`;
  });
  return s + '</g>';
}

/** Le masque d'une zone de foil : blanc là où la carte est en foil. */
function masque(f: Fiche, fa: boolean, zone: string): string {
  const familles = famillesCadre(f), H = HAUT[gabaritDe(f)], n = familles.length;
  let s = '';
  if (zone === 'carte') s = '<rect width="320" height="448" fill="#fff"/>';
  else if (zone === 'colonne') {
    // Toute la colonne, sauf les ronds des coûts, qui gardent la couleur de leur deck.
    const nb = DECKS.filter((d) => f.coutFaveurs[d] !== undefined).length + (f.coutDollars ? 1 : 0);
    let trous = '';
    for (let i = 0; i < nb; i++) trous += `<circle cx="29" cy="${COUT_Y + i * 34}" r="14.5" fill="#000"/>`;
    s = `<mask id="t"><rect width="${COL}" height="448" fill="#fff"/>${trous}</mask><rect width="${COL}" height="448" fill="#fff" mask="url(#t)"/>`;
  }
  else if (zone === 'creme') { if (fa) return ''; s = `<rect x="${COL + FILET}" y="${H}" width="${320 - COL - FILET}" height="${448 - H}" fill="#fff"/>`; }
  else if (zone === 'vagues') {
    s = vaguesMasque(familles, fa ? 448 : H, fa ? 0 : COL, fa);
    // En full art, seulement là où l'image se voit : ni sous le verre du panneau, ni sous la colonne.
    if (fa) s = `<clipPath id="v"><rect x="${COL + FILET}" width="${320 - COL - FILET}" height="${H}"/></clipPath><g clip-path="url(#v)">${s}</g>`;
  }
  else if (zone === 'laiton') {
    // Le laiton : le filet d'or de la colonne, les séparations des hybrides, la gemme de rareté, la pièce des PO,
    // et en full art le filet d'or du panneau.
    s = `<rect x="${COL}" width="${FILET}" height="448" fill="#fff"/>`;
    const X0 = fa ? 0 : COL, W = 320 - X0, HH = fa ? 448 : H;
    for (let i = 1; i < n; i++) { const l = X0 + (W * i) / n; s += `<path d="M${n2(l + 46)} 0 L${n2(l - 46)} ${HH}" stroke="#fff" stroke-width="1.6"/>`; }
    s += gemme(f.rarete, true);
    if (f.coutDollars) s += `<circle cx="29" cy="${COUT_Y + DECKS.filter((d) => f.coutFaveurs[d] !== undefined).length * 34}" r="13" fill="#fff"/>`;
    if (fa) s += `<rect x="${COL}" y="${H}" width="${320 - COL}" height="1.6" fill="#fff"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 448" preserveAspectRatio="none">${s}</svg>`;
}

/** Par-dessus le dessin : pour une carte holographique, une couche de foil par zone, découpée par son masque ; pour
 * toutes, le fil de lumière et la lueur qui suivent la souris. */
function surcouche(f: Fiche, o: OptionsCarte = {}): string {
  const holo = o.classes?.find((c) => c.startsWith('holo-'))?.slice(5);
  const marque = `<span class="m-${METAL}" hidden></span>`;
  if (!holo || !(holo in ZONES)) return `${marque}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
  const fa = !!o.classes?.includes('full-art');
  let s = '';
  for (const z of ZONES[holo]) {
    const m = masque(f, fa, z);
    if (!m) continue;
    const url = `url(&quot;data:image/svg+xml,${encodeURIComponent(m)}&quot;)`;
    s += `<span class="foil foil-${z} tex-${texture(holo, z)}" style="-webkit-mask-image:${url};mask-image:${url}"></span>`;
  }
  // Le même fil de lumière que sur une carte ordinaire ; la fusion y ajoute ses éclats.
  return marque + s + `${holo === 'fusion' ? '<span class="reflet eclats"></span>' : ''}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
}

export const THEME: Theme = {
  id: 'application',
  carte,
  dos,
  pastille,
  surcouche,
  grain: false,
  tailles: { nom: 31, texte: 16, texteSort: 19.5, ambiance: 12 },
  defs: () => `<clipPath id="ap-carte"><rect width="320" height="448" rx="16"/></clipPath>`
    + (Object.entries(METAUX_PAPIER) as [Metal, string[]][]).map(([k, v]) => `<linearGradient id="ap-mp-${k}" gradientUnits="userSpaceOnUse" x1="76" y1="0" x2="304" y2="0">${v.map((c, i) => `<stop offset="${[0, 0.3, 0.5, 0.72, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')
    + (Object.entries(METAUX) as [Metal, { stops: string[] }][]).map(([k, v]) => `<linearGradient id="ap-g-${k}" x1="0" y1="0" x2="1" y2="1">${v.stops.map((c, i) => `<stop offset="${[0, 0.3, 0.5, 0.72, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')
    + (Object.entries(METAUX) as [Metal, { stops: string[] }][]).map(([k, v]) => `<linearGradient id="ap-m-${k}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="448">${v.stops.map((c, i) => `<stop offset="${[0, 0.3, 0.5, 0.72, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')
    + `<pattern id="ap-hachures-nuit" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width=".7" height="5" fill="${SURVOL}"/></pattern>`
    + `<linearGradient id="ap-voile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>`
    + `<filter id="ap-grain-f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="13"/><feColorMatrix values="0 0 0 0 .95  0 0 0 0 .85  0 0 0 0 .65  0 0 0 -1.7 1.05"/></filter>`
    + `<pattern id="ap-grain" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" filter="url(#ap-grain-f)" opacity=".22"/></pattern>`,
};
