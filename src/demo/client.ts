// Démo (GitHub Pages) : branche la page sur le serveur qui tourne dans le navigateur (serveur.ts).
//
// Chargé avant main.ts (vite.demo.config.ts l'ajoute à index.html). Il remplace fetch et EventSource pour les
// adresses /api/… : elles partent vers le serveur de la démo au lieu du réseau ; le reste de la page ne change pas.
// La session (le cookie du vrai serveur) est gardée par onglet, ce qui permet d'être « Invité » dans un onglet et
// « Invité 2 » dans un autre, et de jouer les deux sièges d'une partie en ligne. Au premier passage, la page est
// connectée d'office en « Invité », qui a toutes les cartes. Le panneau « Démo » en bas à gauche change de joueur,
// ouvre le siège adverse, montre les e-mails et remet la démo à zéro.

import { COMPTES_DEMO } from './protocole.ts';
import type { CourrielDemo, VersPage, VersServeur } from './protocole.ts';

const CLE_SESSION = 'eraser-demo-session';
const CLE_DEJA_VU = 'eraser-demo-deja-vu';
const CLE_SECONDAIRE = 'eraser-demo-onglet-secondaire';

// ---------------------------------------------------------------- liaison avec le serveur

interface Port { postMessage(m: VersServeur): void; onmessage: ((e: MessageEvent<VersPage>) => void) | null; start?(): void }

const port: Port = (() => {
  // L'adresse est écrite dans chaque appel : c'est ainsi que Vite repère le module du serveur et le construit à part.
  if (typeof SharedWorker !== 'undefined') {
    const w = new SharedWorker(new URL('./serveur.ts', import.meta.url), { type: 'module', name: 'eraser-demo' });
    return w.port as unknown as Port;
  }
  return new Worker(new URL('./serveur.ts', import.meta.url), { type: 'module', name: 'eraser-demo' }) as unknown as Port;
})();

let compteur = 0;
const enAttente = new Map<number, (m: Extract<VersPage, { type: 'reponse' }>) => void>();
const flux = new Map<number, (morceau: string) => void>();
const autres = new Set<(m: VersPage) => void>();
let signalerPret: (persistant: boolean) => void = () => undefined;
const serveurPret = new Promise<boolean>((ok) => { signalerPret = ok; });

port.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'pret') return signalerPret(m.persistant);
  if (m.type === 'reponse') { enAttente.get(m.id)?.(m); enAttente.delete(m.id); return; }
  if (m.type === 'flux') return flux.get(m.id)?.(m.morceau);
  autres.forEach((f) => f(m));
};
port.start?.();
port.postMessage({ type: 'init', adresse: `${location.origin}${location.pathname.replace(/\/[^/]*$/, '')}` });

// ---------------------------------------------------------------- session, par onglet

const sessionLue = () => sessionStorage.getItem(CLE_SESSION) ?? (sessionStorage.getItem(CLE_SECONDAIRE) ? null : localStorage.getItem(CLE_SESSION));
function retenirSession(valeur: string | null): void {
  const ecrire = (s: Storage) => (valeur ? s.setItem(CLE_SESSION, valeur) : s.removeItem(CLE_SESSION));
  ecrire(sessionStorage);
  if (!sessionStorage.getItem(CLE_SECONDAIRE)) ecrire(localStorage);
}
/** Le serveur pose ou efface son cookie de session : on le garde pour cet onglet. */
function lireCookie(entete: string | undefined): void {
  if (!entete) return;
  const [paire = '', ...attributs] = entete.split(';');
  const valeur = decodeURIComponent(paire.slice(paire.indexOf('=') + 1).trim());
  const efface = !valeur || attributs.some((a) => a.trim().toLowerCase() === 'max-age=0');
  retenirSession(efface ? null : valeur);
}

/** Envoie une requête au serveur de la démo ; `attendrePret` est faux seulement pendant la connexion d'office. */
async function demander(methode: string, url: string, entetes: Record<string, string>, corps: string, attendrePret = true): Promise<Extract<VersPage, { type: 'reponse' }>> {
  await serveurPret;
  if (attendrePret) await connexionDOffice;
  const id = ++compteur;
  const session = sessionLue();
  const tous = { ...entetes, ...(session ? { cookie: `eraser_session=${encodeURIComponent(session)}` } : {}) };
  const reponse = await new Promise<Extract<VersPage, { type: 'reponse' }>>((ok) => {
    enAttente.set(id, ok);
    port.postMessage({ type: 'requete', id, methode, url, entetes: tous, corps });
  });
  lireCookie(reponse.entetes['Set-Cookie']);
  return reponse;
}

