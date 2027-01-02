'use client'

import Link from 'next/link'
import { MessageSquarePlus, PenTool, ArrowRight, ExternalLink } from 'lucide-react'

export function CommunityCallout() {
  return (
    <section className="my-10 p-6 md:p-7 rounded-[22px] border-[1.5px] border-border bg-card shadow-tactile-sm">
      <div className="mb-5">
        <span className="tactile-pill !bg-secondary !text-muted-foreground mb-2">Community</span>
        <p className="text-sm font-medium text-muted-foreground mt-1">
          Say hi in the guestbook or publish your own post.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col justify-between p-5 rounded-2xl border-[1.5px] border-border bg-lime-soft hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-sm transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="tactile-pill !bg-lime !text-[#16161A]">Logbook</span>
              <MessageSquarePlus className="w-4 h-4 text-foreground" />
            </div>
            <h4 className="font-display text-lg font-extrabold text-foreground mb-1">
              Sign the guestbook
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Drop your link, say hello, or leave a quick note for whoever visits next.
            </p>
          </div>

          <Link
            href="/guestbook"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border-[1.5px] border-border bg-primary text-primary-foreground font-display text-sm font-bold shadow-[2px_2px_0_var(--shadow-color)] hover:bg-tangerine hover:text-[#16161A] transition-colors"
          >
            <span>Open guestbook</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-col justify-between p-5 rounded-2xl border-[1.5px] border-border bg-cobalt-soft hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-tactile-sm transition-all group">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="tactile-pill !bg-card">Guest posts</span>
              <PenTool className="w-4 h-4 text-foreground" />
            </div>
            <h4 className="font-display text-lg font-extrabold text-foreground mb-1">
              Write a guest post
            </h4>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Have a guide, story, or breakdown to share? Publish it on the Guest Blog.
            </p>
          </div>

          <a
            href="https://guest-blog.geohack.top"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border-[1.5px] border-border bg-card text-foreground font-display text-sm font-bold shadow-[2px_2px_0_var(--shadow-color)] hover:bg-lime hover:text-[#16161A] transition-colors"
          >
            <span>Visit guest blog</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  )
}
