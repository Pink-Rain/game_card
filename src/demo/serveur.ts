// Démo (GitHub Pages) : le vrai serveur du jeu (src/serveur), qui tourne dans le navigateur au lieu de Node.
//
// GitHub Pages ne sert que des fichiers ; pour que toute l'application s'y essaie (comptes, Collection, « Mes decks »,
// salon, parties en ligne), ce module fait tourner les routes de application.ts dans un SharedWorker : un seul serveur
// pour tous les onglets du site, ce qui permet de jouer les deux sièges d'une partie dans deux onglets. La base est
// PGlite, gardée dans le navigateur (IndexedDB). Les e-mails ne partent pas : ils sont rangés dans une boîte aux
// lettres que le panneau « Démo » affiche. Deux comptes sont créés d'office, avec toutes les cartes.
//
// Rien ici ne sert au jeu en ligne de Julian (Railway) : seule la construction « démo » (vite.demo.config.ts) l'emploie.

import './shims/globaux.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { DECKS_DEPART } from '../moteur/decks-depart.ts';
import { creerApplication } from '../serveur/application.ts';
import { basePglite, migrer } from '../serveur/base.ts';
import type { Sql } from '../serveur/base.ts';
import { Collections } from '../serveur/collection.ts';
import { Comptes } from '../serveur/comptes.ts';
import type { Courriel, Expediteur } from '../serveur/courriel.ts';
import { DecksJoueurs, Sauvegardes } from '../serveur/decks.ts';
import { Parties } from '../serveur/parties.ts';
import { StockageBase } from '../serveur/stockage.ts';
import { COMPTES_DEMO } from './protocole.ts';
import type { CourrielDemo, VersPage, VersServeur } from './protocole.ts';

const CODE_DEMO = 'demo-eraser';
/** Une base gardée dans IndexedDB seulement quand le serveur est partagé (un seul onglet l'ouvre à la fois). */
const partage = 'SharedWorkerGlobalScope' in globalThis;

type Traiter = (req: IncomingMessage, res: ServerResponse) => Promise<void>;
let demarrage: Promise<{ traiter: Traiter; sql: Sql }> | null = null;
let adresse = 'http://localhost';
/** Pendant la création des comptes de la démo, les e-mails ne vont pas dans la boîte aux lettres. */
let enCreation = false;
let derniersLiens: string[] = [];

const expediteurDemo = (sql: Sql): Expediteur => ({
  async envoyer(c: Courriel) {
    derniersLiens.push(c.lien.url);
    if (enCreation) return;
    await sql.requete('INSERT INTO demo_courriels (a, sujet, texte, libelle, url) VALUES ($1, $2, $3, $4, $5)', [c.a, c.sujet, c.texte, c.lien.libelle, c.lien.url]);
  },
});

async function creerComptes(sql: Sql, comptes: Comptes, collections: Collections): Promise<void> {
  const [{ n }] = await sql.requete<{ n: number }>('SELECT count(*)::int AS n FROM comptes');
  if (n) return;
  enCreation = true;
  try {
    for (const [i, c] of COMPTES_DEMO.entries()) {
      derniersLiens = [];
      await comptes.inscrire({ pseudo: c.pseudo, email: c.email, motDePasse: c.motDePasse }, `demo-${i}`);
      const jeton = new URL(derniersLiens.at(-1)!).searchParams.get('confirmer');
      await comptes.confirmer(jeton);
      const [{ id }] = await sql.requete<{ id: number }>('SELECT id FROM comptes WHERE email_cle = $1', [c.email]);
      await collections.debloquer(id, CODE_DEMO, 'demo');
      await collections.choisirDepart(id, DECKS_DEPART[i % DECKS_DEPART.length]!.id);
    }
  } finally {
    enCreation = false;
  }
}

function demarrer(): Promise<{ traiter: Traiter; sql: Sql }> {
  demarrage ??= (async () => {
    const sql = await basePglite(partage ? 'idb://eraser-demo' : null);
    await migrer(sql);
    await sql.executer(`CREATE TABLE IF NOT EXISTS demo_courriels (
      id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, a TEXT NOT NULL, sujet TEXT NOT NULL, texte TEXT NOT NULL,
      libelle TEXT NOT NULL, url TEXT NOT NULL, le TIMESTAMPTZ NOT NULL DEFAULT now())`);
    const parties = await Parties.ouvrir(new StockageBase(sql));
    const comptes = new Comptes(sql, expediteurDemo(sql), adresse);
    const collections = new Collections(sql, CODE_DEMO);
    await creerComptes(sql, comptes, collections);
    const decks = new DecksJoueurs(sql, collections);
    const sauvegardes = new Sauvegardes(sql);
    const traiter = creerApplication({ parties, comptes, collections, decks, sauvegardes, dossierPage: '', cookieSecurise: false });
    return { traiter, sql };
  })();
  return demarrage;
}

