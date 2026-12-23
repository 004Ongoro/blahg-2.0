import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import rehypeHighlight from 'rehype-highlight'
import rehypeSlug from 'rehype-slug'
import { LinkTracker } from './LinkTracker'
import { ImageGalleryModal } from './ImageGalleryModal'
import { LinkPreview } from './LinkPreview'
import { splitContentWithPolls, ParsedPoll } from '@/lib/polls'
import { PollWidget } from './PollWidget'
import dbConnect from '@/lib/mongodb'
import Poll from '@/models/Poll'
import { getWatermarkedImageUrl, shouldWatermarkUrl } from '@/lib/watermark'

interface MarkdownContentProps {
  content: string
}

// Extract YouTube video ID from various URL formats
function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s?]+)/,
    /youtube\.com\/v\/([^&\s?]+)/,
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

// Process YouTube embeds in markdown into clean, minimal facade video cards
function processYouTubeEmbeds(content: string): string {
  const youtubeRegex = /(?:^|\n)(?:\[.*?\]\()?(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)[\w-]+)(?:\))?(?:\n|$)/g
  
  return content.replace(youtubeRegex, (match, url) => {
    const videoId = extractYouTubeId(url)
    if (!videoId) return match
    
    return `\n<div class="custom-youtube-card group my-8" onclick="this.outerHTML='<div class=\\'youtube-embed aspect-video my-8 rounded-2xl overflow-hidden shadow-xl border border-foreground/15\\'><iframe src=\\'https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0\\' frameborder=\\'0\\' allow=\\'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share\\' allowfullscreen class=\\'w-full h-full rounded-2xl\\'></iframe></div>';">
  <div class="relative w-full aspect-video rounded-2xl overflow-hidden border border-foreground/15 dark:border-white/15 bg-black shadow-xl cursor-pointer flex items-center justify-center">
    <img 
      data-no-watermark="true"
      src="https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg" 
      onError="this.onerror=null;this.src='https://i.ytimg.com/vi/${videoId}/mqdefault.jpg';"
      alt="Video Thumbnail"
      class="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 ease-out"
      loading="lazy"
    />
    <div class="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center">
      <div class="w-16 h-16 md:w-20 md:h-20 rounded-full bg-accent text-accent-foreground flex items-center justify-center shadow-2xl group-hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-accent/30">
        <svg class="w-7 h-7 md:w-8 md:h-8 fill-current ml-1" viewBox="0 0 24 24"><polygon points="6 3 20 12 6 21 6 3"/></svg>
      </div>
    </div>
  </div>
</div>\n`
  })
}

// Add title bars to code blocks
function processCodeBlocks(html: string): string {
  // Even more robust regex to capture language even if other classes are present
  return html.replace(
    /<pre><code\s+class="([^"]*?language-(\w+)[^"]*?)">/g,
    (match, fullClass, lang) => {
      const displayLang = lang.charAt(0).toUpperCase() + lang.slice(1)
      
      return `<div class="code-block-wrapper"><div class="code-title-bar"><span class="code-lang font-black uppercase text-xs">${displayLang}</span><button class="copy-btn ml-auto font-black uppercase text-[10px] hover:text-accent transition-colors" onclick="navigator.clipboard.writeText(this.closest('.code-block-wrapper').querySelector('code').textContent).then(() => { window.dispatchEvent(new CustomEvent('toast', { detail: { message: 'Code copied!', type: 'success' } })); })">Copy</button></div><pre><code class="${fullClass}">`
    }
  ).replace(
    /<\/code><\/pre>/g,
    '</code></pre></div>'
  )
}

// Inject paperclip icons for section links
function processHeadings(html: string): string {
  // More robust regex to match headings with an id attribute, potentially among other attributes
  return html.replace(
    /<(h[1-6])([^>]*?\s+id="([^"]+)"[^>]*?)>(.*?)<\/\1>/gi,
    (match, tag, attributes, id, content) => {
      // Remove the id from attributes if it exists to avoid duplication when we manually add it back
      const cleanAttributes = attributes.replace(/\s+id="[^"]+"/, '').trim();
      const extraClasses = cleanAttributes.match(/class="([^"]+)"/);
      const otherAttrs = cleanAttributes.replace(/class="[^"]+"/, '').trim();
      
      const baseClass = "group flex items-center gap-2";
      const finalClass = extraClasses ? `${baseClass} ${extraClasses[1]}` : baseClass;

      return `<${tag} id="${id}" class="${finalClass}" ${otherAttrs}>
        <span>${content}</span>
        <button 
          onclick="const url = window.location.origin + window.location.pathname + '#' + '${id}'; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { window.dispatchEvent(new CustomEvent('toast', { detail: { message: 'Section link copied!', type: 'success' } })); }).catch(() => { const el = document.createElement('textarea'); el.value = url; document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el); window.dispatchEvent(new CustomEvent('toast', { detail: { message: 'Section link copied!', type: 'success' } })); });"
          class="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded text-muted-foreground inline-flex items-center justify-center cursor-pointer"
          title="Copy link to section"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.51a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
        </button>
      </${tag}>`
    }
  )
}

