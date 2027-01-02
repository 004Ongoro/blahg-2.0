'use client'

import { PostCard } from '@/components/PostCard'

interface Post {
  _id: string
  title: string
  slug: string
  excerpt: string
  createdAt: string
  readTime: number
  tags: string[]
  type?: 'post' | 'note'
  series?: string
  authorName?: string
  isGuest?: boolean
  coverImage?: string
}

interface PostListProps {
  posts: Post[]
}

export function PostList({ posts }: PostListProps) {
  if (posts.length === 0) {
    return (
      <div className="border-[1.5px] border-dashed border-border p-12 text-center rounded-[22px] bg-card shadow-tactile-sm">
        <p className="text-muted-foreground font-mono font-semibold text-sm">
          Nothing published here yet — check back soon.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      {posts.map((post, idx) => (
        <PostCard
          key={post._id}
          index={idx}
          title={post.title}
          slug={post.slug}
          excerpt={post.excerpt}
          createdAt={new Date(post.createdAt)}
          readTime={post.readTime}
          tags={post.tags}
          type={post.type}
          series={post.series}
          authorName={post.authorName}
          isGuest={post.isGuest}
          coverImage={post.coverImage}
        />
      ))}
    </div>
  )
}
