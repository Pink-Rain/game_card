// Démo (GitHub Pages) : les messages entre la page et le serveur qui tourne dans le navigateur (serveur.ts).

/** De la page vers le serveur. */
export type VersServeur =
  | { type: 'init'; adresse: string }
  | { type: 'requete'; id: number; methode: string; url: string; entetes: Record<string, string>; corps: string }
  | { type: 'fermer'; id: number }
  | { type: 'courriels' }
  | { type: 'remise-a-zero' };

/** Du serveur vers la page. */
export type VersPage =
  | { type: 'pret'; persistant: boolean }
  | { type: 'reponse'; id: number; statut: number; entetes: Record<string, string>; corps: string }
  | { type: 'flux'; id: number; morceau: string }
  | { type: 'courriels'; courriels: CourrielDemo[] }
  | { type: 'remis-a-zero' };

export interface CourrielDemo { a: string; sujet: string; texte: string; libelle: string; url: string; le: string }

/** Les deux comptes créés d'office, avec toutes les cartes. */
export const COMPTES_DEMO = [
  { pseudo: 'Invité', email: 'invite@demo.eraser', motDePasse: 'invite123' },
  { pseudo: 'Invité 2', email: 'invite2@demo.eraser', motDePasse: 'invite123' },
] as const;
