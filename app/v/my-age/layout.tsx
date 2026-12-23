
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    absolute: 'My Real Age | Personal Timeline',
  },

  description:
    'A personal, live timeline showing my exact age, time lived, upcoming milestones, astronomical data, and other representations of time.',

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
      noarchive: true,
      nosnippet: true,
      noimageindex: true,
      'max-snippet': 0,
      'max-image-preview': 'none',
      'max-video-preview': -1,
    },
  },
}

export default function PrivateChronoLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <>{children}</>
}
