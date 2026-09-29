import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { children: ReactNode; tone?: 'primary' | 'secondary' | 'quiet' }
export function Button({ children, tone = 'secondary', className = '', ...props }: ButtonProps) { return <button className={`button button--${tone} ${className}`} {...props}>{children}</button> }
