// Démo (GitHub Pages) : node:fs, node:path, node:url, node:http et pg n'existent pas dans le navigateur. Le serveur de
// la démo n'en a pas besoin (ni fichiers, ni Postgres distant : sa base est PGlite dans le navigateur) ; ces
// remplaçants permettent seulement de charger ses modules.

const absent = (nom: string) => () => { throw new Error(`${nom} n'existe pas dans la démo.`); };

export const mkdirSync = () => undefined;
export const existsSync = () => false;
export const statSync = absent('statSync');
export const createReadStream = absent('createReadStream');
export const readFileSync = absent('readFileSync');
export const readdirSync = () => [];
export const renameSync = absent('renameSync');
export const writeFileSync = absent('writeFileSync');
export const join = (...morceaux: string[]) => morceaux.join('/').replace(/\/+/g, '/');
export const normalize = (chemin: string) => chemin;
export const extname = (chemin: string) => /\.[^./]*$/.exec(chemin)?.[0] ?? '';
export const resolve = join;
export const fileURLToPath = (u: string) => u;
export const createServer = absent('createServer');
export default { Pool: absent('pg') };
