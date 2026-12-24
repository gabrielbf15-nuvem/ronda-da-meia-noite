/// <reference types="vite/client" />
declare module 'virtual:icones' {
  const ICONES: Record<string, string>
  export default ICONES
}
/** Retratos e pinturas de cenário que existem em public/arte, sem a extensão. */
declare module 'virtual:arte' {
  const ARTE: string[]
  export default ARTE
}
