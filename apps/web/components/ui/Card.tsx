'use client'

import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  hoverable?: boolean
  onClick?: () => void
}

export function Card({ children, className = '', hoverable, onClick }: CardProps) {
  return (
    <div
      className={`bg-surface border border-border rounded-lg p-5 ${hoverable ? 'cursor-pointer transition-all duration-150 hover:bg-surface-hover hover:border-primary hover:-translate-y-0.5 hover:shadow-md' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
