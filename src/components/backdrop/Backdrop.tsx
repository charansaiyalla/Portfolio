import type { CSSProperties } from 'react';
import { getGrainTextures } from './grainTexture';
import './backdrop.css';

/**
 * The site's background: near-black with a restrained crimson glow and a
 * faint film grain. Shared by the intro and the hero so they match exactly.
 */
export function Backdrop() {
  const style = { '--backdrop-grain': `url(${getGrainTextures().contrast})` } as CSSProperties;
  return <div className="backdrop" style={style} aria-hidden="true" />;
}
