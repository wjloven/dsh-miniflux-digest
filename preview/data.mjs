/**
 * Preview data for the side-by-side UI work: a catalog shaped exactly like
 * `/rss-miniflux/api/bootstrap` plus entries and article bodies.
 */
import { sanitizeArticleHtml } from '../lib/html.js'

const C = { articles: 4, arts: 2, community: 5, video: 6 }

/**
 * Invented feeds. Names, ids and counts here are fictional so the public repo
 * does not publish anyone's subscription list; keep it that way when adding
 * samples.
 */
const feeds = [
  // Articles (8)
  { id: 1, title: 'Northshore Weekly', categoryId: C.articles, unread: 12 },
  { id: 2, title: 'Orbit Review', categoryId: C.articles, unread: 3 },
  { id: 3, title: 'Slow Web Journal', categoryId: C.articles, unread: 4 },
  { id: 4, title: 'Kernel Notes', categoryId: C.articles, unread: 2 },
  { id: 5, title: 'Aperture Weekly', categoryId: C.articles, unread: 1 },
  { id: 6, title: 'The Long Read', categoryId: C.articles, unread: 19 },
  { id: 7, title: 'Between the Lines', categoryId: C.articles, unread: 7 },
  { id: 8, title: 'Paper & Pixel', categoryId: C.articles, unread: 0 },
  // Arts (4)
  { id: 9, title: 'Studio Field', categoryId: C.arts, unread: 9 },
  { id: 10, title: 'Lead & Ink', categoryId: C.arts, unread: 3 },
  { id: 11, title: 'Frame Studio', categoryId: C.arts, unread: 1 },
  { id: 12, title: 'Colophon', categoryId: C.arts, unread: 5 },
  // Community (4)
  { id: 13, title: 'Corner Dispatch', categoryId: C.community, unread: 4 },
  { id: 14, title: 'Signal Chain', categoryId: C.community, unread: 2 },
  { id: 15, title: 'Courtyard Radio', categoryId: C.community, unread: 1 },
  { id: 16, title: 'The Commons', categoryId: C.community, unread: 24 },
  // Video (4)
  { id: 17, title: 'Buffer Notes', categoryId: C.video, unread: 4 },
  { id: 18, title: 'Weekly Reel', categoryId: C.video, unread: 2 },
  { id: 19, title: 'Night Shift', categoryId: C.video, unread: 22 },
  { id: 20, title: 'Elsewhere Daily', categoryId: C.video, unread: 6 },
]

const categoryMeta = [
  { id: C.articles, title: 'Articles' },
  { id: C.arts, title: 'Arts' },
  { id: C.community, title: 'Community' },
  { id: C.video, title: 'Video' },
]

export const categories = categoryMeta.map((category) => {
  const own = feeds.filter((feed) => feed.categoryId === category.id)
  return {
    id: category.id,
    title: category.title,
    totalUnread: own.reduce((sum, feed) => sum + feed.unread, 0),
    feedCount: own.length,
  }
})

/** A few sources whose last crawl failed, so the warning flag is visible. */
const FEED_ERRORS = {
  2: 'The requested resource is not found. Please, verify the URL.',
  10: 'The website is not available at the moment due to a server error.',
  16: 'The feed returned a 404. Please, verify the URL.',
  19: 'This feed is empty or does not contain any item.',
}

export const catalog = feeds.map((feed) => ({
  ...feed,
  categoryTitle: categoryMeta.find((category) => category.id === feed.categoryId)?.title || '',
  feedUrl: `https://example.com/feeds/${feed.id}.xml`,
  disabled: false,
  lastError: FEED_ERRORS[feed.id] || '',
}))

const MINUTE = 60_000

