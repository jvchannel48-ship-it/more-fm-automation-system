import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { BottomNav } from '@/components/station/bottom-nav'
import { WelcomeSetup } from '@/components/station/welcome-setup'
import { PwaRegister } from '@/components/pwa-register'
import { PodcastPlaybackManager } from '@/components/podcast-playback-manager'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'HOME RADIO PHILIPPINES',
  description: 'HOME RADIO PHILIPPINES — relaxing music, podcasts and online radio.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'HOME RADIO PHILIPPINES', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon.svg', apple: '/icon.svg', shortcut: '/icon.svg' },
}
export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#080d18',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
    <body className="antialiased">
      <div className="pb-28">{children}</div>
      <audio id="ysfm-podcast-audio" preload="none" className="hidden" />
      <PodcastPlaybackManager />
      <PwaRegister />
      <BottomNav />
      <WelcomeSetup />
    </body>
  </html>
}
