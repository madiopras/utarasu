import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { useSeo } from '../lib/seo.js';
import type { Locale } from '../types.js';

export function PrivacyPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  useSeo({ lang: locale, title: `${copy.privacy.title} — utaraSU`, description: copy.privacy.intro, canonical: marketingPath(locale, 'privacy') });
  return (
    <SiteShell locale={locale}>
      <main className="inner-page prose-page"><header className="inner-hero"><h1>{copy.privacy.title}</h1><p>{copy.privacy.intro}</p></header>
        <div className="prose-page__body page-section">
          <section><h2>{copy.privacy.collectedTitle}</h2><p>{copy.privacy.collected}</p></section>
          <section><h2>{copy.privacy.usageTitle}</h2><p>{copy.privacy.usage}</p></section>
          <section><h2>{copy.privacy.controlTitle}</h2><p>{copy.privacy.control}</p></section>
        </div>
      </main>
    </SiteShell>
  );
}