async function connecterEn(n: number, attendrePret = true): Promise<void> {
  const c = COMPTES_DEMO[n]!;
  await demander('POST', '/api/compte/connexion', { 'Content-Type': 'application/json' }, JSON.stringify({ identifiant: c.pseudo, motDePasse: c.motDePasse }), attendrePret);
}

// Au premier passage, ou avec ?demo-joueur=2 dans l'adresse, la page se connecte d'office.
const parametres = new URLSearchParams(location.search);
const joueurDemande = Number(parametres.get('demo-joueur'));
if (joueurDemande) {
  parametres.delete('demo-joueur');
  history.replaceState(null, '', `${location.pathname}${parametres.size ? `?${parametres}` : ''}`);
  if (joueurDemande > 1) sessionStorage.setItem(CLE_SECONDAIRE, '1');
}
const connexionDOffice: Promise<void> = (async () => {
  await serveurPret;
  if (joueurDemande >= 1 && joueurDemande <= COMPTES_DEMO.length) return connecterEn(joueurDemande - 1, false);
  if (!localStorage.getItem(CLE_DEJA_VU)) {
    localStorage.setItem(CLE_DEJA_VU, '1');
    if (!sessionLue()) return connecterEn(0, false);
  }
})().catch((err) => console.error('Démo : connexion d\'office impossible', err));

// ---------------------------------------------------------------- fetch et EventSource

const fetchReseau = window.fetch.bind(window);
const estApi = (url: URL) => url.origin === location.origin && url.pathname.startsWith('/api/');

window.fetch = async (entree: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const requete = entree instanceof Request ? entree : null;
  const url = new URL(requete ? requete.url : String(entree), location.href);
  if (!estApi(url)) return fetchReseau(entree, init);
  const methode = (init?.method ?? requete?.method ?? 'GET').toUpperCase();
  const entetes: Record<string, string> = {};
  new Headers(init?.headers ?? requete?.headers).forEach((v, k) => { entetes[k] = v; });
  const corps = typeof init?.body === 'string' ? init.body : requete && methode !== 'GET' ? await requete.text() : '';
  const r = await demander(methode, `${url.pathname}${url.search}`, entetes, corps);
  const { 'Set-Cookie': _cookie, ...restants } = r.entetes;
  return new Response(r.statut === 204 ? null : r.corps, { status: r.statut, headers: restants });
};

/** EventSource pour les flux des parties (/api/parties/:code/flux) : les messages viennent du serveur de la démo. */
class FluxDemo extends EventTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSED = 2;
  readonly url: string;
  readonly withCredentials = false;
  readyState = 0;
  onopen: ((e: Event) => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: Event) => void) | null = null;
  private id = 0;
  private reste = '';

  constructor(url: string | URL) {
    super();
    this.url = new URL(String(url), location.href).href;
    void this.ouvrir();
  }

  private async ouvrir(): Promise<void> {
    await serveurPret;
    await connexionDOffice;
    if (this.readyState === 2) return;
    const u = new URL(this.url);
    this.id = ++compteur;
    flux.set(this.id, (morceau) => this.recevoir(morceau));
    const session = sessionLue();
    enAttente.set(this.id, (r) => {
      if (r.statut !== 200) { this.readyState = 2; flux.delete(this.id); return this.emettre('error', new Event('error')); }
      this.readyState = 1;
      this.emettre('open', new Event('open'));
    });
    port.postMessage({ type: 'requete', id: this.id, methode: 'GET', url: `${u.pathname}${u.search}`, entetes: session ? { cookie: `eraser_session=${encodeURIComponent(session)}` } : {}, corps: '' });
  }

  private recevoir(morceau: string): void {
    this.reste += morceau;
    let fin: number;
    while ((fin = this.reste.indexOf('\n\n')) >= 0) {
      const bloc = this.reste.slice(0, fin);
      this.reste = this.reste.slice(fin + 2);
      const donnees = bloc.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n');
      if (donnees) this.emettre('message', new MessageEvent('message', { data: donnees }));
    }
  }

  private emettre(type: 'open' | 'message' | 'error', e: Event): void {
    const gestionnaire = type === 'open' ? this.onopen : type === 'message' ? this.onmessage : this.onerror;
    (gestionnaire as ((ev: Event) => void) | null)?.call(this, e);
    this.dispatchEvent(e);
  }

  close(): void {
    if (this.readyState === 2) return;
    this.readyState = 2;
    flux.delete(this.id);
    if (this.id) port.postMessage({ type: 'fermer', id: this.id });
  }
}

