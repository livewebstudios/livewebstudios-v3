/**
 * bandWork.ts: the Live Band portfolio, in one place (Jon 2026-12-30).
 *
 * Moved here unchanged from src/pages/live-band-web-studios/portfolio.astro so
 * the portfolio page, the work strip under the band hero and the Agencies page
 * all read the same cards. The portfolio renders all of them; the strips
 * render the four named in featuredBandWork.
 */

// Portfolio cards, ported (placeholder bios kept; em dashes converted).
export const work = [
  {
    cat: "TOURING / PRO",
    name: "THE BRITISH INVASION YEARS",
    genre: "British Invasion Tribute · Tri-State / National",
    desc: "A live '60s British Invasion concert show touring theaters coast to coast, tour dates, video, and booking for the band fronted by LWS's own Jon Wolf.",
    img: "images/portfolio/britishinvasionyears.jpg",
    w: 640,
    h: 320,
    href: "https://britishinvasionyears.com",
  },
  {
    cat: "TOURING / PRO",
    name: "WINSLOW EAGLES TRIBUTE",
    genre: "Eagles Tribute · Northeast / Regional",
    desc: "A professional Eagles tribute band featuring tour dates, performance info, and fan resources for one of the most sought-after tribute acts on the East Coast.",
    img: "images/portfolio/winslow.jpg",
    w: 709,
    h: 709,
    href: "https://winsloweaglestribute.com",
  },
  {
    cat: "PERSONAL SITE",
    name: "JON WOLF STUDIOS",
    genre: "Personal Musician Site · North Jersey",
    desc: "The personal site of LWS founder Jon Wolf, North Jersey keyboardist, guitarist, web developer, and AI workflow consultant, built on our follow-spot animation engine.",
    img: "images/portfolio/jonwolfstudios.jpg",
    w: 640,
    h: 320,
    href: "https://jonwolfstudios.com/",
  },
];

/* Demo builds (2026-12-04): four band sites built by Live Band Web Studios to
   show what a band site can do. They are not client sites: each card carries
   a DEMO BUILD tag, and The Day Job's "Three band sites" still counts only the
   real three. The sites themselves are static
   copies in public/demos/bands/<slug>/ (noindex, out of the sitemap), built
   from the band-demos repo at b947955. Card order is Jon's. */
export const demos = [
  {
    name: "CHANNEL 1981",
    genre: "'80s Tribute · Baltimore, MD",
    desc: "Late-night cable, turned into a band site. A neon grid rolls under the band in the hero, and as you scroll a channel readout in the corner flips with a burst of static every time a new section takes over. BOOK THE BAND rides along in the top bar the whole way down.",
    slug: "channel-1981",
    alt: "Channel 1981 home page: five players in '80s stage clothes, one holding a red keytar, in front of a neon grid and a giant outlined word LIVE.",
  },
  {
    name: "LOW TIDE KALEIDOSCOPE",
    genre: "Psychedelic Rock · San Diego, CA",
    desc: "Four in the afternoon in July. A liquid light show pours through the hero. Scroll, and the live photos break into kaleidoscopes while a sun sinks down the page and sets in the footer. The first button you see is BOOK AN AFTERNOON.",
    slug: "low-tide-kaleidoscope",
    alt: "Low Tide Kaleidoscope home page: a plum headline card over a swirling liquid light show in orange, teal and violet, with a yellow sun rising behind the floating cream nav.",
  },
  {
    name: "PEACH STATE REVIVAL",
    genre: "Southern Rock · Tampa, FL",
    desc: "A gig poster you can scroll. Two guitar lines, one peach and one bone, draw themselves down the page and cross at every heading, and the photos print in peach duotone before they warm up to full color. The EPK carries the stage plot and input list a buyer actually asks for.",
    slug: "peach-state-revival",
    alt: "Peach State Revival home page: six players printed in peach duotone on torn poster paper, with TWIN GUITARS. LONG JAMS. in black slab type and the menu stacked down the right side.",
  },
  {
    name: "CEDAR & PORCHLIGHT",
    genre: "Acoustic Americana · Tulsa, OK",
    desc: "Starts in daylight and ends at night. The page darkens as you scroll until the porch light in the header comes on, and from there a pool of warm light follows your cursor through the dark sections. They play only their own songs, so the booking button reads BRING US TO YOUR ROOM.",
    slug: "cedar-and-porchlight",
    alt: "Cedar & Porchlight home page: four players with fiddle, guitar and upright bass on a wooden porch at dusk under a lit porch lamp, beside the headline Songs that started on a porch in Tulsa.",
  },
];

export interface BandCard {
  cat: string;
  name: string;
  genre: string;
  desc: string;
  img: string;
  alt: string;
  w: number;
  h: number;
  href: string;
  rel: string;
}

/* One list: the three client sites first, then the four demo builds (Jon
   2026-12-04: no separate DEMO BUILDS section). Each demo keeps a DEMO BUILD
   tag on its thumbnail, so nothing passes a demo off as a client. Client
   links leave the site (noreferrer); demo links are internal (noopener only).
   `rel` is the calling page's relPrefix(), so every path stays relative. */
export const bandCards = (rel: string): BandCard[] => [
  ...work.map((w) => ({ ...w, img: `${rel}${w.img}`, alt: `${w.name} website`, rel: "noopener noreferrer" })),
  ...demos.map((d) => ({
    name: d.name,
    genre: d.genre,
    desc: d.desc,
    alt: d.alt,
    cat: "DEMO BUILD",
    href: `${rel}demos/bands/${d.slug}/index.html`,
    img: `${rel}images/portfolio/band-${d.slug}.jpg`,
    w: 1280,
    h: 720,
    rel: "noopener",
  })),
];

/* The four cards shown under the band hero and on the Agencies page.
   Jon 2026-12-30. Order is his to change. Winslow, then the first three demo
   builds in portfolio order. */
export const featuredBandWork = [
  "WINSLOW EAGLES TRIBUTE",
  ...demos.slice(0, 3).map((d) => d.name),
];

export const featuredCards = (rel: string): BandCard[] => {
  const all = bandCards(rel);
  return featuredBandWork
    .map((name) => all.find((c) => c.name === name))
    .filter((c): c is BandCard => Boolean(c));
};
