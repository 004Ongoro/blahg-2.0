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

const jetbrainsMono = {
  variable: '--font-mono',
}

const baseUrl = getBaseUrl()
const gaId = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'Blog by George Ongoro - Tech and Coding',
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
                  jobTitle: 'Full-Stack Software Engineer',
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
                    'Java'
                  ]
                },
              ],
            }),
          }}
        />
      </head>
      <body className={`${jetbrainsMono.variable} font-sans antialiased`}>
        {/* Google Analytics */}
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
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <FestiveSnow />
          {children}
          <Toaster />
          <ScrollProgress />
          <CookieBanner />
          <ExitIntentNewsletter />
          <ContactDialog trigger={
            <button
              className="fixed bottom-24 right-8 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-foreground/5 bg-background/70 backdrop-blur-md shadow-sm text-foreground hover:bg-foreground/5 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              aria-label="Contact"
            >
              <MessageSquare className="h-5 w-5" />
            </button>
          } />
        </ThemeProvider>
      </body>
    </html>
  )
}
