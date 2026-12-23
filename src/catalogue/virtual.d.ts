/** Made by the lists plugin in vite.config.ts from src/catalogue/build.ts. */
declare module 'virtual:catalogue' {
  const groups: import('./types').CatalogueGroup[]
  export default groups
}

declare module 'virtual:counts' {
  const counts: typeof import('./build').counts
  export default counts
}
