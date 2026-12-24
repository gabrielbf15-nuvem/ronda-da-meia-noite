import { useState } from 'react'
import type { Carta, CategoriaCarta } from '../../engine/tipos'
import { CartaVisual, NOME_CATEGORIA, Painel } from '../comum'

export function Baralho({ cartas: todas, vistas, segredos, aoFechar }: { cartas: Carta[]; vistas: string[]; segredos: string[]; aoFechar: () => void }) {
  const [categoria, setCategoria] = useState<CategoriaCarta | 'todas'>('todas')
  // Carta secreta não entra nem na conta antes de ser descoberta.
  const cartas = todas.filter((c) => !c.secreta || segredos.includes(c.id))
  const conhecida = (c: Carta) => vistas.includes(c.id) || segredos.includes(c.id)
  const categorias = (Object.keys(NOME_CATEGORIA) as CategoriaCarta[]).filter((k) => cartas.some((c) => c.categoria === k))
  const conhecidas = cartas.filter(conhecida)
  const doFiltro = cartas.filter((c) => categoria === 'todas' || c.categoria === categoria)
  const mostrar = doFiltro.filter(conhecida)
  const faltam = doFiltro.length - mostrar.length
  return (
    <Painel titulo="Baralho" aoFechar={aoFechar}>
      <p className="baralho-total">{conhecidas.length} de {cartas.length} cartas encontradas em todas as tuas rondas</p>
      <div className="baralho-filtros" role="group" aria-label="Mostrar cartas de">
        {(['todas', ...categorias] as const).map((k) => (
          <button key={k} type="button" className="filtro controle" aria-pressed={categoria === k} onClick={() => setCategoria(k)}>
            {k === 'todas' ? 'Todas' : NOME_CATEGORIA[k]}
          </button>
        ))}
      </div>
      {mostrar.length > 0 && (
        <div className="baralho-cartas">
          {mostrar.map((c) => <CartaVisual key={c.id} carta={c} tamanho="pequena" />)}
        </div>
      )}
      {faltam > 0 && (
        <p className="baralho-faltam">
          {mostrar.length === 0 && 'Nenhuma carta daqui passou pela tua mão ainda. '}
          {faltam === 1 ? 'Falta encontrar 1 carta.' : `Faltam encontrar ${faltam} cartas.`} Elas aparecem nas batalhas e nas escolhas da jornada.
        </p>
      )}
    </Painel>
  )
}
