/** Sem I, L, O e U, que se confundem com outros na hora de anotar. */
const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const TAMANHO = 12

/**
 * Doze sinais entre 32 dão 60 bits: mais de um quintilhão de códigos. Quem tem o código tem a
 * jornada, então ele vem do sorteio seguro do navegador, nunca de Math.random.
 */
export function novoCodigo(): string {
  return [...crypto.getRandomValues(new Uint8Array(TAMANHO))].map((n) => LETRAS[n % 32]).join('')
}

/** Aceita minúsculas, espaços, traços e as trocas comuns. Devolve null se não puder ser um código. */
export function lerCodigo(texto: string): string | null {
  const limpo = texto.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  return limpo.length === TAMANHO && [...limpo].every((l) => LETRAS.includes(l)) ? limpo : null
}

/** Em grupos de quatro, para ler e anotar. */
export const mostrarCodigo = (codigo: string) => codigo.match(/.{4}/g)!.join('-')
