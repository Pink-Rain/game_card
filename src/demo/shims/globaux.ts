// Démo : le Buffer de Node, posé sur l'objet global avant que les modules du serveur ne se chargent.
import { BufferDemo } from './octets.ts';

(globalThis as { Buffer?: unknown }).Buffer ??= BufferDemo;
