import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useInitialData } from '../app/initial-data.js';
import { Link } from '../app/router.js';
import { Hero } from '../components/Hero.js';
import { ProductDossier, SectionIntro, SectorIndex } from '../components/PublicBlocks.js';
import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { formatDateId } from '../lib/format.js';
import { useSeo } from '../lib/seo.js';
import type { Locale, PostSummary } from '../types.js';

export function HomePage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const initialData = useInitialData();
  const serverPosts = initialData?.pathname === marketingPath(locale, 'home') ? initialData.posts : undefined;
  const [posts, setPosts] = useState<PostSummary[]>(serverPosts?.slice(0, 3) ?? []);

  useSeo({
    lang: locale,
    title: locale === 'id' ? 'utaraSU — AI dan SaaS untuk Sumatera' : 'utaraSU — AI and SaaS for Sumatra',
    description: copy.hero.body,
    canonical: marketingPath(locale, 'home'),
  });

  useEffect(() => {
    if (serverPosts) return;
    import('../lib/supabase.js').then(({ listLatestPublishedPosts }) => listLatestPublishedPosts(3)).then((data) => setPosts(data)).catch(() => setPosts([]));
  }, [serverPosts]);

  return (
    <SiteShell locale={locale} hero>
      <main>
        <Hero locale={locale} />

        <section className="bridge-section page-section">
          <p className="bridge-section__statement">{copy.home.bridge}</p>
          <p className="bridge-section__body">{copy.home.bridgeBody}</p>
        </section>

        <section className="page-section" id="sectors">
          <SectionIntro title={copy.home.sectorsTitle} body={copy.home.sectorsBody} />
          <SectorIndex locale={locale} />
        </section>

        <section className="page-section solutions-preview">
          <SectionIntro title={copy.home.solutionsTitle} body={copy.home.solutionsBody} />
          <div className="solution-stories">
            {copy.products.slice(0, 4).map((product, index) => <ProductDossier key={product.slug} product={product} locale={locale} reverse={index % 2 === 1} />)}
          </div>
          <Link className="button button--outline section-action" to={marketingPath(locale, 'solutions')}>{copy.common.allSolutions}<ArrowRight aria-hidden="true" /></Link>
        </section>

        <section className="process-section page-section">
          <SectionIntro title={copy.home.processTitle} body={copy.home.processBody} />
          <ol className="process-list">
            {copy.process.map((step, index) => <li key={step.title}><span>0{index + 1}</span><strong>{step.title}</strong><p>{step.body}</p></li>)}
          </ol>
        </section>

        <section className="local-section page-section">
          <div className="local-section__copy">
            <h2>{copy.home.localTitle}</h2>
            <p>{copy.home.localBody}</p>
          </div>
          <div className="local-section__signal" aria-label={locale === 'id' ? 'Contoh konteks yang dipelajari dalam pilot' : 'Examples of context explored during a pilot'}>
            <span>{locale === 'id' ? 'Istilah lapangan' : 'Field terminology'}</span>
            <span>{locale === 'id' ? 'Alur persetujuan' : 'Approval flows'}</span>
            <span>{locale === 'id' ? 'Gaya percakapan' : 'Conversation style'}</span>
            <span>{locale === 'id' ? 'Batas review manusia' : 'Human-review boundaries'}</span>
          </div>
        </section>

        <section className="insights-section page-section">
          <SectionIntro title={copy.home.insightsTitle} body={copy.home.insightsBody} />
          {posts.length > 0 ? (
            <div className="article-list">
              {posts.map((post) => <Link key={post.id} className="article-row" to={`/blog/${post.slug}`}><span>{formatDateId(post.published_at)}</span><strong>{post.title}</strong><ArrowRight aria-hidden="true" /></Link>)}
            </div>
          ) : (
            <div className="empty-state"><strong>{copy.common.noArticles}</strong><p>{copy.common.noArticlesBody}</p></div>
          )}
          <Link className="text-link" to="/blog">{copy.common.readBlog}<ArrowRight aria-hidden="true" /></Link>
        </section>

        <section className="final-cta page-section">
          <div><h2>{copy.home.finalTitle}</h2><p>{copy.home.finalBody}</p></div>
          <Link className="button button--accent" to={marketingPath(locale, 'contact')}>{copy.common.startConversation}<ArrowRight aria-hidden="true" /></Link>
        </section>
      </main>
    </SiteShell>
  );
}
