import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    absolute: 'Private Telemetry',
  },
  description: 'Private client-side telemetry.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: {
      index: false,
      follow: false,
      nocache: true,
      noimageindex: true,
      'max-snippet': 0,
      'max-image-preview': 'none',
      'max-video-preview': -1,
    },
  },
  alternates: null,
  openGraph: null,
  twitter: null,
  keywords: null,
  authors: null,
}

export default function PrivateChronoLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
