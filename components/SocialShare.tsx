'use client'

import { useState } from 'react'
import { Share2, Twitter, Facebook, Linkedin, Link2, Send, MessageSquare } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

const DailyDevIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 256 256" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="256" height="256" rx="60" fill="#5222D0" />
    <path d="M174.5 140.5V83C174.5 73.0589 166.441 65 156.5 65H134.5V140.5C134.5 150.441 142.559 158.5 152.5 158.5H156.5C166.441 158.5 174.5 150.441 174.5 140.5Z" fill="white" />
    <path d="M81.5 140.5V118C81.5 108.059 89.5589 100 99.5 100H121.5V175.5C121.5 185.441 113.441 193.5 103.5 193.5H99.5C89.5589 193.5 81.5 185.441 81.5 175.5V140.5Z" fill="white" />
  </svg>
)

interface SocialShareProps {
  title: string
  slug: string
}

export function SocialShare({ title, slug }: SocialShareProps) {
  const [isOpen, setIsOpen] = useState(false)
  const path = slug.startsWith('note/') ? `/${slug}` : `/post/${slug}`
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}${path}`

  const shareLinks = [
    {
      name: 'X (Twitter)',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    },
    {
      name: 'Bluesky',
      icon: MessageSquare,
      href: `https://bsky.app/intent/compose?text=${encodeURIComponent(title + ' ' + url)}`,
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      name: 'daily.dev',
      icon: DailyDevIcon,
      href: `https://app.daily.dev/posts/new?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`,
    },
    {
      name: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      name: 'Mastodon',
      icon: Send,
      href: `https://mastodonshare.com/?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    },
  ]

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url)
    toast.success('Link copied!')
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Share2 className="w-3.5 h-3.5" />
          <span>Share</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48 p-1.5 rounded-2xl border-[1.5px] border-border bg-card shadow-tactile-md font-display font-bold"
      >
        {shareLinks.map((link) => (
          <DropdownMenuItem
            key={link.name}
            asChild
            className="cursor-pointer rounded-xl focus:bg-lime focus:text-[#16161A] py-2 px-3 text-xs font-bold"
          >
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 w-full">
              <link.icon className="w-3.5 h-3.5" />
              <span>{link.name}</span>
            </a>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem
          onClick={copyToClipboard}
          className="cursor-pointer rounded-xl focus:bg-lime focus:text-[#16161A] border-t border-soft mt-1 pt-2 px-3 text-xs font-bold"
        >
          <div className="flex items-center gap-2.5">
            <Link2 className="w-3.5 h-3.5" />
            <span>Copy link</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
