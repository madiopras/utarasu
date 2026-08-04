import { ArrowRight } from 'lucide-react';
import { Link } from '../app/router.js';
import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { useSeo } from '../lib/seo.js';
import type { Locale } from '../types.js';

export function AboutPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  useSeo({ lang: locale, title: `${copy.nav.about} — utaraSU`, description: copy.about.intro, canonical: marketingPath(locale, 'about') });
  return (
    <SiteShell locale={locale}>
      <main className="inner-page about-page">
        <header className="inner-hero"><h1>{copy.about.title}</h1><p>{copy.about.intro}</p></header>
        <section className="about-manifesto page-section"><p>{copy.about.vision}</p></section>
        <section className="about-grid page-section">
          <article><h2>{copy.about.approachTitle}</h2><p>{copy.about.approach}</p></article>
          <article><h2>{copy.about.placeTitle}</h2><p>{copy.about.place}</p></article>
        </section>
        <section className="final-cta page-section"><div><h2>{copy.home.finalTitle}</h2><p>{copy.home.finalBody}</p></div><Link className="button button--accent" to={marketingPath(locale, 'contact')}>{copy.common.startConversation}<ArrowRight aria-hidden="true" /></Link></section>
      </main>
    </SiteShell>
  );
}
