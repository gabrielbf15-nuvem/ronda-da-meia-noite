import { ICONES } from 'virtual:icones'

/** Desenhos de game-icons.net (CC BY 3.0). O nome precisa aparecer escrito em algum arquivo de src. */
export function Icone({ nome, tamanho = 4 }: { nome: string; tamanho?: number }) {
  const lado = `${tamanho}rem`
  return (
    <svg
      className="icone"
      viewBox="0 0 512 512"
      style={{ width: lado, height: lado }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONES[nome] ?? '' }}
    />
  )
}
