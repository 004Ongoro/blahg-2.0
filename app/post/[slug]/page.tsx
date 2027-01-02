import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { MarkdownContent } from '@/components/MarkdownContent'
import { TableOfContents } from '@/components/TableOfContents'
import GiscusComments from '@/components/GiscusComments'
import { Newsletter } from '@/components/Newsletter'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import { getBaseUrl, cn } from '@/lib/utils'
import { getWatermarkedImageUrl } from '@/lib/watermark'
import { ChevronLeft, ChevronRight, Calendar, Clock, BookOpen, Sparkles, Layers } from 'lucide-react'
import { PostReactions } from '@/components/PostReactions'
import { SocialShare } from '@/components/SocialShare'
import { FormattedDate } from '@/components/FormattedDate'
import { CommunityCallout } from '@/components/CommunityCallout'
import { VerifiedBadge } from '@/components/VerifiedBadge'

// Enable ISR: Cache on Netlify Edge CDN, revalidating in background or on-demand via revalidatePath
export const revalidate = 60

// Static generation
export async function generateStaticParams() {
  try {
    await dbConnect()
    const posts = await Post.find({ published: true, isDraft: { $ne: true }, type: { $ne: 'note' } }).select('slug').lean()
    return posts.map((post: any) => ({
      slug: post.slug,
    }))
  } catch (error) {
    console.error('Error generating static params:', error)
    return []
  }
}

interface Props {
  params: Promise<{ slug: string }>
}

// Data fetching
async function getPost(slug: string) {
  try {
    await dbConnect()
    const post = await Post.findOne({ slug, published: true, isDraft: { $ne: true } }).lean()
    return post ? JSON.parse(JSON.stringify(post)) : null
  } catch (error) {
    console.error('Error fetching post:', error)
    return null
  }
}

async function getRelatedPosts(currentSlug: string, tags: string[]) {
  try {
    await dbConnect()
    let posts = await Post.find({
      published: true,
      isDraft: { $ne: true },
      slug: { $ne: currentSlug },
      tags: { $in: tags }
    })
    .select('title slug excerpt createdAt readTime tags')
    .limit(3)
    .lean()
    
    // Backfill with latest posts if fewer than 3 match tags to eliminate orphan links
    if (posts.length < 3) {
      const existingSlugs = [currentSlug, ...posts.map((p: any) => p.slug)]
      const fallback = await Post.find({
        published: true,
        isDraft: { $ne: true },
        slug: { $nin: existingSlugs }
      })
      .sort({ createdAt: -1 })
      .select('title slug excerpt createdAt readTime tags')
      .limit(3 - posts.length)
      .lean()

      posts = [...posts, ...fallback]
    }

    return JSON.parse(JSON.stringify(posts))
  } catch (error) {
    console.error('Error fetching related posts:', error)
    return []
  }
}

async function getSeriesArticles(seriesName?: string) {
  if (!seriesName) return []
  try {
    await dbConnect()
    const posts = await Post.find({
      series: seriesName,
      published: true,
      isDraft: { $ne: true }
    })
    .sort({ seriesOrder: 1, createdAt: 1 })
    .select('title slug seriesOrder')
    .lean()

    return JSON.parse(JSON.stringify(posts))
  } catch (error) {
    console.error('Error fetching series articles:', error)
    return []
  }
}

async function getPrevNextPosts(createdAt: Date) {
  try {
    await dbConnect()
    const [prevPost, nextPost] = await Promise.all([
      Post.findOne({ published: true, isDraft: { $ne: true }, createdAt: { $lt: createdAt } })
        .sort({ createdAt: -1 })
        .select('slug title')
        .lean(),
      Post.findOne({ published: true, isDraft: { $ne: true }, createdAt: { $gt: createdAt } })
        .sort({ createdAt: 1 })
        .select('slug title')
        .lean()
    ])

    return {
      prev: prevPost ? String(prevPost.slug) : null,
      next: nextPost ? String(nextPost.slug) : null,
    }
  } catch (error) {
    console.error('Error fetching prev/next posts:', error)
    return { prev: null, next: null }
  }
}

