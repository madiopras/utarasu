import DOMPurify from 'dompurify';

export const COVER_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/svg+xml';
export const SOCIAL_ACCEPT = 'image/jpeg,image/png,image/webp';

const RASTER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const RASTER_MAX_BYTES = 5_000_000;
const SOCIAL_MAX_BYTES = 2_000_000;
const SVG_MAX_BYTES = 1_000_000;
const MIN_WIDTH = 1200;
const MIN_HEIGHT = 675;
const MAX_WIDTH = 3200;
const MAX_HEIGHT = 1800;
const COVER_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.01;

export class CoverValidationError extends Error {}

function hasCoverRatio(width: number, height: number): boolean {
  return Math.abs(width / height - COVER_RATIO) <= RATIO_TOLERANCE;
}

async function rasterDimensions(file: File): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new CoverValidationError('File gambar tidak dapat dibaca.'));
      image.src = url;
    });
    return { width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function numericViewBox(svg: SVGSVGElement): [number, number, number, number] | null {
  const values = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (!values || values.length !== 4 || values.some((value) => !Number.isFinite(value))) return null;
  return values as [number, number, number, number];
}

function sanitizeSvg(source: string): string {
  const sanitized = String(DOMPurify.sanitize(source, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'style', 'foreignObject', 'iframe', 'object', 'embed', 'image', 'audio', 'video'],
    FORBID_ATTR: ['style'],
  }));
  const documentNode = new DOMParser().parseFromString(sanitized, 'image/svg+xml');
  const svg = documentNode.documentElement;
  if (svg.tagName.toLowerCase() !== 'svg' || documentNode.querySelector('parsererror')) {
    throw new CoverValidationError('Struktur SVG tidak valid.');
  }

  for (const element of Array.from(svg.querySelectorAll('*'))) {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith('on')) element.removeAttribute(attribute.name);
      if ((name === 'href' || name.endsWith(':href')) && value && !value.startsWith('#')) element.removeAttribute(attribute.name);
      if (/url\s*\(/i.test(value) && !/url\s*\(\s*['"]?#/i.test(value)) element.removeAttribute(attribute.name);
    }
  }

  return new XMLSerializer().serializeToString(svg);
}

async function prepareSvg(file: File): Promise<{ file: File; extension: 'svg' }> {
  if (file.size > SVG_MAX_BYTES) throw new CoverValidationError('SVG maksimal 1 MB.');
  const source = await file.text();
  const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
  const svg = parsed.documentElement as unknown as SVGSVGElement;
  if (svg.tagName.toLowerCase() !== 'svg' || parsed.querySelector('parsererror')) throw new CoverValidationError('File SVG tidak valid.');
  const viewBox = numericViewBox(svg);
  if (!viewBox || viewBox[2] <= 0 || viewBox[3] <= 0) throw new CoverValidationError('SVG wajib memiliki viewBox, misalnya 0 0 1600 900.');
  if (!hasCoverRatio(viewBox[2], viewBox[3])) throw new CoverValidationError('viewBox SVG wajib menggunakan rasio 16:9. Rekomendasi: 0 0 1600 900.');
  const cleanSource = sanitizeSvg(source);
  return { file: new File([cleanSource], file.name.replace(/\.[^.]+$/, '') + '.svg', { type: 'image/svg+xml' }), extension: 'svg' };
}

export async function prepareCoverUpload(file: File): Promise<{ file: File; extension: string }> {
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) return prepareSvg(file);
  if (!RASTER_TYPES.has(file.type)) throw new CoverValidationError('Format cover harus JPEG, PNG, WebP, AVIF, atau SVG.');
  if (file.size > RASTER_MAX_BYTES) throw new CoverValidationError('Cover raster maksimal 5 MB.');
  const { width, height } = await rasterDimensions(file);
  if (!hasCoverRatio(width, height)) throw new CoverValidationError('Cover raster wajib menggunakan rasio 16:9.');
  if (width < MIN_WIDTH || height < MIN_HEIGHT) throw new CoverValidationError('Resolusi cover minimal 1200 × 675 px.');
  if (width > MAX_WIDTH || height > MAX_HEIGHT) throw new CoverValidationError('Resolusi cover maksimal 3200 × 1800 px.');
  const extensionByType: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
  return { file, extension: extensionByType[file.type] };
}

export async function prepareSocialUpload(file: File): Promise<{ file: File; extension: string }> {
  const socialTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!socialTypes.has(file.type)) throw new CoverValidationError('Gambar sosial harus berformat JPEG, PNG, atau WebP.');
  if (file.size > SOCIAL_MAX_BYTES) throw new CoverValidationError('Gambar sosial maksimal 2 MB.');
  const { width, height } = await rasterDimensions(file);
  if (width !== 1200 || height !== 630) throw new CoverValidationError('Gambar sosial wajib berukuran tepat 1200 × 630 px.');
  const extensionByType: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  return { file, extension: extensionByType[file.type] };
}