// Ensure all links in the article open in a new tab and have tracking refs
function processLinks(html: string): string {
  const currentHostname = 'code.geohack.top'
  
  return html.replace(/<a\s+(?:[^>]*?\s+)?href="([^"]*)"/g, (match, href) => {
    if (href.startsWith('http')) {
      try {
        const url = new URL(href)
        if (url.hostname === currentHostname || url.hostname === 'localhost') {
          return `<a target="_blank" rel="noopener noreferrer" href="${href}"`
        }

        url.searchParams.set('utm_source', currentHostname)
        url.searchParams.set('utm_medium', 'blog')
        url.searchParams.set('utm_campaign', 'blog_reading')
        
        return `<a target="_blank" rel="noopener noreferrer" href="${url.toString()}"`
      } catch (e) {
        return `<a target="_blank" rel="noopener noreferrer" href="${href}"`
      }
    }
    return match
  })
}

// Wrap images in a designed frame with captions
function processImages(html: string): string {
  // Match images that are potentially wrapped in paragraphs (common in markdown)
  // Group 1: full tag inside P, Group 2: attributes inside P
  // Group 3: full standalone tag, Group 4: attributes standalone
  const imgRegex = /<p>(<img\s+([^>]*?)>)<\/p>|(<img\s+([^>]*?)>)/g;
  
  return html.replace(imgRegex, (match, wrappedImg, wrappedAttrs, standaloneImg, standaloneAttrs) => {
    const attrs = wrappedAttrs || standaloneAttrs;

    // Skip explicitly opted-out images (e.g. YouTube facade thumbnails)
    if (/data-no-watermark/i.test(attrs)) return match;
    
    const srcMatch = attrs.match(/src="([^"]*)"/);
    const altMatch = attrs.match(/alt="([^"]*)"/);
    const titleMatch = attrs.match(/title="([^"]*)"/);
    
    const rawSrc = srcMatch ? srcMatch[1] : '';
    const src = rawSrc.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const alt = altMatch ? altMatch[1] : '';
    const title = titleMatch ? titleMatch[1] : '';
    
    // If no src, something is wrong, return original
    if (!src) return match;
    
    const captionText = alt || title;
    const caption = captionText ? `<figcaption class="image-caption">${captionText}</figcaption>` : '';
    
    // Route eligible blog images through the server-side watermark endpoint so
    // both viewing (inline & gallery lightbox) and downloading include the watermark.
    let cleanAttrs = attrs;
    if (srcMatch && shouldWatermarkUrl(src)) {
      const watermarkedSrc = getWatermarkedImageUrl(src).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      cleanAttrs = cleanAttrs.replace(srcMatch[0], `src="${watermarkedSrc}"`);
    }

    // Add custom zoom class to let users know it's clickable
    if (cleanAttrs.match(/class="([^"]*)"/)) {
      cleanAttrs = cleanAttrs.replace(/class="([^"]*)"/, 'class="cursor-zoom-in hover:opacity-95 transition-opacity $1"');
    } else {
      cleanAttrs = `class="cursor-zoom-in hover:opacity-95 transition-opacity" ${cleanAttrs}`;
    }
    
    return `<figure class="image-figure">
      <div class="image-frame">
        <img ${cleanAttrs}>
        ${caption}
      </div>
    </figure>`;
  });
}

// Implement custom syntax for highlights
function processCustomSyntax(content: string): string {
  let processed = content.replace(/!!(.+?)!!/g, '<span class="definition-highlight">$1</span>')
  processed = processed.replace(/(^|\s)(\[(\d+)\]|\((\d+)\))/g, '$1<span class="reference-highlight">$2</span>')
  return processed
}

// Process side-notes/callouts by injecting markers
function injectSideNoteMarkers(content: string): string {
  const sideNoteRegex = /:::(note|warning|tip|info|sponsor)(?:\s+([^\n]*))?\n([\s\S]*?)\n:::/g
  
  return content.replace(sideNoteRegex, (match, type, title, body) => {
    // Use double newlines to ensure Remark treats these as separate paragraphs
    return `\n\n:::CALLOUT_OPEN:${type}:${title || ''}:::\n\n${body}\n\n:::CALLOUT_CLOSE:::\n\n`
  })
}

