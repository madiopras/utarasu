import { useState, type FormEvent } from 'react';
import { Mail, MapPin, MessageCircle } from 'lucide-react';
import { SiteShell } from '../components/SiteShell.js';
import { content, marketingPath } from '../i18n/content.js';
import { useSeo } from '../lib/seo.js';
import type { Locale } from '../types.js';

export function ContactPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const [consent, setConsent] = useState(false);
  useSeo({ lang: locale, title: `${copy.nav.contact} — utaraSU`, description: copy.contact.intro, canonical: marketingPath(locale, 'contact') });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const message = locale === 'id'
      ? `Halo utaraSU, saya ${form.get('name')} dari ${form.get('organization') || '-'}. Saya tertarik dengan ${form.get('interest')}.\n\nKebutuhan:\n${form.get('message')}`
      : `Hello utaraSU, I am ${form.get('name')} from ${form.get('organization') || '-'}. I am interested in ${form.get('interest')}.\n\nWhat we need:\n${form.get('message')}`;
    window.open(`https://wa.me/6281396433364?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <SiteShell locale={locale}>
      <main className="inner-page contact-page">
        <header className="inner-hero"><h1>{copy.contact.title}</h1><p>{copy.contact.intro}</p></header>
        <section className="contact-layout page-section">
          <form className="contact-form" onSubmit={submit}>
            <label><span>{copy.contact.name}</span><input name="name" autoComplete="name" required minLength={2} /></label>
            <label><span>{copy.contact.organization}</span><input name="organization" autoComplete="organization" /></label>
            <label><span>{copy.contact.interest}</span><select name="interest" required defaultValue=""><option value="" disabled>—</option>{copy.products.map((product) => <option key={product.slug} value={product.name}>{product.name}</option>)}<option value={locale === 'id' ? 'Kebutuhan lainnya' : 'Another need'}>{locale === 'id' ? 'Kebutuhan lainnya' : 'Another need'}</option></select></label>
            <label><span>{copy.contact.message}</span><textarea name="message" required minLength={10} rows={6} /></label>
            <label className="checkbox-row"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>{copy.contact.consent}</span></label>
            <button className="button button--accent" type="submit" disabled={!consent}><MessageCircle aria-hidden="true" />{copy.contact.sendWhatsapp}</button>
          </form>
          <aside className="contact-card">
            <div><MessageCircle aria-hidden="true" /><a href="https://wa.me/6281396433364">0813 9643 3364</a></div>
            <div><Mail aria-hidden="true" /><a href="mailto:support@utarasu.com">support@utarasu.com</a></div>
            <div><MapPin aria-hidden="true" /><address>Jl Istiqomah No.42, Kelurahan Helvetia Timur, Kecamatan Medan Helvetia, Kota Medan 20124</address></div>
            <a className="button button--outline" href="mailto:support@utarasu.com">{copy.contact.emailUs}<Mail aria-hidden="true" /></a>
          </aside>
        </section>
      </main>
    </SiteShell>
  );
}