const TITLES = [
  'Slow Reading: Turning Unread Feeds into Three Clear Entry Points',
  'Silicon Benchmarks vs. Real-World Battery Life in Modern Laptops',
  'The iPad Pro Is a Computer, Just Not the One You Want',
  'Dispatch 330: Keeping Complexity Out of Sight',
  'Aggregation Theory in the Age of Agents',
  'Who Is Actually Buying the AI Application Layer',
  'Thirty Days Pair-Programming with Agents: What Changed',
  'The quiet joy of a well-made list',
  'Independent Type Designers Putting Variable Fonts Front and Center',
  'Breathing Room: Line Height and Optical Rhythm in Longform Web Text',
  'Hand-Painted Street Signs and the Typography of Everyday Cities',
  'Forty Years at the Kiln: Shaping Clay Without Hurry',
  'What Remains Worth Writing When Summaries Are Free',
  'Less Overload: Fewer Feeds, Slower Reading',
  'Why I Stopped Chasing Every Daily Trend',
  'Fact-Check: Three Charts Read Backwards',
  'What I learned shipping an AI product to 10k users',
  'A New Round of Competition in Browser-Based Design Tools',
  'The Case Against Optimization',
  'Why Creators Across Southeast Asia Are Moving Beyond YouTube',
  'A small town newspaper went digital and survived',
  'Seven Common Myths About Sleep Architecture',
  'Moving a Decade-Old Blog from WordPress to Astro',
  'The messy middle of building a design system',
  'How a Book Cover Actually Gets Made',
  'Why We Overestimate the Short Term and Underestimate the Long',
  'Notes on writing every day for a year',
  'Does Pour-Over Water Temperature Really Matter That Much?',
  'A field guide to slow software',
  'I Turned Off Twelve Notification Channels This Week',
  'Why Third Places Are Quietly Disappearing from Cities',
  'How to read a chart that disagrees with you',
  'Ten Years of Publishing from Print to Newsletter',
  'The economics of a one-person newsletter',
  'Why Careful Typography Makes People Finish Reading',
  'What Happened After I Cut 400 Feeds Down to 40',
  'A visit to the last type foundry in town',
  '200 Episodes: Lessons from Running a Small Podcast',
  'Turning a Feed Reader into a Quiet Workbench',
  'The art of leaving things out',
]

const EXCERPTS = [
  'The hard part is never pulling RSS feeds down; it is turning unread items into an actionable list without interrupting the reader.',
  'Newer chips put most of their gains into neural accelerators, yet everyday battery endurance barely moved.',
  'Apple keeps insisting the iPad is a computer. The hardware agrees; the software still disagrees.',
  'This issue covers podcasts, desktop typography, and why I came back to a dedicated RSS reader.',
  'The internet is being reorganized around agents, and the companies that own the demand will own the supply.',
  'A closer look at recent acquisitions across the AI application layer, along with the valuation multiples people are actually paying.',
  'Coding models increasingly work like sharp interns: fast to get something running, still needing review on edge cases.',
  'A list is a form of care: it tells the reader what you decided to leave out.',
  'A handful of small studios are treating variable fonts as living book covers rather than static labels.',
  'Good editorial typography comes down to restraint: clean margins, steady rhythm, and zero visual noise.',
  'Shopfront signage is the most direct typographic archive a city has—and the first thing erased by standardization.',
  'In a quiet courtyard studio, he spent forty years refining the exact same ceramic silhouette.',
  'The barrier to writing has never been the editor; it is having something concrete worth saying.',
  'After trimming 400 subscriptions down to 40, my actual reading time went up.',
  'Trending topics move on someone else’s clock; slowing down is how you form your own judgment.',
  'The same dataset produced three opposing headlines across three platforms. Here is what the raw table shows.',
  'A year of building in public, with the numbers we usually hide.',
  'Nine thoughtful updates in independent design tools worth trying this week.',
  'Why doing less, deliberately, is the only sustainable advantage left.',
  'Creator economies outside the US are growing faster than the platforms are ready for.',
]

export const entries = []
let nextId = 9000
for (const feed of catalog) {
  const total = Math.max(feed.unread, 1)
  for (let index = 0; index < total; index += 1) {
    const seed = nextId
    const unread = index < feed.unread
    entries.push({
      id: seed,
      title: TITLES[(seed + index) % TITLES.length],
      url: `https://example.com/${seed}`,
      author: index % 5 === 0 ? 'Editorial Desk' : '',
      publishedAt: new Date(Date.now() - (12 + index * 37 + (seed % 11) * 13) * MINUTE).toISOString(),
      readingMinutes: 2 + ((seed + index) % 9),
      starred: index % 6 === 2,
      status: unread ? 'unread' : 'read',
      cover: index % 3 === 0 ? `/mock-cover.svg?i=${seed % 12}` : '',
      feedId: feed.id,
      feedTitle: feed.title,
      categoryId: feed.categoryId,
      categoryTitle: feed.categoryTitle,
      excerpt: EXCERPTS[(seed + index) % EXCERPTS.length],
      textLength: 2400 + index * 120,
    })
    nextId += 1
  }
}

