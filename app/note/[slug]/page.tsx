import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { MarkdownContent } from '@/components/MarkdownContent'
import GiscusComments from '@/components/GiscusComments'
import { Newsletter } from '@/components/Newsletter'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import { getBaseUrl } from '@/lib/utils'
import { ChevronLeft, Calendar, Clock, User, Zap, ArrowLeft } from 'lucide-react'
import { PostReactions } from '@/components/PostReactions'
import { SocialShare } from '@/components/SocialShare'
import { FormattedDate } from '@/components/FormattedDate'
import { VerifiedBadge } from '@/components/VerifiedBadge'

// Enable ISR: Cache on Netlify Edge CDN, revalidating in background or on-demand via revalidatePath
export const revalidate = 60

export async function generateStaticParams() {
  try {
    await dbConnect()
    const notes = await Post.find({ published: true, isDraft: { $ne: true }, type: 'note' }).select('slug').lean()
    return notes.map((note: any) => ({
      slug: note.slug,
    }))
  } catch (error) {
    console.error('Error generating static params for notes:', error)
    return []
  }
}

interface Props {
  params: Promise<{ slug: string }>
}

async function getNote(slug: string) {
  try {
    await dbConnect()
    const post = await Post.findOne({ slug, published: true, isDraft: { $ne: true } }).lean()
    return post ? JSON.parse(JSON.stringify(post)) : null
  } catch (error) {
    console.error('Error fetching note:', error)
    return null
  }
}

async function getRelatedNotes(currentSlug: string, tags: string[]) {
  try {
    await dbConnect()
    let posts = await Post.find({
      published: true,
      isDraft: { $ne: true },
      slug: { $ne: currentSlug },
      tags: { $in: tags }
    })
    .select('title slug excerpt createdAt readTime tags type')
    .limit(3)
    .lean()
    
    if (posts.length < 3) {
      const existingSlugs = [currentSlug, ...posts.map((p: any) => p.slug)]
      const fallback = await Post.find({
        published: true,
        isDraft: { $ne: true },
        slug: { $nin: existingSlugs }
      })
      .sort({ createdAt: -1 })
      .select('title slug excerpt createdAt readTime tags type')
      .limit(3 - posts.length)
      .lean()

      posts = [...posts, ...fallback]
    }

    return JSON.parse(JSON.stringify(posts))
  } catch (error) {
    console.error('Error fetching related notes:', error)
    return []
  }
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const note = await getNote(slug)

  if (!note) {
    return { title: 'Note Not Found' }
  }

  const baseUrl = getBaseUrl()
  const ogImageUrl = `${baseUrl}/note/${slug}/opengraph-image`

  return {
    title: note.title,
    description: note.excerpt,
    alternates: {
      canonical: `${baseUrl}/note/${slug}`,
    },
    openGraph: {
      title: note.title,
      description: note.excerpt,
      type: 'article',
      publishedTime: note.createdAt,
      authors: [note.isGuest ? (note.authorName || 'Guest Author') : 'George Ongoro'],
      tags: note.tags,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: note.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: note.title,
      description: note.excerpt,
      images: [ogImageUrl],
    },
  }
}

