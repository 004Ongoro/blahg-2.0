import type { Metadata } from 'next'
import Script from 'next/script'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { ScrollProgress } from '@/components/ScrollProgress'
import { ContactDialog } from '@/components/ContactDialog'
import { MessageSquare } from 'lucide-react'
import { getBaseUrl } from '@/lib/utils'
import { CookieBanner } from '@/components/CookieBanner'
import { ExitIntentNewsletter } from '@/components/ExitIntentNewsletter'
import { FestiveSnow } from '@/components/FestiveSnow'
import './globals.css'

const baseUrl = getBaseUrl()
const gaId = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'George Ongoro — Blog & Field Notes',
    template: '%s | George Ongoro',
  },
  description: 'Technical notes, hands-on programming guides, and developer experiments by George Ongoro.',
  keywords: ['George Ongoro', 'developer', 'blog', 'programming', 'Next.js', 'MongoDB', 'TypeScript'],
  authors: [{ name: 'George Ongoro', url: `${baseUrl}/about` }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: baseUrl,
    siteName: 'George Ongoro Blog',
    images: [
      {
        url: `${baseUrl}/api/og?title=${encodeURIComponent('George Ongoro Blog')}`,
        width: 1200,
        height: 630,
        alt: 'George Ongoro Blog',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    creator: '@004Ongoro',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: baseUrl,
    types: {
      'application/rss+xml': `${baseUrl}/rss.xml`,
    },
  },
  verification: {
    google: 'google552c40fff26b610e',
  },
  other: {
    'opensearch-description': `${baseUrl}/opensearch.xml`,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <head>
        <link rel="search" type="application/opensearchdescription+xml" title="George Ongoro Blog" href="/opensearch.xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="google-adsense-account" content="ca-pub-1908166869645479" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': `${baseUrl}/#website`,
                  url: baseUrl,
                  name: 'George Ongoro Blog',
                  description: 'Technical notes, hands-on programming guides, and developer experiments by George Ongoro.',
                  publisher: {
                    '@id': `${baseUrl}/#person`,
                  },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: `${baseUrl}/archive?q={search_term_string}`,
                    'query-input': 'required name=search_term_string',
                  },
                },
                {
                  '@type': 'Person',
                  '@id': `${baseUrl}/#person`,
                  name: 'George Ongoro',
                  url: `${baseUrl}/about`,
                  jobTitle: 'Full-Stack Developer',
                  description: 'Full-stack developer, open source contributor, and tech writer based in Nairobi.',
                  image: `${baseUrl}/api/og?title=George+Ongoro`,
                  sameAs: [
                    'https://x.com/ongorogeorg_e',
                    'https://github.com/004Ongoro',
                    'https://linkedin.com/in/georgeongoro2',
                  ],
                  knowsAbout: [
                    'Web Development',
                    'TypeScript',
                    'JavaScript',
                    'Next.js',
                    'Node.js',
                    'MongoDB',
                    'Full-Stack Development',
                    'DevOps & Tooling',
                    'Go',
                    'Java',
                  ],
                },
              ],
            }),
          }}
        />
      </head>
      <body className="font-sans antialiased">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
          </>
        )}

        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <FestiveSnow />
          {children}
          <Toaster />
          <ScrollProgress />
          <CookieBanner />
          <ExitIntentNewsletter />
          <ContactDialog
            trigger={
              <button
                className="fixed bottom-24 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-border bg-card text-foreground shadow-tactile-sm hover:bg-lime hover:text-[#16161A] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 transition-all cursor-pointer"
                aria-label="Say hi"
                title="Say hi"
              >
                <MessageSquare className="h-4 w-4" />
              </button>
            }
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
