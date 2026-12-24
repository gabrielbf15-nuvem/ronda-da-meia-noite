import { useEffect, useRef } from 'react'
import { imagemClasse } from '../../arte/luta'
import type { ClasseId } from '../../engine/tipos'
import { usarJogo } from './jogo'

const arte = (n: string) => `${import.meta.env.BASE_URL}arte/${n}.webp`

/** Busto de quem fala. Usa a figura que o jogador montou, se houver. */
export function Retrato({ id, classe, className = '' }: { id?: string; classe: ClasseId; className?: string }) {
  const { palco } = usarJogo()
  const roupa = id ? palco?.roupas.get(id) : undefined
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const img = roupa?.textura.image as HTMLCanvasElement | undefined
    if (!img || !ref.current) return
    ref.current.width = img.width
    ref.current.height = img.height
    ref.current.getContext('2d')?.drawImage(img, 0, 0)
  }, [roupa])
  return (
    <span className={`retrato retrato-${classe} ${className}`} aria-hidden="true">
      {roupa ? <canvas ref={ref} /> : <img src={arte(imagemClasse(classe))} alt="" />}
    </span>
  )
}
export const imagemArte = arte
