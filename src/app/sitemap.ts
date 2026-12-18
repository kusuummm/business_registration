import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteConfig';
import { INITIAL_SERVICES } from '@/data/servicesData';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/services', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/calculator', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/register', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/enterprise', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/contracts', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/invoice-generator', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/compliance-calendar', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/about', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/privacy', priority: 0.4, changeFrequency: 'yearly' as const },
    { path: '/terms', priority: 0.4, changeFrequency: 'yearly' as const },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route.path || '/'}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const serviceEntries: MetadataRoute.Sitemap = INITIAL_SERVICES.map((srv) => ({
    url: `${SITE_URL}/services/${srv.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticEntries, ...serviceEntries];
}
