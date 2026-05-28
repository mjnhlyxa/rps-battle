import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'rps-battle — Rock Paper Scissors Online',
  description: 'Play Rock Paper Scissors instantly online with friends or strangers. No signup required.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
