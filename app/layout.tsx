import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { RadioPlayer } from '@/components/station/radio-player'
import { BottomNav } from '@/components/station/bottom-nav'
import { WelcomeSetup } from '@/components/station/welcome-setup'\nimport { MicrosoftAiAssistant } from '@/components/station/microsoft-ai-assistant'
const geist=Geist({subsets:['latin'],variable:'--font-geist'});const geistMono=Geist_Mono({subsets:['latin'],variable:'--font-geist-mono'})
export const metadata:Metadata={title:'YS FM 107.1 — YOUR HOME OF ROMANTIC MUSIC',description:'YS FM 107.1 — Pop & Contemporary music, OPM favorites and romantic hits.',generator:'v0.app',icons:{icon:'/ys-fm-logo.svg',shortcut:'/ys-fm-logo.svg',apple:'/ys-fm-logo.svg'}}
export const viewport:Viewport={colorScheme:'dark',themeColor:'#000000',width:'device-width',initialScale:1,minimumScale:1,maximumScale:1,userScalable:false}
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){const adsenseClient=process.env.NEXT_PUBLIC_ADSENSE_CLIENT;return <html lang="fil" className={geist.variable+' '+geistMono.variable}><body className="antialiased">{adsenseClient&&process.env.NODE_ENV==='production'&&<Script id="google-adsense" async strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`} crossOrigin="anonymous"/>}<div className="pb-40">{children}</div><RadioPlayer/><BottomNav/><WelcomeSetup/><MicrosoftAiAssistant/>{process.env.NODE_ENV==='production'&&<Analytics/>}</body></html>}