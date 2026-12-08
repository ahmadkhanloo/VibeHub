import type { Buffer } from 'buffer';

export class Relay {
  constructor(options?: { cols?: number; rows?: number; cursor?: [number, number] | null });
  push(data: Buffer): Buffer;
  tick(): Buffer;
  input(data: Buffer): Buffer;
  resize(cols: number, rows: number): void;
}
