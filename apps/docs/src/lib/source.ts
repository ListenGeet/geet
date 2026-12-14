import { loader, llms } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';

const docs = defineDocs({ dir: 'content/docs' });
export const source = loader({ baseUrl: '/docs', source: docs.toFumadocsSource() });

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
  renderUrl: (item) =>
    item.url.startsWith('/docs/') && item.url.endsWith('.md')
      ? item.url.slice('/docs'.length)
      : item.url,
});