const EventSourceReseau = window.EventSource;
window.EventSource = function (url: string | URL, init?: EventSourceInit) {
  return estApi(new URL(String(url), location.href)) ? new FluxDemo(url) : new EventSourceReseau(url, init);
} as unknown as typeof EventSource;
addEventListener('pagehide', () => { for (const id of flux.keys()) port.postMessage({ type: 'fermer', id }); });

// ---------------------------------------------------------------- panneau « Démo »

const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const style = document.createElement('style');
style.textContent = `
.demo-bouton { position: fixed; left: .6rem; bottom: .6rem; z-index: 9000; font: 600 .8rem var(--police-titre); letter-spacing: .08em;
  color: var(--ui-or-clair); background: var(--ui-fond); border: 1px solid var(--ui-or); border-radius: 999px; padding: .3rem .8rem;
  cursor: pointer; opacity: .75; box-shadow: 0 2px 8px var(--ombre); }
.demo-bouton:hover { opacity: 1; }
.demo-panneau { position: fixed; left: .6rem; bottom: 2.6rem; z-index: 9000; width: min(25rem, calc(100vw - 1.2rem)); max-height: calc(100vh - 4rem);
  overflow: auto; background: var(--ui-fond); color: var(--ui-texte); border: 1px solid var(--ui-or); border-radius: 6px; padding: .9rem 1rem;
  font: 400 .95rem/1.4 var(--police-texte); box-shadow: 0 8px 30px var(--ombre); }
.demo-panneau h2 { font: 400 1.1rem var(--police-titre); color: var(--ui-or-clair); margin: 0 0 .4rem; letter-spacing: .06em; }
.demo-panneau h3 { font: 400 .85rem var(--police-titre); color: var(--ui-texte-secondaire); margin: .9rem 0 .35rem; letter-spacing: .08em;
  border-bottom: 1px solid var(--filet-doux); padding-bottom: .2rem; }
.demo-panneau p { margin: .25rem 0; }
.demo-panneau .demo-doux { color: var(--ui-texte-secondaire); font-size: .85rem; }
.demo-panneau .demo-actions { display: flex; flex-wrap: wrap; gap: .35rem; }
.demo-panneau button, .demo-panneau a.demo-lien { font: 400 .85rem var(--police-titre); color: var(--ui-texte); background: var(--ui-pierre);
  border: 1px solid var(--filet); border-radius: 4px; padding: .3rem .6rem; cursor: pointer; text-decoration: none; letter-spacing: .04em; }
.demo-panneau button:hover, .demo-panneau a.demo-lien:hover { background: var(--ui-pierre-survol); color: var(--ui-or-clair); }
.demo-panneau .demo-courriel { border: 1px solid var(--filet-doux); border-radius: 4px; padding: .4rem .5rem; margin: .3rem 0; }
.demo-panneau .demo-courriel strong { color: var(--ui-or-clair); font-weight: 500; }
.demo-panneau code { color: var(--ui-or-clair); }
`;

let ouvert = false;
let courriels: CourrielDemo[] = [];
let compteActuel: string | null = null;
let persistantDemo = true;
const panneau = document.createElement('div');
panneau.className = 'demo-panneau';
panneau.hidden = true;
const bouton = document.createElement('button');
bouton.type = 'button';
bouton.className = 'demo-bouton';
bouton.textContent = 'Démo';
bouton.title = 'Version de démonstration : changer de joueur, e-mails, remise à zéro';

autres.add((m) => {
  if (m.type === 'courriels') { courriels = m.courriels; dessiner(); }
  if (m.type === 'remis-a-zero') { localStorage.removeItem(CLE_DEJA_VU); retenirSession(null); sessionStorage.removeItem(CLE_SECONDAIRE); location.href = location.pathname; }
});

