/** Site-wide settings: name, SEO defaults, navigation and social links. */
export const site = {
  name: 'Samuel',
  /** Appended to every page title: "About | Samuel - Personal Brand Astro Theme". */
  titleSuffix: 'Samuel - Personal Brand Astro Theme',
  description:
    'Samuel is a modern personal brand Astro theme with clean design, strong CTAs, and strategic layouts to grow your online presence.',
  /** Default social share image (1200x630), served from /public. */
  ogImage: '/images/open-graph-image-1200x630.webp',
  lang: 'en',
};

export interface NavLink {
  label: string;
  href: string;
}

export const navigation = {
  /** Main menu, in order. "Activities" opens as a dropdown after the first link. */
  primary: [{ label: 'About Us', href: '/about-us' }] as NavLink[],
  dropdown: {
    label: 'Activities',
    links: [
      { label: 'Books', href: '/books' },
      { label: 'Podcast', href: '/podcast' },
      { label: 'Case Study', href: '/case-study' },
    ] as NavLink[],
  },
  secondary: [
    { label: 'Blog', href: '/blogs' },
    { label: 'Resource', href: '/resource' },
  ] as NavLink[],
  cta: { label: 'Lets Start', href: '/contact' } as NavLink,
};

export const footer = {
  heading: 'Ready To Build Something That Actually Matters?',
  /** Footer link columns, two links each. */
  columns: [
    [
      { label: 'Home', href: '/' },
      { label: 'About Us', href: '/about-us' },
    ],
    [
      { label: 'Books', href: '/books' },
      { label: 'Podcast', href: '/podcast' },
    ],
    [
      { label: 'Case Studies', href: '/case-study' },
      { label: 'Blogs', href: '/blogs' },
    ],
    [
      { label: 'Contact', href: '/contact' },
      { label: 'Resource', href: '/resource' },
    ],
  ] as NavLink[][],
  utility: [
    { label: 'Style Guide', href: '/style-guide' },
    { label: 'Licenses', href: '/licenses' },
    { label: 'Changelog', href: '/changelog' },
  ] as NavLink[],
  credits: {
    developer: { label: 'Glimix Studio', href: 'https://webflow.com/templates/designers/glimix-studio-f8bc6#' },
    poweredBy: { label: 'Astro', href: 'https://astro.build/' },
  },
};

export const social = {
  x: 'https://x.com/',
  facebook: 'https://www.facebook.com/',
  instagram: 'https://www.instagram.com/?hl=en',
  linkedin: 'https://linkedin.com',
};
