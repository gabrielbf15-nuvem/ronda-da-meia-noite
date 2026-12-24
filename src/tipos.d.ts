/// <reference types="vite/client" />
declare module 'virtual:icones' {
  const ICONES: Record<string, string>
  export default ICONES
}
/** Retratos pintados que existem em public/arte, sem a extensão. */
declare module 'virtual:arte' {
  const RETRATOS: string[]
  export default RETRATOS
}
