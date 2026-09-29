import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { icon: Parameters<typeof Icon>[0]['name']; label: string; active?: boolean }
export function IconButton({ icon, label, active = false, className = '', ...props }: IconButtonProps) { return <button className={`icon-button ${active ? 'is-active' : ''} ${className}`} aria-label={label} title={label} {...props}><Icon name={icon} /></button> }
