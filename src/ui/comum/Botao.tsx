import type { ButtonHTMLAttributes } from 'react'
import { Icone } from './Icone'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tipo?: 'principal' | 'simples'
  icone?: string
}

export function Botao({ tipo = 'simples', icone, className = '', children, ...resto }: Props) {
  return (
    <button {...resto} type="button" className={`botao botao-${tipo} ${className}`}>
      {icone && <Icone nome={icone} />}
      {children}
    </button>
  )
}
