import { ArrowRight, Bot, Building2, GraduationCap, ScanText, ShoppingBag, Sprout, Users } from 'lucide-react';
import { Link } from '../app/router.js';
import { content, marketingPath } from '../i18n/content.js';
import type { Locale, ProductCopy, ProductSector } from '../types.js';

const sectorIcons = { industry: Building2, education: GraduationCap, retail: ShoppingBag };
const productIcons = { 'agri-sense': Sprout, hris: Users, 'docu-ai': ScanText, edusmart: GraduationCap, 'ai-auto-grader-tutor': Bot, 'crm-chatbot': Bot, 'smart-pos': ShoppingBag };

export function SectionIntro({ title, body }: { title: string; body: string }) {
  return <header className="section-intro"><h2>{title}</h2><p>{body}</p></header>;
}

export function SectorIndex({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const sectors = Object.entries(copy.sectors) as Array<[ProductSector, { label: string; description: string }]>;
  return (
    <div className="sector-index">
      {sectors.map(([key, sector], index) => {
        const Icon = sectorIcons[key];
        return (
          <Link key={key} to={`${marketingPath(locale, 'solutions')}#${key}`} className="sector-row">
            <span className="sector-row__number">0{index + 1}</span>
            <Icon aria-hidden="true" />
            <span><strong>{sector.label}</strong><small>{sector.description}</small></span>
            <ArrowRight aria-hidden="true" />
          </Link>
        );
      })}
    </div>
  );
}

export function ProductDossier({ product, locale, reverse = false }: { product: ProductCopy; locale: Locale; reverse?: boolean }) {
  const copy = content[locale];
  const Icon = productIcons[product.slug as keyof typeof productIcons] ?? Bot;
  return (
    <article className={`product-dossier${reverse ? ' product-dossier--reverse' : ''}`}>
      <div className="product-dossier__copy">
        <span className="status-chip"><span aria-hidden="true" />{copy.common.pilot}</span>
        <h3>{product.name}</h3>
        <p>{product.short}</p>
        <Link className="text-link" to={marketingPath(locale, 'solutions', product.slug)}>{copy.common.viewSolution}<ArrowRight aria-hidden="true" /></Link>
      </div>
      <div className={`product-dossier__proof${product.slug === 'agri-sense' ? ' is-agri' : ''}`}>
        <Icon aria-hidden="true" />
        <span>{copy.sectors[product.sector].label}</span>
        <strong>{product.capabilities[0]}</strong>
        <ul>{product.capabilities.slice(1).map((item) => <li key={item}>{item}</li>)}</ul>
      </div>
    </article>
  );
}
