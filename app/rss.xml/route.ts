import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import { getBaseUrl } from '@/lib/utils'
import { watermarkHtmlImages } from '@/lib/watermark'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'

export const dynamic = 'force-static'
export const revalidate = 3600

export async function GET() {
  let posts: any[] = []
  const baseUrl = getBaseUrl()

  try {
    await dbConnect()
    posts = await Post.find({ published: true, isDraft: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()
  } catch (error) {
    console.error('Error fetching posts for RSS feed:', error)
  }

  const items = await Promise.all(
    posts.map(async (post: any) => {
      const itemUrl = post.type === 'note' ? `${baseUrl}/note/${post.slug}` : `${baseUrl}/post/${post.slug}`
      const htmlContent = await unified()
        .use(remarkParse)
        .use(remarkRehype)
        .use(rehypeStringify)
        .process(post.content)

      const watermarkedHtml = watermarkHtmlImages(String(htmlContent), { absolute: true })

      return `
        <item>
          <title><![CDATA[${post.title}]]></title>
          <link>${itemUrl}</link>
          <guid isPermaLink="true">${itemUrl}</guid>
          <pubDate>${new Date(post.createdAt).toUTCString()}</pubDate>
          <description><![CDATA[${post.excerpt}]]></description>
          <content:encoded><![CDATA[${watermarkedHtml}]]></content:encoded>
        </item>
      `
    })
  )

  const rssFeed = `<?xml version="1.0" encoding="UTF-8" ?>
<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>
<rss version="2.0" 
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom"
>
  <channel>
    <title>George Ongoro Blog</title>
    <link>${baseUrl}</link>
    <description>Tech insights and coding journey</description>
    <language>en-us</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${items.join('')}
  </channel>
</rss>`.trim()

  return new NextResponse(rssFeed, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate',
    },
  })
}