import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Mascot } from '@/components/Mascot'
import { PostList } from '@/components/PostList'
import { Newsletter } from '@/components/Newsletter'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import { cn } from '@/lib/utils'
import { getWatermarkedImageUrl } from '@/lib/watermark'
import { BookOpen, Zap, Layers, Rss, ArrowUpRight } from 'lucide-react'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

type FilterType = 'all' | 'articles' | 'notes'

async function getPosts(page: number = 1, limit: number = 20, filter: FilterType = 'all') {
  try {
    await dbConnect()
    const skip = (page - 1) * limit

    let query: Record<string, any> = { published: true, isDraft: { $ne: true } }
    if (filter === 'articles') {
      query.type = { $ne: 'note' }
    } else if (filter === 'notes') {
      query.type = 'note'
    }

    const [posts, total, countArticles, countNotes] = await Promise.all([
      Post.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-content')
        .lean(),
      Post.countDocuments(query),
      Post.countDocuments({ published: true, isDraft: { $ne: true }, type: { $ne: 'note' } }),
      Post.countDocuments({ published: true, isDraft: { $ne: true }, type: 'note' }),
    ])

    const serialized = JSON.parse(JSON.stringify(posts)).map((post: any) =>
      post.coverImage ? { ...post, coverImage: getWatermarkedImageUrl(post.coverImage) } : post
    )

    return {
      posts: serialized,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      counts: {
        all: countArticles + countNotes,
        articles: countArticles,
        notes: countNotes,
      },
    }
  } catch (error) {
    console.error('Error fetching posts:', error)
    return { posts: [], totalPages: 0, currentPage: 1, counts: { all: 0, articles: 0, notes: 0 } }
  }
}

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams
  const page = typeof params.page === 'string' ? parseInt(params.page) : 1
  const rawFilter = typeof params.filter === 'string' ? params.filter.toLowerCase() : 'all'
  const filter: FilterType = rawFilter === 'articles' || rawFilter === 'notes' ? rawFilter : 'all'
  const limit = 20

  const { posts, totalPages, currentPage, counts } = await getPosts(page, limit, filter)

  const makePageUrl = (pageNum: number) => {
    const filterQuery = filter !== 'all' ? `filter=${filter}&` : ''
    return `/?${filterQuery}page=${pageNum}`
  }

  return (
    <div className="min-h-screen flex flex-col text-foreground">
      <Header />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 pt-10 md:pt-14 pb-12 w-full space-y-12">
        {/* Hero Section */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tactile-pill !bg-lime !text-[#16161A]">
              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>Writing from Nairobi</span>
            </span>
            <span className="tactile-pill !bg-secondary !text-muted-foreground">
              {counts.all} entries published
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.85fr] gap-8 lg:gap-10 items-center">
            <div className="space-y-5 min-w-0">
              <div className="flex items-center gap-4 sm:gap-5">
                <Mascot variant="hero" tooltip="hi!" priority />
                <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.03]">
                  {filter === 'notes' ? (
                    <>
                      Short <span className="hero-highlight">notes</span>
                    </>
                  ) : filter === 'articles' ? (
                    <>
                      Build <span className="hero-highlight">logs</span>
                    </>
                  ) : (
                    <>
                      Notes &amp; <span className="hero-highlight">field logs</span>
                    </>
                  )}
                </h1>
              </div>

              <p className="text-base md:text-lg font-sans text-muted-foreground leading-relaxed max-w-xl">
                {filter === 'notes'
                  ? 'Quick tips, terminal finds, and bite-sized thoughts you can read in under 30 seconds.'
                  : filter === 'articles'
                    ? 'Longer posts on software, Linux, open-source tools, and things I learned building stuff.'
                    : 'Practical notes on coding, Linux, open-source tools, and projects I break and fix along the way.'}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="/rss.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border-[1.5px] border-border bg-tangerine text-[#16161A] font-display text-sm font-bold shadow-tactile-sm hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md transition-all"
                >
                  <Rss className="h-4 w-4" />
                  <span>RSS Feed</span>
                </a>
                <Link
                  href="/tags"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border-[1.5px] border-border bg-card text-foreground font-display text-sm font-bold shadow-tactile-sm hover:bg-lime hover:text-[#16161A] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-md transition-all"
                >
                  <span>Browse tags</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Signature tilted quick-jump card */}
            <aside
              aria-label="Quick links"
              className="relative p-5 rounded-[22px] border-[1.5px] border-border bg-card shadow-tactile-lg rotate-[1deg] hover:rotate-0 transition-transform duration-200"
            >
              <span className="absolute -top-3.5 right-5 px-3 py-1 rounded-full border-[1.5px] border-border bg-marigold text-[#16161A] font-mono text-[11px] font-bold shadow-[2px_2px_0_var(--shadow-color)] rotate-[4deg]">
                QUICK MAP
              </span>
              <p className="font-mono text-[11px] text-muted-foreground mb-2">● code.geohack.top</p>
              <h2 className="font-display text-xl font-extrabold mb-3">Jump straight in</h2>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-soft">
                  <Link href="/series" className="font-semibold hover:text-cobalt transition-colors flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-border bg-tangerine" />
                    <span>Reading series</span>
                  </Link>
                  <span className="font-mono text-[11px] text-muted-foreground">→</span>
                </li>
                <li className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-soft">
                  <Link href="/bookmarks" className="font-semibold hover:text-cobalt transition-colors flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-border bg-cobalt" />
                    <span>Saved bookmarks</span>
                  </Link>
                  <span className="font-mono text-[11px] text-muted-foreground">→</span>
                </li>
                <li className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-soft">
                  <Link href="/guestbook" className="font-semibold hover:text-cobalt transition-colors flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-border bg-lime" />
                    <span>Sign the guestbook</span>
                  </Link>
                  <span className="font-mono text-[11px] text-muted-foreground">→</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <a
                    href="https://george.geohack.top"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold hover:text-cobalt transition-colors flex items-center gap-2"
                  >
                    <span className="h-2.5 w-2.5 rounded-[3px] border-[1.5px] border-border bg-marigold" />
                    <span>Hire me / Portfolio</span>
                  </a>
                  <span className="font-mono text-[11px] text-muted-foreground">↗</span>
                </li>
              </ul>
            </aside>
          </div>
        </section>

        {/* Feed Filter Bar */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-[1.5px] border-dashed border-soft pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-[1.5px] border-border font-display text-sm font-bold transition-all',
                filter === 'all'
                  ? 'bg-primary text-primary-foreground shadow-tactile-tangerine'
                  : 'bg-card text-foreground hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[2px_2px_0_var(--shadow-color)]'
              )}
            >
              <Layers size={14} />
              <span>All</span>
              <span className="font-mono text-[11px] opacity-75">{counts.all}</span>
            </Link>

            <Link
              href="/?filter=articles"
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-[1.5px] border-border font-display text-sm font-bold transition-all',
                filter === 'articles'
                  ? 'bg-primary text-primary-foreground shadow-tactile-tangerine'
                  : 'bg-card text-foreground hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[2px_2px_0_var(--shadow-color)]'
              )}
            >
              <BookOpen size={14} />
              <span>Articles</span>
              <span className="font-mono text-[11px] opacity-75">{counts.articles}</span>
            </Link>

            <Link
              href="/?filter=notes"
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-[1.5px] border-border font-display text-sm font-bold transition-all',
                filter === 'notes'
                  ? 'bg-tangerine text-[#16161A] shadow-tactile-sm'
                  : 'bg-card text-foreground hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[2px_2px_0_var(--shadow-color)]'
              )}
            >
              <Zap size={14} />
              <span>Notes</span>
              <span className="font-mono text-[11px] opacity-80">{counts.notes}</span>
            </Link>
          </div>

          <div className="font-mono text-xs text-muted-foreground hidden sm:block">
            showing {posts.length} {posts.length === 1 ? 'entry' : 'entries'}
          </div>
        </section>

        {/* Post Feed */}
        <section>
          <PostList posts={posts} />

          {totalPages > 1 && (
            <div className="mt-12 pt-8 border-t-[1.5px] border-dashed border-soft">
              <Pagination>
                <PaginationContent>
                  {currentPage > 1 && (
                    <PaginationItem>
                      <PaginationPrevious href={makePageUrl(currentPage - 1)} />
                    </PaginationItem>
                  )}

                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <PaginationItem key={pageNum}>
                          <PaginationLink href={makePageUrl(pageNum)} isActive={currentPage === pageNum}>
                            {pageNum}
                          </PaginationLink>
                        </PaginationItem>
                      )
                    } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                      return (
                        <PaginationItem key={pageNum}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )
                    }
                    return null
                  })}

                  {currentPage < totalPages && (
                    <PaginationItem>
                      <PaginationNext href={makePageUrl(currentPage + 1)} />
                    </PaginationItem>
                  )}
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </section>

        {/* Newsletter */}
        <Newsletter />
      </main>

      <Footer />
    </div>
  )
}
