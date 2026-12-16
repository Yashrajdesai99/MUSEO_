import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { SearchModal } from '@/components/SearchModal';
import { EntityDetailModal } from '@/components/EntityDetailModal';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import { CursorEffect } from '@/components/CursorEffect';
import { ArchivalHUD } from '@/components/ArchivalHUD';
import { ShortcutsModal } from '@/components/ShortcutsModal';
import { GlobalSoundProvider } from '@/components/GlobalSoundProvider';
import { BlockWipeTransition } from '@/components/animations/BlockWipeTransition';
import { MuseoScrollProgress } from '@/components/animations/MuseoScrollProgress';
import Footer from '@/components/Footer';
import { MuseoExplorerCompanion } from '@/components/explorer';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MUSEO // Digital Museum of Deep Time',
  description:
    'Explore 4.54 billion years of Earth history and inspect 44 fossil and archaeological specimens in interactive 3D directly in your browser. Free, no account required.',
  keywords: [
    'Digital Museum',
    'Deep Time',
    'Paleontology',
    'Earth Evolution',
    '3D Specimens',
    'WebGL',
    'Three.js',
    'Interactive Museum',
  ],
  authors: [{ name: 'MUSEO Curatorial Alliance' }],
  metadataBase: new URL('https://museo-deeptime.vercel.app'),
  icons: {
    icon: '/images/museo-logo.png',
    apple: '/images/museo-logo.png',
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'MUSEO // 3D Digital Museum of Deep Time & Evolution',
    description:
      'Experience 4.5 billion years of Earth history in interactive 3D. Inspect verified fossil specimens, simulate geological weathering, and journey through deep time.',
    url: 'https://museo-deeptime.vercel.app',
    siteName: 'MUSEO',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MUSEO // 3D Digital Museum of Deep Time & Evolution',
    description:
      'Experience 4.5 billion years of Earth history in interactive 3D. Free digital exhibition pass.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="bg-[#0A0A0A] text-[#EDE9E0] font-sans antialiased selection:bg-[#FFD400] selection:text-[#0A0A0A]">
        {/* Skip to Content for Keyboard and Screen Reader Accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[99999] focus:px-4 focus:py-2.5 focus:bg-[#0A0A0A] focus:text-[#FFD400] focus:border focus:border-[#FFD400] focus:font-mono focus:text-xs focus:font-bold focus:uppercase focus:outline-none"
        >
          Skip to main content
        </a>
        <SmoothScrollProvider>
          <AuthGuard>
            <GlobalSoundProvider />
            <CursorEffect />
            <ArchivalHUD />
            <Navbar />
            <MuseoScrollProgress />
            <SearchModal />
            <ShortcutsModal />
            <EntityDetailModal />
            <BlockWipeTransition>
              <div id="main-content" className="relative outline-none">
                {children}
              </div>
            </BlockWipeTransition>
            <Footer />
            <MuseoExplorerCompanion />
          </AuthGuard>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
