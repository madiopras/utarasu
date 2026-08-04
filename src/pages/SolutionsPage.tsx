import { ArrowRight } from 'lucide-react';
import { Link } from '../app/router.js';
import { ProductDossier, SectionIntro } from '../components/PublicBlocks.js';
import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { useSeo } from '../lib/seo.js';
import type { Locale, ProductSector } from '../types.js';

export function SolutionsPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  useSeo({ lang: locale, title: locale === 'id' ? 'Solusi Pilot — utaraSU' : 'Pilot Solutions — utaraSU', description: copy.home.solutionsBody, canonical: marketingPath(locale, 'solutions') });
  const sectors = Object.keys(copy.sectors) as ProductSector[];
  return (
    <SiteShell locale={locale}>
      <main className="inner-page">
        <header className="inner-hero"><span className="status-chip"><span aria-hidden="true" />{copy.common.pilot}</span><h1>{copy.home.solutionsTitle}</h1><p>{copy.home.solutionsBody}</p></header>
        {sectors.map((sector) => (
          <section className="page-section solution-group" id={sector} key={sector}>
            <SectionIntro title={copy.sectors[sector].label} body={copy.sectors[sector].description} />
            <div className="solution-stories">{copy.products.filter((product) => product.sector === sector).map((product, index) => <ProductDossier key={product.slug} product={product} locale={locale} reverse={index % 2 === 1} />)}</div>
          </section>
        ))}
        <section className="final-cta page-section"><div><h2>{copy.home.finalTitle}</h2><p>{copy.home.finalBody}</p></div><Link className="button button--accent" to={marketingPath(locale, 'contact')}>{copy.common.startConversation}<ArrowRight aria-hidden="true" /></Link></section>
      </main>
    </SiteShell>
  );
}