// Provider video samples: the reader reframes these from the entry URL alone,
// so the preview exercises YouTube / Bilibili / X without a Host payload.
const X_VIDEO = 'https://x.com/example/status/1234567890123456789'
const EMBED_SAMPLES = [
  ['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'Big Buck Bunny · Blender (YouTube)'],
  ['https://www.bilibili.com/video/BV1GJ411x7h7', 'Bilibili Sample Video'],
  ['https://x.com/jack/status/20', 'jack on X (Text Post)'],
  [X_VIDEO, 'X Video Sample'],
]
entries
  .filter((entry) => entry.feedId === 17)
  .slice(0, EMBED_SAMPLES.length)
  .forEach((entry, index) => {
    entry.url = EMBED_SAMPLES[index][0]
    entry.title = EMBED_SAMPLES[index][1]
  })

export function article(id, origin = '') {
  const item = entries.find((entry) => entry.id === Number(id))
  if (!item) return null
  const base = String(origin || 'http://127.0.0.1:5577').replace(/\/+$/, '')
  // Written in feed shape on purpose: relative image, language class on the
  // code, footnote markers + notes with ids. The real sanitizer runs over it, so
  // the preview exercises the Host pipeline rather than a hand-made payload.
  const body = `
    <p>${item.excerpt}</p>
    <p>This paragraph includes an <a href="https://example.com/notes">external reference</a> and an internal jump down to <a href="#h2">Section Two</a>.</p>
    <figure>
      <img src="${base}/mock-photo.svg" alt="Mountain mist at dawn" width="1440" height="900">
      <figcaption>Morning mist over the ridge — sample illustration generated locally.</figcaption>
    </figure>
    <p><img src="${base}/mock-photo.svg" alt="Ridge line in fog" width="1200" height="675"></p>
    <h2 id="h1">1. Where the problem starts</h2>
    <p>Broken down honestly, there are only three steps: admit information is overloaded, accept you cannot read everything<sup id="fnref1"><a href="#fn1">1</a></sup>, and design a reading path you can finish in ten minutes.</p>
    <p>Each step sounds simple until you try it. For step two—accepting you will skip things—most people hide behind “Read Later,” which quietly turns into “Never Read.”</p>
    <p>What actually works is not another tool, but a clear filter before you click<sup><a href="#fn2">2</a></sup>.</p>
    <pre class="language-js"><code>const feeds = await miniflux.feeds()
const unread = feeds.reduce((sum, feed) =&gt; sum + feed.unread, 0)
console.log(unread)</code></pre>
    <h2 id="h2">2. Three entry points for unread feeds</h2>
    <p>Instead of one endless river, split the inbox into three calm views: a category digest, a focused unread list, and an expandable feed tree.</p>
    <ul><li>The digest answers “What happened across these sources?”</li><li>The list answers “Which piece deserves ten minutes right now?”</li><li>The feed tree answers “Which publications live in this topic?”</li></ul>
    <h3>Keeping categories lean</h3>
    <p>Four to six categories is usually the sweet spot. Anything deeper turns the sidebar into a tree that needs maintenance.</p>
    <h2 id="h3">3. The result</h2>
    <p>After a week, daily time spent inside the reader dropped from 40 minutes to 15, while retention went up—mostly because every click started with intent.</p>
    <blockquote>A reader’s value is not how much it can store, but how gracefully it lets you leave things unread.</blockquote>
    <hr>
    <ol>
      <li id="fn1">First footnote: overload metrics are taken from the author’s annual reading review.<a href="#fnref1">↩</a></li>
      <li id="fn2">Second footnote: “clear filter” means knowing why you are opening an article before reading it.<a href="#fn1">↩</a></li>
    </ol>
  `
  const baseUrl = item.url || `${base}/`
  const { html, toc, notes } = sanitizeArticleHtml(body, baseUrl, { title: item.title })
  // The Host enriches X entries with tweet media; the preview mocks the video
  // case so the media block can be checked without calling X.
  const embeds = item.url === X_VIDEO
    ? [{
      provider: 'x',
      id: '1234567890123456789',
      tweet: {
        text: '',
        name: 'Example User',
        screenName: 'example',
        createdAt: '',
        images: [],
        videos: [{ src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', poster: '' }],
      },
    }]
    : []
  return {
    embeds,
    item: {
      id: item.id,
      title: item.title,
      url: item.url,
      author: item.author,
      publishedAt: item.publishedAt,
      readingMinutes: item.readingMinutes,
      starred: item.starred,
      status: item.status,
      feedId: item.feedId,
      feedTitle: item.feedTitle,
      categoryTitle: item.categoryTitle,
    },
    html,
    toc,
    notes,
    markdown: `# ${item.title}\n\n${item.excerpt}`,
    textLength: item.textLength,
    excerpt: item.excerpt,
  }
}

export const models = {
  models: [
    { id: 'deepseek::flash', provider: 'deepseek', model: 'flash', label: 'DeepSeek-V4.1-Flash', providerLabel: 'DeepSeek' },
    { id: 'deepseek::pro', provider: 'deepseek', model: 'pro', label: 'DeepSeek-V4.1-Pro', providerLabel: 'DeepSeek' },
  ],
  defaultId: 'deepseek::flash',
  error: '',
}

export const efforts = {
  efforts: [
    { id: 'off', name: 'Off', description: 'Fastest' },
    { id: 'low', name: 'Low', description: '' },
    { id: 'high', name: 'High', description: '' },
    { id: 'max', name: 'Max', description: '' },
  ],
  defaultId: 'high',
}
