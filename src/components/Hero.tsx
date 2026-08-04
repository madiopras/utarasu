import { ArrowRight } from 'lucide-react';
import { Link } from '../app/router.js';
import { content, marketingPath } from '../i18n/content.js';
import type { Locale } from '../types.js';

export function Hero({ locale }: { locale: Locale }) {
  const copy = content[locale];
  return (
    <section className="hero" aria-labelledby="hero-title">
      <video
        className="hero__video"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        {...({ fetchPriority: 'high' } as const)}
        poster="/hero-poster.svg"
        aria-hidden="true"
      >
        <source src="/video_robot_utarasu.mp4" type="video/mp4" />
      </video>
      <div className="hero__overlay" aria-hidden="true" />
      <div className="hero__content reveal">
        <Link className="hero__eyebrow arrow-link" to={marketingPath(locale, 'solutions')}>
          {copy.hero.eyebrow}<ArrowRight aria-hidden="true" />
        </Link>
        <h1 id="hero-title">{copy.hero.title}</h1>
        <p>{copy.hero.body}</p>
        <Link className="button button--hero" to={marketingPath(locale, 'contact')}>
          {copy.hero.cta}<ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <p className="hero__caption">Medan · Sumatera Utara</p>
    </section>
  );
}
