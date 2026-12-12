// Mise à jour de l'écran sans le reconstruire.
//
// Le rendu du jeu fabrique à chaque action le texte HTML de tout l'écran. Avant, ce texte remplaçait l'écran entier
// (innerHTML) : chaque carte, chaque pion, chaque case était détruit puis refait, même s'il n'avait pas changé.
// Ici, on compare l'écran affiché avec le nouveau texte et on ne touche qu'à ce qui diffère : un chiffre de PV, une
// classe, une carte qui arrive ou qui s'en va. Les éléments restés pareils sont gardés tels quels, avec leur survol,
// leur animation en cours et leur place en mémoire.
//
// Pour reconnaître un élément d'un rendu à l'autre, même s'il a changé de place (un pion qui avance, une carte jouée
// au milieu de la main), on se sert de sa clé : son attribut `id`, son `data-uid` (cartes, pions, bâtiments) ou un
// `data-morph` posé exprès. Un élément sans clé est comparé à celui qui occupe la même place, s'il est de même
// nature (même balise, même première classe) ; sinon il est remplacé.

export interface OptionsMorph {
  /** Classes posées après le rendu (par exemple « deja-la ») que l'écran garde tant que l'élément reste. */
  classesGardees?: readonly string[];
}

const XHTML = 'http://www.w3.org/1999/xhtml';

/** Clé d'identité d'un élément : la même d'un rendu à l'autre tant que c'est « le même » objet du jeu. */
function cle(n: Node): string | null {
  if (n.nodeType !== Node.ELEMENT_NODE) return null;
  const e = n as Element;
  // Les identifiants des dessins (dégradés, masques) ne désignent pas un objet du jeu : seuls ceux de la page comptent.
  const id = e.namespaceURI === XHTML ? e.getAttribute('id') : null;
  if (id) return `#${id}`;
  const morph = e.getAttribute('data-morph');
  if (morph) return `${e.localName}.${e.classList[0] ?? ''}@${morph}`;
  const uid = e.getAttribute('data-uid');
  if (uid) return `${e.localName}.${e.classList[0] ?? ''}:${uid}`;
  return null;
}

const memeNature = (a: Node, b: Node) =>
  a.nodeType === b.nodeType && a.nodeName === b.nodeName
  && (a.nodeType !== Node.ELEMENT_NODE || (a as Element).classList[0] === (b as Element).classList[0]);

/** Remplace le contenu de `racine` par `html` en gardant tout ce qui n'a pas changé. */
export function remplacerContenu(racine: Element, html: string, o: OptionsMorph = {}): void {
  const modele = document.createElement('template');
  modele.innerHTML = html;
  // Les éléments à clé de l'écran actuel, pour les retrouver même s'ils ont changé de parent.
  const anciens = new Map<string, Element>();
  for (const e of racine.querySelectorAll('[id], [data-uid], [data-morph]')) {
    const k = cle(e);
    if (k && !anciens.has(k)) anciens.set(k, e);
  }
  const voulues = new Set<string>();
  for (const e of modele.content.querySelectorAll('[id], [data-uid], [data-morph]')) {
    const k = cle(e);
    if (k) voulues.add(k);
  }
  new Accord(anciens, voulues, new Set(o.classesGardees ?? [])).enfants(racine, modele.content);
  // Un ancien élément attendu ailleurs, mais dont la nouvelle place est entrée d'un bloc (dans un élément tout neuf),
  // n'a pas été repris : il ne doit pas rester à son ancienne place.
  for (const [k, e] of anciens) if (voulues.has(k) && racine.contains(e)) e.remove();
}

class Accord {
  private anciens: Map<string, Element>;
  private voulues: Set<string>;
  private gardees: Set<string>;
  constructor(anciens: Map<string, Element>, voulues: Set<string>, gardees: Set<string>) {
    this.anciens = anciens;
    this.voulues = voulues;
    this.gardees = gardees;
  }