// Metadata generation
export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    return { title: 'Post Not Found' }
  }

  const baseUrl = getBaseUrl()
  const coverUrl = post.coverImage
    ? (() => {
        const watermarked = getWatermarkedImageUrl(post.coverImage, { absolute: true })
        return watermarked.startsWith('http') ? watermarked : `${baseUrl}${watermarked}`
      })()
    : null
  const ogImageUrl = coverUrl || `${baseUrl}/post/${slug}/opengraph-image`

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `${baseUrl}/post/${slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.createdAt,
      authors: [post.isGuest ? (post.authorName || 'Guest Author') : 'George Ongoro'],
      tags: post.tags,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [ogImageUrl],
    },
  }
}

// Main component
export default async function PostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    notFound()
  }

  // If a note was requested on /post/, redirect to /note/
  if (post.type === 'note') {
    redirect(`/note/${slug}`)
  }

  const relatedPosts = await getRelatedPosts(slug, post.tags || [])
  const seriesArticles = await getSeriesArticles(post.series)
  const nav = await getPrevNextPosts(post.createdAt)
  const baseUrl = getBaseUrl()
  const coverUrl = post.coverImage
    ? (() => {
        const watermarked = getWatermarkedImageUrl(post.coverImage, { absolute: true })
        return watermarked.startsWith('http') ? watermarked : `${baseUrl}${watermarked}`
      })()
    : null
  const ogImageUrl = coverUrl || `${baseUrl}/post/${slug}/opengraph-image`

  const isUpdated = post.updatedAt && new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 86400000

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${baseUrl}/post/${slug}#breadcrumb`,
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
            name: 'Articles',
            item: `${baseUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: `${baseUrl}/post/${slug}`,
          },
        ],
      },
      {
        '@type': 'BlogPosting',
        '@id': `${baseUrl}/post/${slug}#article`,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${baseUrl}/#website`,
          name: 'George Ongoro Blog',
          url: baseUrl,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${baseUrl}/post/${slug}`,
        },
        headline: post.title,
        description: post.excerpt,
        image: [ogImageUrl],
        inLanguage: 'en-US',
        keywords: post.tags?.join(', '),
        wordCount: post.content ? post.content.split(/\s+/).length : undefined,
        datePublished: new Date(post.createdAt).toISOString(),
        dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
        author: {
          '@type': 'Person',
          name: post.isGuest ? (post.authorName || 'Guest Author') : 'George Ongoro',
          url: post.isGuest && post.authorBio ? (post.authorBio.startsWith('http') ? post.authorBio : `https://${post.authorBio}`) : `${baseUrl}/about`,
          sameAs: post.isGuest ? undefined : [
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
    <div className="min-h-screen flex flex-col text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header />

      <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-12 pb-20 w-full">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-12 items-start justify-between relative">
          {/* Main Reading Column */}
          <main className="flex-1 max-w-3xl w-full mx-auto lg:mx-0 min-w-0">
            {/* Top Navigation & Context Bar */}
            <nav aria-label="Breadcrumbs" className="flex items-center justify-between gap-4 mb-6 pb-4 border-b-[1.5px] border-dashed border-soft text-xs font-mono">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-[1.5px] border-border bg-card text-foreground font-bold hover:bg-lime hover:text-[#16161A] shadow-[2px_2px_0_var(--shadow-color)] transition-all"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>All posts</span>
              </Link>

              <div className="flex items-center gap-2.5">
                {post.series && (
                  <Link
                    href={`/series/${encodeURIComponent(post.series)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-[1.5px] border-border bg-cobalt-soft text-foreground font-bold text-[11px] hover:bg-cobalt hover:text-white transition-colors"
                  >
                    <BookOpen size={12} />
                    <span>{post.series}</span>
                  </Link>
                )}
                <SocialShare title={post.title} slug={slug} />
              </div>
            </nav>

            {/* Framed Paper Article Card */}
            <div className="rounded-[24px] border-[1.5px] border-border bg-card shadow-tactile-md p-5 sm:p-8 md:p-10">
              {/* Article Header */}
              <header className="mb-8">
                <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-[1.08] mb-4 text-balance">
                  {post.title}
                </h1>

                {post.excerpt && (
                  <p className="text-base md:text-lg text-muted-foreground font-normal leading-relaxed mb-6">
                    {post.excerpt}
                  </p>
                )}

                {/* Author & Publication Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y-[1.5px] border-dashed border-soft text-xs font-mono">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-tangerine text-[#16161A] flex items-center justify-center font-display font-extrabold text-sm border-[1.5px] border-border shadow-[2px_2px_0_var(--shadow-color)] shrink-0">
                      {post.isGuest ? (post.authorName ? post.authorName.charAt(0).toUpperCase() : 'G') : 'g.'}
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-display font-bold text-foreground text-sm leading-tight">
                        {post.isGuest ? (
                          post.authorBio ? (
                            <a
                              href={post.authorBio.startsWith('http') ? post.authorBio : `https://${post.authorBio}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cobalt hover:underline"
                            >
                              {post.authorName || 'Guest Author'}
                            </a>
                          ) : (
                            post.authorName || 'Guest Author'
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <Link href="/about" className="hover:text-cobalt transition-colors">
                              George Ongoro
                            </Link>
                            <VerifiedBadge size="md" tooltipSide="top" />
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {post.isGuest ? 'Guest writer' : 'Full-stack developer'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={13} className="text-tangerine" />
                      <FormattedDate date={post.createdAt} />
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} className="text-cobalt" />
                      {post.readTime} min read
                    </span>
                    {isUpdated && (
                      <span className="hidden sm:inline-flex text-[11px] px-2.5 py-0.5 rounded-full border border-soft bg-secondary text-foreground font-medium">
                        Updated <FormattedDate date={post.updatedAt} />
                      </span>
                    )}
                  </div>
                </div>

                {/* Mobile Table of Contents */}
                <div className="lg:hidden">
                  <TableOfContents content={post.content} />
                </div>
              </header>

              {/* Markdown Body */}
              <article className="prose-brutal max-w-none">
                <MarkdownContent content={post.content} />
              </article>

              {/* Tags inside card footer */}
              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-10 pt-6 border-t-[1.5px] border-dashed border-soft">
                  <span className="text-[11px] font-mono uppercase font-bold text-muted-foreground mr-1">Tags:</span>
                  {post.tags.map((tag: string) => (
                    <Link
                      key={tag}
                      href={`/tags?tag=${encodeURIComponent(tag)}`}
                      className="text-xs font-mono font-medium px-2.5 py-1 rounded-md bg-secondary text-muted-foreground border border-soft hover:bg-lime hover:text-[#16161A] hover:border-border transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Post-Article Engagement Section */}
            <div className="mt-10 space-y-10">
              <PostReactions
                slug={slug}
                initialReactions={post.reactions ? JSON.parse(JSON.stringify(post.reactions)) : {}}
              />

              {/* Previous / Next Article Navigation Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {nav.prev ? (
                  <Link
                    href={`/post/${nav.prev}`}
                    className="group p-5 rounded-[20px] border-[1.5px] border-border bg-card shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md hover:bg-marigold-soft transition-all flex flex-col justify-between"
                  >
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 group-hover:text-foreground">
                      <ChevronLeft size={13} />
                      Previous
                    </span>
                    <p className="font-display font-bold text-foreground text-base line-clamp-2 leading-snug mt-2">
                      {nav.prev.replace(/-/g, ' ')}
                    </p>
                  </Link>
                ) : (
                  <div />
                )}

                {nav.next ? (
                  <Link
                    href={`/post/${nav.next}`}
                    className="group p-5 rounded-[20px] border-[1.5px] border-border bg-card shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md hover:bg-marigold-soft transition-all flex flex-col justify-between sm:text-right"
                  >
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center sm:justify-end gap-1.5 group-hover:text-foreground">
                      Next
                      <ChevronRight size={13} />
                    </span>
                    <p className="font-display font-bold text-foreground text-base line-clamp-2 leading-snug mt-2">
                      {nav.next.replace(/-/g, ' ')}
                    </p>
                  </Link>
                ) : (
                  <div />
                )}
              </div>

              {/* More Readings Grid */}
              {relatedPosts && relatedPosts.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                      <Sparkles size={14} className="text-tangerine" />
                      More to read
                    </h2>
                    <Link href="/" className="text-xs font-mono font-bold text-cobalt hover:underline">
                      View all →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {relatedPosts.map((rPost: any) => (
                      <Link
                        key={rPost.slug}
                        href={`/post/${rPost.slug}`}
                        className="group p-4 rounded-[18px] border-[1.5px] border-border bg-card shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md hover:bg-lime-soft transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono text-tangerine font-bold uppercase tracking-wider block">
                            {rPost.readTime ? `${rPost.readTime} min read` : 'Article'}
                          </span>
                          <h3 className="font-display text-sm font-bold text-foreground line-clamp-2 leading-snug">
                            {rPost.title}
                          </h3>
                        </div>
                        {rPost.excerpt && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-2 leading-relaxed">
                            {rPost.excerpt}
                          </p>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <Newsletter />
              <CommunityCallout />
              <div className="pt-2">
                <GiscusComments />
              </div>
            </div>
          </main>

          {/* Sticky Right Sidebar (Desktop) */}
          <aside className="hidden lg:block w-72 shrink-0 sticky top-24 self-start space-y-6">
            <div className="p-5 rounded-[20px] border-[1.5px] border-border bg-card shadow-tactile-sm space-y-3">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Layers size={13} className="text-tangerine" />
                On this page
              </h3>
              <TableOfContents content={post.content} isSidebar />
            </div>

            {seriesArticles.length > 1 && (
              <div className="p-5 rounded-[20px] border-[1.5px] border-border bg-card shadow-tactile-sm space-y-3">
                <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <BookOpen size={13} className="text-cobalt" />
                  Series: {post.series}
                </h3>
                <ol className="space-y-1.5 font-mono">
                  {seriesArticles.map((sPost: any, index: number) => {
                    const isCurrent = sPost.slug === slug
                    return (
                      <li key={sPost.slug}>
                        <Link
                          href={`/post/${sPost.slug}`}
                          className={cn(
                            'flex items-start gap-2 p-2 rounded-xl border-[1.5px] transition-colors leading-tight',
                            isCurrent
                              ? 'bg-cobalt-soft border-border text-foreground font-bold'
                              : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary'
                          )}
                        >
                          <span className="shrink-0 text-[10px] opacity-70">{index + 1}.</span>
                          <span className="line-clamp-2 font-sans font-semibold text-xs">{sPost.title}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}

            <div className="p-5 rounded-[20px] border-[1.5px] border-border bg-card shadow-tactile-sm space-y-3">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground block">
                Share this post
              </span>
              <SocialShare title={post.title} slug={slug} />
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  )
}
