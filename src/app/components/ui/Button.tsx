'use client'

import type { ReactNode } from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'outline' | 'glass'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
  icon?: ReactNode
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-primary text-white hover:bg-primary-dark shadow-md shadow-primary/20',
    secondary:
      'bg-secondary text-white hover:bg-rose-700 shadow-md shadow-secondary/20',
    outline:
      'border border-primary/25 bg-white text-primary hover:border-primary hover:bg-primary/5',
    glass:
      'glass text-primary hover:bg-white'
  }

  const sizes = {
    sm: 'min-h-[40px] px-4 py-2 text-xs sm:text-sm',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[52px] px-7 py-3.5 text-base'
  }

  return (
    <button
      type={type}
      className={`
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-bold
        transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60
        ${className}
      `}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
