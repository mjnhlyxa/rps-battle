import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'rps-battle — Rock Paper Scissors Online',
  description: 'Play Rock Paper Scissors instantly online with friends or strangers. No signup required.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  )
}
