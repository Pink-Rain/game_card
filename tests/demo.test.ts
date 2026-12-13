// Démo (GitHub Pages) : les remplaçants de node:crypto et de Buffer du serveur qui tourne dans le navigateur
// (src/demo/shims) donnent les mêmes résultats que Node.
import { createHash as hashNode } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { createHash, randomBytes, randomInt, timingSafeEqual } from '../src/demo/shims/crypto.ts';
import { octets } from '../src/demo/shims/octets.ts';

describe('Démo : remplaçants de Node', () => {
  it('SHA-256 comme Node, en hex et en octets', () => {
    for (const texte of ['', 'abc', 'é'.repeat(100), 'x'.repeat(55), 'y'.repeat(56), 'z'.repeat(64), 'jeton-'.repeat(300)]) {
      expect(createHash('sha256').update(texte).digest('hex')).toBe(hashNode('sha256').update(texte).digest('hex'));
      expect([...(createHash('sha256').update(texte).digest() as Uint8Array)]).toEqual([...hashNode('sha256').update(texte).digest()]);
    }
  });

  it('base64url, base64 et hex comme Buffer', () => {
    for (let n = 0; n < 40; n++) {
      const o = randomBytes(n);
      const b = Buffer.from(o);
      expect(o.toString('base64url')).toBe(b.toString('base64url'));
      expect(o.toString('base64')).toBe(b.toString('base64'));
      expect(o.toString('hex')).toBe(b.toString('hex'));
      expect([...octets(b.toString('base64url'), 'base64url')]).toEqual([...b]);
      expect([...octets(b.toString('hex'), 'hex')]).toEqual([...b]);
    }
  });

  it('tirages et comparaisons', () => {
    for (let i = 0; i < 200; i++) { const r = randomInt(7); expect(r >= 0 && r < 7 && Number.isInteger(r)).toBe(true); }
    expect(timingSafeEqual(octets('abc'), octets('abc'))).toBe(true);
    expect(timingSafeEqual(octets('abc'), octets('abd'))).toBe(false);
  });
});
