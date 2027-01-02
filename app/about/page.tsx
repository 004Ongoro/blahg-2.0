import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Mascot } from '@/components/Mascot'
import { CommunityCallout } from '@/components/CommunityCallout'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { Metadata } from 'next'
import { getBaseUrl } from '@/lib/utils'

const baseUrl = getBaseUrl()

export const metadata: Metadata = {
  title: 'About Me',
  description: 'Full-stack developer, open source contributor, and tech volunteer based in Nairobi specializing in React, Next.js, Go, TypeScript, and practical tooling.',
  alternates: {
    canonical: `${baseUrl}/about`,
  },
  openGraph: {
    title: 'About George Ongoro',
    description: 'Full-stack developer, open source contributor, and tech volunteer based in Nairobi specializing in React, Next.js, Go, TypeScript, and practical tooling.',
    url: `${baseUrl}/about`,
    type: 'profile',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About George Ongoro',
    description: 'Full-stack developer, open source contributor, and tech writer based in Nairobi.',
  },
}

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col relative reading-page-bg">
      <Header />
      
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-8 md:pt-14 pb-16 w-full">
        <article className="space-y-10">
          <header className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <Mascot variant="about" tooltip="that's me!" />
            <div className="space-y-3">
              <span className="tactile-pill !bg-lime !text-[#16161A]">About me</span>
              <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.06] text-balance">
                Building, writing, and <span className="hero-highlight">tinkering</span> in Nairobi.
              </h1>
            </div>
          </header>

          <div className="space-y-5 text-base md:text-lg leading-relaxed text-muted-foreground">
            <p>
              I&apos;m George, a full-stack developer based in Nairobi. My days are spent navigating{' '}
              <span className="text-foreground font-semibold">React, C#, Java, JavaScript,</span> and{' '}
              <span className="text-foreground font-semibold">Go</span>. Outside client work, I contribute to
              open source and volunteer tech help for organizations around Nairobi.
            </p>

            <p>
              I&apos;m driven by curiosity — tinkering with new tools, reading good books, gaming, writing,
              and hanging out around the terminal.
            </p>

            <h2 className="font-display text-2xl font-extrabold text-foreground pt-4">
              Why this blog?
            </h2>

            <p>
              I started this space to keep notes on what I learn, share honest opinions, and leave a trail
              of fixes that might save another developer an afternoon.
            </p>
          </div>

          <CommunityCallout />

          <footer className="pt-8 border-t-[1.5px] border-dashed border-soft flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-[1.5px] border-border bg-tangerine text-[#16161A] font-display text-sm font-bold shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md transition-all"
            >
              <span>Back to posts</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="https://george.geohack.top"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-[1.5px] border-border bg-card text-foreground font-display text-sm font-bold shadow-tactile-sm hover:bg-lime hover:text-[#16161A] transition-all"
            >
              <span>See my portfolio →</span>
            </a>
          </footer>
        </article>
      </main>

      <Footer />
    </div>
  )
}
