// San Francisco for the iOS screens only (Apple's font license covers mock-ups of Apple-platform UI).
// Loaded from a public jsDelivr mirror, not bundled. The @font-face rules are injected the first
// time an iOS screen mounts, so desktop templates never download or embed it, and the browser only
// fetches the weights that actually render. Apple devices use the installed system font instead.
import { useEffect } from 'react';

const BASE = 'https://cdn.jsdelivr.net/gh/sahibjotsaggu/San-Francisco-Pro-Fonts@8bfea09aa6f1';
const FACES: [family: string, file: string, weight: number][] = [
  ['SF Pro Text', 'SF-Pro-Text-Regular', 400],
  ['SF Pro Text', 'SF-Pro-Text-Medium', 500],
  ['SF Pro Text', 'SF-Pro-Text-Semibold', 600],
  ['SF Pro Text', 'SF-Pro-Text-Bold', 700],
  ['SF Pro Display', 'SF-Pro-Display-Regular', 400],
  ['SF Pro Display', 'SF-Pro-Display-Medium', 500],
  ['SF Pro Display', 'SF-Pro-Display-Semibold', 600],
  ['SF Pro Display', 'SF-Pro-Display-Bold', 700],
];

export function useSFPro() {
  useEffect(() => {
    if (document.getElementById('lb-sf-pro')) return;
    const style = document.createElement('style');
    style.id = 'lb-sf-pro';
    style.textContent = FACES.map(
      ([family, file, weight]) =>
        `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:local('${family}'),url('${BASE}/${file}.otf') format('opentype');}`,
    ).join('\n');
    document.head.appendChild(style);
  }, []);
}
