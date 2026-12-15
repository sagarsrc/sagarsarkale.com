import type { Metadata } from 'next';

const productionUrl = 'https://sagarsarkale.com';
const imageAlt = 'The curling crest of a breaking indigo halftone wave, with the words: You can’t stop the wave. But you can build the ship.';

export function createPageMetadata({ title, description, path }: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const url = new URL(path, productionUrl).href;
  const socialTitle = `${title} | Sagar Sarkale`;

  return {
    title,
    description,
    metadataBase: new URL(productionUrl),
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      title: socialTitle,
      description,
      url,
      siteName: 'Sagar Sarkale',
      locale: 'en_US',
      images: [
        {
          url: '/social/home.jpg',
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: imageAlt,
        },
        {
          url: '/social/square.jpg',
          width: 600,
          height: 600,
          type: 'image/jpeg',
          alt: 'The crest of a breaking indigo halftone wave.',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [{ url: '/social/home.jpg', alt: imageAlt }],
      creator: '@sagar_sarkale',
    },
  };
}