/** Les connexions en cours d'un onglet (flux des parties), pour les fermer quand il le demande. */
type Fermetures = Map<number, () => void>;

/** Une requête de la page, traitée par les routes du serveur comme si elle venait du réseau. */
async function traiterRequete(m: Extract<VersServeur, { type: 'requete' }>, envoyer: (r: VersPage) => void, fermetures: Fermetures): Promise<void> {
  const { traiter } = await demarrer();
  const ecouteurs: (() => void)[] = [];
  const req = {
    method: m.methode,
    url: m.url,
    headers: Object.fromEntries(Object.entries(m.entetes).map(([k, v]) => [k.toLowerCase(), v])),
    socket: { remoteAddress: 'demo' },
    on(evenement: string, f: () => void) { if (evenement === 'close') ecouteurs.push(f); return req; },
    async *[Symbol.asyncIterator]() { if (m.corps) yield m.corps; },
  };
  let statut = 200, entetes: Record<string, string> = {}, corps = '', flux = false, fini = false;
  const res = {
    headersSent: false,
    writeHead(s: number, e: Record<string, string | string[]> = {}) {
      statut = s;
      entetes = Object.fromEntries(Object.entries(e).map(([k, v]) => [k, Array.isArray(v) ? v.join('\n') : String(v)]));
      res.headersSent = true;
      flux = String(entetes['Content-Type'] ?? '').startsWith('text/event-stream');
      if (flux) {
        envoyer({ type: 'reponse', id: m.id, statut, entetes, corps: '' });
        fermetures.set(m.id, () => ecouteurs.forEach((f) => f()));
      }
      return res;
    },
    write(morceau: string) {
      if (flux) envoyer({ type: 'flux', id: m.id, morceau: String(morceau) });
      else corps += morceau;
      return true;
    },
    end(morceau?: string) {
      if (fini) return;
      fini = true;
      if (morceau) corps += morceau;
      if (!flux) envoyer({ type: 'reponse', id: m.id, statut, entetes, corps });
    },
  };
  try {
    await traiter(req as unknown as IncomingMessage, res as unknown as ServerResponse);
  } catch (err) {
    envoyer({ type: 'reponse', id: m.id, statut: 500, entetes: {}, corps: JSON.stringify({ erreur: (err as Error).message }) });
  }
}

async function recevoir(m: VersServeur, envoyer: (r: VersPage) => void, fermetures: Fermetures): Promise<void> {
  switch (m.type) {
    case 'init':
      if (!demarrage) adresse = m.adresse;
      await demarrer();
      return envoyer({ type: 'pret', persistant: partage });
    case 'requete':
      return traiterRequete(m, envoyer, fermetures);
    case 'fermer':
      fermetures.get(m.id)?.();
      fermetures.delete(m.id);
      return;
    case 'courriels': {
      const { sql } = await demarrer();
      const lignes = await sql.requete<CourrielDemo & { le: Date }>('SELECT a, sujet, texte, libelle, url, le FROM demo_courriels ORDER BY id DESC LIMIT 30');
      return envoyer({ type: 'courriels', courriels: lignes.map((l) => ({ ...l, le: new Date(l.le).toLocaleString('fr-FR') })) });
    }
    case 'remise-a-zero': {
      const { sql } = await demarrer();
      await sql.executer('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
      demarrage = null;
      await demarrer();
      return envoyer({ type: 'remis-a-zero' });
    }
  }
}

/** Un onglet branché : SharedWorker (un port par onglet) ou Worker simple (le seul onglet). */
function brancher(port: { postMessage(m: VersPage): void; onmessage: ((e: MessageEvent<VersServeur>) => void) | null }): void {
  const fermetures: Fermetures = new Map();
  const envoyer = (r: VersPage) => port.postMessage(r);
  port.onmessage = (e) => {
    recevoir(e.data, envoyer, fermetures).catch((err) => console.error('Serveur de la démo :', err));
  };
}

const portee = globalThis as unknown as { onconnect?: (e: MessageEvent) => void; postMessage(m: unknown): void; onmessage: unknown };
if ('SharedWorkerGlobalScope' in globalThis) {
  portee.onconnect = (e: MessageEvent) => brancher(e.ports[0] as unknown as Parameters<typeof brancher>[0]);
} else {
  brancher(portee as unknown as Parameters<typeof brancher>[0]);
}
