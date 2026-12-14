import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { getMDXComponents } from '@/mdx-components';
import { source } from '@/lib/source';

type RouteParams = { slug?: string[] };

function getPage(params: RouteParams) {
  if (!params.slug?.length) return undefined;
  return source.getPage(params.slug);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const page = getPage(await params);
  if (!page) return {};

  const description = page.data.description ?? `Learn about ${page.data.title} in Geet.`;
  const canonical = `https://docs.listengeet.com${page.url}`;

  return {
    title: page.data.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      siteName: 'Geet Docs',
      title: `${page.data.title} | Geet Docs`,
      description,
      url: canonical,
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Geet Docs' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${page.data.title} | Geet Docs`,
      description,
      images: ['/opengraph-image'],
    },
  };
}

export default async function Page({ params }: { params: Promise<RouteParams> }) {
  const route = await params;
  if (!route.slug?.length) redirect('/docs/getting-started');

  const page = getPage(route);
  if (!page) notFound();

  const data = await page.data.load();
  const allPages = source.getPages();
  const currentIndex = allPages.findIndex((item) => item.url === page.url);
  const previous = currentIndex > 0 ? allPages[currentIndex - 1] : undefined;
  const next = currentIndex >= 0 ? allPages[currentIndex + 1] : undefined;
  const editUrl = `https://github.com/listengeet/geet/edit/main/apps/docs/content/docs/${route.slug.join('/')}.mdx`;
  const sourceUrl = `https://github.com/listengeet/geet/blob/main/apps/docs/content/docs/${route.slug.join('/')}.mdx`;
  const markdownUrl = `${page.url.replace(/^\/docs/, '')}.md`;
  const MDXContent = data.body;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: page.data.title,
    description: page.data.description ?? `Learn about ${page.data.title} in Geet.`,
    url: `https://docs.listengeet.com${page.url}`,
    inLanguage: 'en',
    author: {
      '@type': 'Organization',
      name: 'Geet',
      url: 'https://listengeet.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Geet',
      url: 'https://listengeet.com',
    },
  };

  return (
    <DocsPage toc={data.toc} className="geet-docs-page" footer={{ enabled: false }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <DocsTitle>{page.data.title}</DocsTitle>
      {page.data.description ? <DocsDescription>{page.data.description}</DocsDescription> : null}
      <div className="flex flex-wrap gap-2">
        <MarkdownCopyButton markdownUrl={markdownUrl}>Copy Markdown</MarkdownCopyButton>
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={sourceUrl}
          pageUrl={`https://docs.listengeet.com${page.url}`}
        >
          View options
        </ViewOptionsPopover>
      </div>
      <DocsBody>
        <MDXContent components={getMDXComponents()} />
      </DocsBody>

      {(previous || next) && (
        <nav aria-label="Page navigation" className="geet-doc-footer">
          {previous ? (
            <Link href={previous.url}>
              <small>Previous</small>
              <strong>{previous.data.title}</strong>
            </Link>
          ) : null}
          {next ? (
            <Link className="geet-doc-next" href={next.url}>
              <small>Next</small>
              <strong>{next.data.title}</strong>
            </Link>
          ) : null}
        </nav>
      )}
      <a className="geet-edit-link" href={editUrl} rel="noreferrer" target="_blank">
        Edit this page on GitHub
      </a>
    </DocsPage>
  );
}