async function actualiser(): Promise<void> {
  const r = await window.fetch('/api/compte').then((x) => x.json() as Promise<{ compte: { pseudo: string } | null }>).catch(() => ({ compte: null }));
  compteActuel = r.compte?.pseudo ?? null;
  port.postMessage({ type: 'courriels' });
  dessiner();
}

function dessiner(): void {
  if (!ouvert) return;
  const partie = new URLSearchParams(location.search).get('partie');
  const autre = compteActuel === COMPTES_DEMO[1].pseudo ? 1 : 2;
  panneau.innerHTML = `
    <h2>Version de démonstration</h2>
    <p class="demo-doux">Le serveur du jeu tourne dans ce navigateur. Rien ne part sur Internet : comptes, decks et parties restent ici${persistantDemo ? '' : ' (et s\'effacent en fermant l\'onglet : ce navigateur ne sait pas partager le serveur entre onglets)'}.</p>
    <h3>Joueur de cet onglet</h3>
    <p>${compteActuel ? `Connecté en <strong>${echapper(compteActuel)}</strong>.` : 'Personne n\'est connecté.'}</p>
    <div class="demo-actions">
      ${COMPTES_DEMO.map((c, i) => `<button type="button" data-demo="joueur" data-n="${i}">Jouer en ${echapper(c.pseudo)}</button>`).join('')}
      ${compteActuel ? '<button type="button" data-demo="deconnexion">Se déconnecter</button>' : ''}
    </div>
    <p class="demo-doux">Comptes de la démo : <code>Invité</code> et <code>Invité 2</code>, mot de passe <code>invite123</code>, toutes les cartes. Code des testeurs : <code>demo-eraser</code>. On peut aussi créer un compte : l'e-mail de confirmation arrive ci-dessous.</p>
    <h3>Partie à deux</h3>
    <p class="demo-doux">Créez une partie, puis ouvrez le siège adverse dans un nouvel onglet : chaque onglet joue un camp.</p>
    <div class="demo-actions">
      <a class="demo-lien" href="${location.pathname}?demo-joueur=${autre}${partie ? `&partie=${encodeURIComponent(partie)}` : ''}" target="_blank" rel="noopener">${partie ? `Rejoindre la partie ${echapper(partie)}` : 'Nouvel onglet'} en ${echapper(COMPTES_DEMO[autre - 1]!.pseudo)}</a>
    </div>
    <h3>Boîte aux lettres</h3>
    ${courriels.length ? courriels.map((c) => `<div class="demo-courriel"><strong>${echapper(c.sujet)}</strong><br><span class="demo-doux">À ${echapper(c.a)}, ${echapper(c.le)}</span><div class="demo-actions" style="margin-top:.3rem"><a class="demo-lien" href="${echapper(c.url)}">${echapper(c.libelle)}</a></div></div>`).join('') : '<p class="demo-doux">Aucun e-mail. Inscription, renvoi de confirmation et mot de passe oublié en envoient ici.</p>'}
    <h3>Remise à zéro</h3>
    <div class="demo-actions"><button type="button" data-demo="zero">Tout effacer et recommencer</button></div>`;
}

panneau.addEventListener('click', async (e) => {
  const cible = (e.target as HTMLElement).closest<HTMLElement>('[data-demo]');
  if (!cible) return;
  if (cible.dataset.demo === 'joueur') {
    const n = Number(cible.dataset.n);
    if (n > 0) sessionStorage.setItem(CLE_SECONDAIRE, '1'); else sessionStorage.removeItem(CLE_SECONDAIRE);
    await connecterEn(n);
    location.reload();
  } else if (cible.dataset.demo === 'deconnexion') {
    await window.fetch('/api/compte/deconnexion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    location.reload();
  } else if (cible.dataset.demo === 'zero' && confirm('Effacer les comptes, decks, sauvegardes et parties de la démo ?')) {
    port.postMessage({ type: 'remise-a-zero' });
  }
});
bouton.addEventListener('click', () => {
  ouvert = !ouvert;
  panneau.hidden = !ouvert;
  if (ouvert) void actualiser();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouvert) { ouvert = false; panneau.hidden = true; } });

void serveurPret.then((p) => { persistantDemo = p; });
document.head.append(style);
document.body.append(panneau, bouton);