  /** Met les enfants de `ancien` d'accord avec ceux de `nouveau`, dans le même ordre. */
  enfants(ancien: Node, nouveau: Node): void {
    let place: ChildNode | null = ancien.firstChild;
    let n: ChildNode | null = nouveau.firstChild;
    while (n) {
      const suivant: ChildNode | null = n.nextSibling;
      const k = cle(n);
      const repris = k ? this.reprendre(k, ancien) : null;
      if (repris) {
        // Le même objet qu'avant (peut-être venu d'ailleurs dans l'écran) : on le remet ici et on le met à jour.
        if (repris !== place) ancien.insertBefore(repris, place);
        else place = place.nextSibling;
        this.element(repris, n as Element);
      } else if (!k && place && memeNature(place, n) && !this.reserve(place)) {
        // Même nature à la même place : on garde l'élément et on corrige ce qui diffère.
        const garde = place;
        place = place.nextSibling;
        this.noeud(garde, n);
      } else {
        // Rien à reprendre : le nouvel élément entre tel quel.
        ancien.insertBefore(n, place);
      }
      n = suivant;
    }
    // Ce qui reste après la dernière place utilisée n'existe plus.
    while (place) {
      const reste: ChildNode | null = place.nextSibling;
      if (!this.reserve(place)) place.remove();
      place = reste;
    }
  }

  /** Un élément à clé de l'écran actuel, s'il existe encore et peut venir sous `parent`. */
  private reprendre(k: string, parent: Node): Element | null {
    const e = this.anciens.get(k);
    if (!e || e.contains(parent)) return null;
    this.anciens.delete(k);
    return e;
  }

  /** Un ancien élément à clé encore attendu ailleurs dans le nouvel écran : il ne doit pas être réutilisé pour autre chose. */
  private reserve(n: Node): boolean {
    const k = cle(n);
    return k !== null && this.voulues.has(k) && this.anciens.get(k) === n;
  }

  private noeud(ancien: Node, nouveau: Node): void {
    if (ancien.nodeType === Node.ELEMENT_NODE) this.element(ancien as Element, nouveau as Element);
    else if (ancien.nodeValue !== nouveau.nodeValue) ancien.nodeValue = nouveau.nodeValue;
  }

  private element(ancien: Element, nouveau: Element): void {
    // Un élément marqué data-garder (l'aperçu au survol, rempli après le rendu) est laissé tel quel.
    if (ancien.hasAttribute('data-garder') && nouveau.hasAttribute('data-garder')) return;
    // Dessins et cartes : le plus souvent identiques à ceux d'avant. La comparaison toute faite du navigateur est bien
    // plus rapide que de les parcourir élément par élément.
    if ((ancien.localName === 'svg' || ancien.classList.contains('carte-jeu')) && ancien.isEqualNode(nouveau)) return;
    this.attributs(ancien, nouveau);
    this.enfants(ancien, nouveau);
    this.saisie(ancien, nouveau);
  }

  private attributs(ancien: Element, nouveau: Element): void {
    const avant = ancien.attributes, apres = nouveau.attributes;
    // Attributs en trop : on ne les cherche que si les deux listes n'ont pas la même longueur ou pas les mêmes noms.
    let memes = avant.length === apres.length;
    for (let i = 0; memes && i < apres.length; i++) memes = avant[i]!.name === apres[i]!.name;
    if (!memes) {
      for (const a of [...avant]) if (!nouveau.hasAttributeNS(a.namespaceURI, a.localName)) ancien.removeAttributeNS(a.namespaceURI, a.localName);
    }
    for (const a of apres) {
      let valeur = a.value;
      if (a.name === 'class' && this.gardees.size) {
        const enPlus = [...ancien.classList].filter((c) => this.gardees.has(c) && !nouveau.classList.contains(c));
        if (enPlus.length) valeur = `${valeur} ${enPlus.join(' ')}`;
      }
      if (ancien.getAttributeNS(a.namespaceURI, a.localName) !== valeur) ancien.setAttributeNS(a.namespaceURI, a.name, valeur);
    }
  }

  /** Champs de saisie : leur valeur affichée n'est pas un attribut. Celui qu'on est en train de remplir n'est pas touché. */
  private saisie(ancien: Element, nouveau: Element): void {
    if (ancien === document.activeElement) return;
    if (ancien instanceof HTMLInputElement && nouveau instanceof HTMLInputElement) {
      if (ancien.value !== nouveau.value) ancien.value = nouveau.value;
      if (ancien.checked !== nouveau.checked) ancien.checked = nouveau.checked;
    } else if (ancien instanceof HTMLTextAreaElement && nouveau instanceof HTMLTextAreaElement) {
      if (ancien.value !== nouveau.value) ancien.value = nouveau.value;
    } else if (ancien instanceof HTMLSelectElement && nouveau instanceof HTMLSelectElement) {
      if (ancien.value !== nouveau.value) ancien.value = nouveau.value;
    }
  }
}
