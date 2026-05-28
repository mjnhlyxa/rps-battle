'use client'

import React from 'react'

interface BadgeProps {
  variant?: 'success' | 'warning' | 'error'
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'success', children, className = '' }: BadgeProps) {
  const variants = {
    success: 'bg-success/15 text-success',
    warning: 'bg-draw/15 text-draw',
    error: 'bg-error/15 text-error',
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}
