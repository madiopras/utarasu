import { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Link, Navigate, useParams } from '../app/router.js';
import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { solutionStructuredData, useSeo } from '../lib/seo.js';
import type { Locale } from '../types.js';

export function SolutionDetailPage({ locale }: { locale: Locale }) {
  const { slug } = useParams();
  const copy = content[locale];
  const product = copy.products.find((item) => item.slug === slug);
  const structuredData = useMemo(() => (product ? solutionStructuredData(locale, product) : undefined), [locale, product]);
  useSeo({
    lang: locale,
    title: `${product?.name ?? 'Solution'} — utaraSU`,
    description: product?.short ?? copy.home.solutionsBody,
    canonical: marketingPath(locale, 'solutions', slug),
    structuredData,
  });
  if (!product) return <Navigate to={marketingPath(locale, 'solutions')} replace />;
  return (
    <SiteShell locale={locale}>
      <main className="inner-page solution-detail">
        <header className="solution-detail__hero">
          <Link className="back-link" to={marketingPath(locale, 'solutions')}><ArrowLeft aria-hidden="true" />{copy.common.back}</Link>
          <span className="status-chip"><span aria-hidden="true" />{copy.common.pilot}</span>
          <h1>{product.name}</h1><p>{product.short}</p>
        </header>
        <section className="detail-grid page-section">
          <article><h2>{copy.common.problem}</h2><p>{product.problem}</p></article>
          <article><h2>{copy.common.audience}</h2><p>{product.audience}</p></article>
          <article className="detail-grid__wide"><h2>{copy.common.capabilities}</h2><ul>{product.capabilities.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul></article>
          <article><h2>{copy.common.status}</h2><p><strong>{copy.common.pilot}.</strong> {locale === 'id' ? 'Ruang lingkup final ditentukan bersama organisasi peserta pilot.' : 'The final scope is defined with each pilot organisation.'}</p></article>
          <article><h2>{copy.common.next}</h2><p>{locale === 'id' ? 'Bawa satu alur kerja dan tujuan yang ingin diuji. Tim kami akan membantu menyusun batas pilot.' : 'Bring one workflow and one outcome worth testing. Our team will help define the pilot boundary.'}</p></article>
        </section>
        <section className="final-cta page-section"><div><h2>{copy.home.finalTitle}</h2><p>{copy.home.finalBody}</p></div><Link className="button button--accent" to={marketingPath(locale, 'contact')}>{copy.common.contactTeam}<ArrowRight aria-hidden="true" /></Link></section>
      </main>
    </SiteShell>
  );
}