// Apply final HTML for side-notes
function applySideNotes(html: string): string {
  // Even more flexible regex to match callout markers anywhere
  const openRegex = /(?:<p>\s*)?:::CALLOUT_OPEN:(note|warning|tip|info|sponsor):(.*?)?:::(?:\s*<\/p>)?/g
  const closeRegex = /(?:<p>\s*)?:::CALLOUT_CLOSE:::(?:\s*<\/p>)?/g

  const defaultTitles = {
    note: 'Note',
    warning: 'Warning',
    tip: 'Pro-Tip',
    info: 'Information',
    sponsor: 'Sponsored'
  }

  const icons = {
    note: '📝',
    warning: '⚠️',
    tip: '💡',
    info: 'ℹ️',
    sponsor: '🤝'
  }

  let processed = html.replace(openRegex, (match, type, title) => {
    const displayTitle = (title || defaultTitles[type as keyof typeof defaultTitles]).trim()
    const icon = icons[type as keyof typeof icons]
    
    // We use a div here, so we must ensure we aren't leaving stray P tags if we didn't match them
    return `<div class="callout callout-${type}"><div class="callout-header"><span class="callout-icon">${icon}</span><span class="callout-title">${displayTitle}</span></div><div class="callout-content">`
  })

  return processed.replace(closeRegex, '</div></div>')
}

async function renderMarkdownToHtml(rawMarkdown: string): Promise<string> {
  if (!rawMarkdown || !rawMarkdown.trim()) return ''

  // Process custom syntax and YouTube embeds first
  const withCustomSyntax = processCustomSyntax(rawMarkdown)
  const withSideNotes = injectSideNoteMarkers(withCustomSyntax)
  const processedContent = processYouTubeEmbeds(withSideNotes)

  const result = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeHighlight, { detect: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(processedContent)

  // Post-process HTML
  let finalHtml = applySideNotes(String(result))
  finalHtml = processImages(finalHtml)
  finalHtml = processCodeBlocks(finalHtml)
  finalHtml = processHeadings(finalHtml)
  finalHtml = processLinks(finalHtml)

  return finalHtml
}

export async function MarkdownContent({ content }: MarkdownContentProps) {
  const segments = splitContentWithPolls(content)

  // Pre-load poll data from MongoDB if polls exist in this content
  const pollSegments = segments.filter(
    (s): s is { type: 'poll'; data: ParsedPoll } => s.type === 'poll'
  )
  const pollDataMap = new Map<
    string,
    {
      options: Array<{ id: string; text: string; votes: number }>
      totalVotes: number
      isClosed: boolean
    }
  >()

  if (pollSegments.length > 0) {
    try {
      await dbConnect()
      const slugs = pollSegments.map((s) => s.data.slug)
      const foundPolls = await Poll.find({ slug: { $in: slugs } }).lean()
      for (const p of foundPolls) {
        pollDataMap.set(p.slug, {
          options: p.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            votes: opt.votes || 0,
          })),
          totalVotes: p.totalVotes || 0,
          isClosed: Boolean(p.isClosed),
        })
      }
    } catch (err) {
      console.error('Failed to pre-fetch polls in MarkdownContent:', err)
    }
  }

  // Process all markdown segments concurrently
  const processedSegments = await Promise.all(
    segments.map(async (segment) => {
      if (segment.type === 'poll') {
        const dbData = pollDataMap.get(segment.data.slug)
        if (dbData) {
          const dbVotesMap = new Map(dbData.options.map((o) => [o.id, o.votes]))
          const mergedOptions = segment.data.options.map((opt) => ({
            id: opt.id,
            text: opt.text,
            votes: dbVotesMap.get(opt.id) || 0,
          }))
          return {
            type: 'poll' as const,
            data: {
              ...segment.data,
              options: mergedOptions,
            },
            totalVotes: dbData.totalVotes,
            isClosed: dbData.isClosed,
          }
        }
        return {
          type: 'poll' as const,
          data: {
            ...segment.data,
            options: segment.data.options.map((opt) => ({
              id: opt.id,
              text: opt.text,
              votes: 0,
            })),
          },
          totalVotes: 0,
          isClosed: false,
        }
      }
      const html = await renderMarkdownToHtml(segment.content)
      return { type: 'markdown' as const, html }
    })
  )

  return (
    <>
      <LinkTracker />
      {processedSegments.map((segment, idx) => {
        if (segment.type === 'poll') {
          return (
            <PollWidget
              key={`poll-${segment.data.slug}-${idx}`}
              slug={segment.data.slug}
              question={segment.data.question}
              options={segment.data.options}
              initialTotalVotes={segment.totalVotes}
              initialIsClosed={segment.isClosed}
            />
          )
        }
        if (!segment.html) return null
        return (
          <div
            key={`md-seg-${idx}`}
            className="prose-brutal"
            dangerouslySetInnerHTML={{ __html: segment.html }}
          />
        )
      })}
      <ImageGalleryModal />
      <LinkPreview />
    </>
  )
}

