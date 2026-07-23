// CSS side-effect imports (web-only fonts in src/global.css).
// expo-env.d.ts provides this when the dev server has run at least once;
// this committed declaration keeps `tsc --noEmit` green on a fresh clone.
declare module '*.css';
