declare module 'wawoff2' {
  /** A WOFF2 font as a TTF or OTF font. */
  export function decompress(woff2: Uint8Array): Promise<Uint8Array>;
  export function compress(font: Uint8Array): Promise<Uint8Array>;
}
