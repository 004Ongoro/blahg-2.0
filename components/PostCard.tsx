'use client'

import Link from 'next/link'
import { FormattedDate } from './FormattedDate'
import { ArrowUpRight, BookOpen, Clock, Tag, User, Zap } from 'lucide-react'
import { VerifiedAuthorPill } from './VerifiedBadge'

const ACCENTS = ['#FF5D2A', '#2B5BFF', '#C7F266', '#FFB800']

interface PostCardProps {
  title: string
  slug: string
  excerpt: string
  createdAt: Date
  readTime: number
  tags: string[]
  type?: 'post' | 'note'
  series?: string
  authorName?: string
  isGuest?: boolean
  coverImage?: string
  index?: number
}

export function PostCard({
  title,
  slug,
  excerpt,
  createdAt,
  readTime,
  tags,
  type = 'post',
  series,
  authorName,
  isGuest,
  coverImage,
  index = 0,
}: PostCardProps) {
  const isNote = type === 'note'
  const itemUrl = isNote ? `/note/${slug}` : `/post/${slug}`
  const accent = isNote ? '#FFB800' : ACCENTS[index % ACCENTS.length]

  return (
    <article
      style={{ '--post-accent': accent } as React.CSSProperties}
      className="group relative overflow-hidden border-[1.5px] border-border bg-card rounded-[20px] shadow-tactile-sm hover:shadow-tactile-lg hover:-translate-x-0.5 hover:-translate-y-1 transition-all duration-200 mb-5"
    >
      {/* Top playful color stripe */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full border-b-[1.5px] border-border"
        style={{ backgroundColor: accent }}
      />

      <div className="p-5 sm:p-6 md:p-7 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
        {/* Optional Cover Image */}
        {coverImage && (
          <Link
            href={itemUrl}
            className="shrink-0 w-full md:w-44 aspect-video md:aspect-[4/3] rounded-2xl overflow-hidden border-[1.5px] border-border bg-secondary group/img"
          >
            <img
              src={coverImage}
              alt={title}
              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </Link>
        )}

        <div className="flex-1 space-y-3 min-w-0">
          {/* Meta Pills */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-semibold text-muted-foreground">
            {isNote && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-[1.5px] border-border bg-marigold text-[#16161A] font-bold">
                <Zap size={11} />
                <span>Note</span>
              </span>
            )}

            {series && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-[1.5px] border-border bg-cobalt-soft text-foreground font-bold">
                <BookOpen size={11} />
                <span>{series}</span>
              </span>
            )}

            {isGuest ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-[1.5px] border-border bg-secondary text-foreground">
                <User size={11} />
                <span>{authorName || 'Guest'}</span>
              </span>
            ) : (
              <VerifiedAuthorPill tooltipSide="bottom" tooltipAlign="start" />
            )}

            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <FormattedDate date={createdAt} />
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={11} />
                <span>{isNote ? '< 30s' : `${readTime} min`}</span>
              </span>
            </span>
          </div>

          {/* Title */}
          <Link
            href={itemUrl}
            className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h2 className="font-display text-xl md:text-2xl font-extrabold text-foreground tracking-tight leading-snug group-hover:text-cobalt transition-colors">
              {title}
            </h2>
          </Link>

          {/* Excerpt */}
          <p className="line-clamp-2 text-sm md:text-[15px] leading-relaxed text-muted-foreground font-sans">
            {excerpt}
          </p>

          {/* Tags */}
          {tags && tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.slice(0, 4).map((tag) => (
                <Link
                  key={tag}
                  href={`/tags?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-mono rounded-md bg-secondary text-muted-foreground border border-soft hover:bg-lime hover:text-[#16161A] hover:border-border transition-colors"
                >
                  <Tag size={10} />
                  <span>{tag}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Action Circle Button */}
        <Link
          href={itemUrl}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-border bg-card text-foreground shrink-0 md:mt-1 transition-all duration-200 shadow-[2px_2px_0_var(--shadow-color)] group-hover:rotate-45 group-hover:bg-[var(--post-accent)] group-hover:text-[#16161A]"
          aria-label={isNote ? `Read note: ${title}` : `Read article: ${title}`}
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  )
}