export default async function NotePage({ params }: Props) {
  const { slug } = await params
  const note = await getNote(slug)

  if (!note) {
    notFound()
  }

  // If a long-form article was requested on /note/, redirect to /post/
  if (note.type === 'post') {
    redirect(`/post/${slug}`)
  }

  const relatedNotes = await getRelatedNotes(slug, note.tags || [])
  const baseUrl = getBaseUrl()
  const ogImageUrl = `${baseUrl}/note/${slug}/opengraph-image`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${baseUrl}/note/${slug}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: baseUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Notes',
            item: `${baseUrl}/?filter=notes`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: note.title,
            item: `${baseUrl}/note/${slug}`,
          },
        ],
      },
      {
        '@type': 'BlogPosting',
        '@id': `${baseUrl}/note/${slug}#article`,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${baseUrl}/#website`,
          name: 'George Ongoro Blog',
          url: baseUrl,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${baseUrl}/note/${slug}`,
        },
        headline: note.title,
        description: note.excerpt,
        image: [ogImageUrl],
        inLanguage: 'en-US',
        keywords: note.tags?.join(', '),
        wordCount: note.content ? note.content.split(/\s+/).length : undefined,
        datePublished: new Date(note.createdAt).toISOString(),
        dateModified: new Date(note.updatedAt || note.createdAt).toISOString(),
        author: {
          '@type': 'Person',
          name: note.isGuest ? (note.authorName || 'Guest Author') : 'George Ongoro',
          url: note.isGuest && note.authorBio ? (note.authorBio.startsWith('http') ? note.authorBio : `https://${note.authorBio}`) : `${baseUrl}/about`,
          sameAs: note.isGuest ? undefined : [
            'https://x.com/ongorogeorg_e',
            'https://github.com/004Ongoro',
            'https://linkedin.com/in/georgeongoro2',
          ],
        },
        publisher: {
          '@type': 'Person',
          '@id': `${baseUrl}/#person`,
          name: 'George Ongoro',
          url: `${baseUrl}/about`,
        },
      },
    ],
  }

  return (
    <div className="min-h-screen flex flex-col relative reading-page-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-8 md:pt-12 pb-16 w-full space-y-8">
        {/* Navigation & Actions Top Bar */}
        <div className="flex items-center justify-between border-b-[1.5px] border-dashed border-soft pb-4">
          <Link
            href="/?filter=notes"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-[1.5px] border-border bg-card text-foreground font-mono font-bold text-xs shadow-[2px_2px_0_var(--shadow-color)] hover:bg-lime hover:text-[#16161A] transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All notes</span>
          </Link>
          <SocialShare title={note.title} slug={`note/${slug}`} />
        </div>

        {/* Note Article Body Card */}
        <article className="space-y-7">
          {/* Header Metadata */}
          <header className="space-y-4 border-b-[1.5px] border-dashed border-soft pb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tactile-pill !bg-marigold !text-[#16161A]">
                <Zap size={12} />
                <span>Short note</span>
              </span>

              <span className="tactile-pill !bg-secondary !text-muted-foreground">
                <Clock size={11} />
                <span>&lt; 30s read</span>
              </span>

              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground ml-auto">
                <Calendar size={12} className="text-tangerine" />
                <FormattedDate date={note.createdAt} />
              </div>
            </div>

            <h1 className="font-display text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight leading-snug text-foreground">
              {note.title}
            </h1>

            {/* Author Credit */}
            <div className="flex items-center gap-3 pt-1">
              <div className="h-9 w-9 rounded-xl bg-tangerine text-[#16161A] flex items-center justify-center font-display font-extrabold text-xs border-[1.5px] border-border shadow-[2px_2px_0_var(--shadow-color)] shrink-0">
                {note.isGuest ? (note.authorName ? note.authorName.charAt(0).toUpperCase() : 'G') : 'g.'}
              </div>
              <div className="text-xs font-mono">
                <span className="text-muted-foreground">Written by </span>
                <span className="font-bold text-foreground inline-flex items-center gap-1.5 align-middle">
                  {note.isGuest ? (
                    note.authorName || 'Guest Author'
                  ) : (
                    <>
                      <span>George Ongoro</span>
                      <VerifiedBadge size="sm" tooltipSide="top" />
                    </>
                  )}
                </span>
              </div>
            </div>
          </header>

          {/* Markdown Content */}
          <div className="prose-brutal text-base leading-relaxed">
            <MarkdownContent content={note.content} />
          </div>

          {/* Tags Chips */}
          {note.tags && note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-4 border-t-[1.5px] border-dashed border-soft">
              {note.tags.map((tag: string) => (
                <Link
                  key={tag}
                  href={`/tags?tag=${encodeURIComponent(tag)}`}
                  className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-md bg-secondary text-muted-foreground border border-soft hover:bg-lime hover:text-[#16161A] hover:border-border transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </article>

        {/* Related Notes and Articles */}
        {relatedNotes && relatedNotes.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              More notes &amp; posts
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {relatedNotes.map((item: any) => (
                <Link
                  key={item.slug}
                  href={item.type === 'note' ? `/note/${item.slug}` : `/post/${item.slug}`}
                  className="p-4 border-[1.5px] border-border bg-card shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md hover:bg-marigold-soft transition-all rounded-[18px] flex flex-col justify-between group"
                >
                  <span className="text-[10px] font-mono text-tangerine uppercase font-bold mb-1">
                    {item.type === 'note' ? 'Note' : 'Article'}
                  </span>
                  <h3 className="font-display text-sm font-bold text-foreground line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Engagement: Reactions & Comments */}
        <div className="space-y-10 pt-4">
          <PostReactions
            slug={slug}
            initialReactions={note.reactions ? JSON.parse(JSON.stringify(note.reactions)) : {}}
          />

          <Newsletter />

          <GiscusComments />
        </div>
      </main>

      <Footer />
    </div>
  )
}
