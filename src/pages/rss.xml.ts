import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { data } from '../lib/data';
import { url } from '../lib/site';

export async function GET(context: APIContext) {
  const d = await data();
  return rss({
    title: `${d.profile.name}: writing`,
    description: 'Technical and research writing on machine learning, forecasting and data.',
    site: context.site!,
    items: d.blog.map((p) => ({ title: p.data.title, description: p.data.description, pubDate: p.data.date, link: url(`/blog/${p.id}/`), categories: p.data.tags })),
    customData: '<language>en-gb</language>',
  });
}
