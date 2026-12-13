// Démo (GitHub Pages) : de quoi remplacer le Buffer de Node dans le navigateur, pour le serveur qui y tourne.
// Seul ce que le serveur emploie est fourni : Buffer.from (texte, hex, base64, base64url) et toString.

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Des octets qui savent s'écrire en hex, base64 ou base64url, comme un Buffer de Node. */
export class Octets extends Uint8Array {
  override toString(codage = 'utf8'): string {
    if (codage === 'hex') return Array.from(this, (o) => o.toString(16).padStart(2, '0')).join('');
    if (codage === 'base64' || codage === 'base64url') {
      let s = '';
      for (let i = 0; i < this.length; i += 3) {
        const a = this[i]!, b = this[i + 1], c = this[i + 2];
        const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
        s += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + (b === undefined ? '=' : B64[(n >> 6) & 63]!) + (c === undefined ? '=' : B64[n & 63]!);
      }
      return codage === 'base64' ? s : s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return new TextDecoder().decode(this);
  }
}

export function octets(valeur: string | ArrayLike<number>, codage = 'utf8'): Octets {
  if (typeof valeur !== 'string') { const r = new Octets(valeur.length); r.set(valeur); return r; }
  if (codage === 'hex') return octets((valeur.match(/../g) ?? []).map((h) => parseInt(h, 16)));
  if (codage === 'base64' || codage === 'base64url') {
    const propre = valeur.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    const sortie: number[] = [];
    let n = 0, bits = 0;
    for (const car of propre) {
      n = (n << 6) | B64.indexOf(car);
      bits += 6;
      if (bits >= 8) { bits -= 8; sortie.push((n >> bits) & 255); }
    }
    return octets(sortie);
  }
  return octets(new TextEncoder().encode(valeur));
}

/** Le Buffer global que le serveur attend (Buffer.from seulement). */
export const BufferDemo = { from: octets, isBuffer: (x: unknown) => x instanceof Octets };
