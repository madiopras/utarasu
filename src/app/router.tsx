import { createContext, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

interface RouterValue {
  pathname: string;
  search: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children, initialPathname, initialSearch }: { children: ReactNode; initialPathname?: string; initialSearch?: string }) {
  const browserPathname = typeof window === 'undefined' ? '/' : window.location.pathname;
  const browserSearch = typeof window === 'undefined' ? '' : window.location.search;
  const [pathname, setPathname] = useState(initialPathname || browserPathname);
  const [search, setSearch] = useState(initialPathname ? (initialSearch ?? '') : browserSearch);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const value = useMemo<RouterValue>(() => ({
    pathname,
    search,
    navigate(to, options) {
      if (typeof window === 'undefined') return;
      const current = `${window.location.pathname}${window.location.search}`;
      if (to === current) return;
      if (options?.replace) window.history.replaceState(null, '', to);
      else window.history.pushState(null, '', to);
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    },
  }), [pathname, search]);

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter() {
  const context = useContext(RouterContext);
  if (!context) throw new Error('Router hooks must be used inside RouterProvider.');
  return context;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  replace?: boolean;
}

export function Link({ to, replace, onClick, target, ...props }: LinkProps) {
  const { navigate } = useRouter();
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || target === '_blank') return;
    event.preventDefault();
    navigate(to, { replace });
  }
  return <a {...props} href={to} target={target} onClick={follow} />;
}

interface NavLinkProps extends Omit<LinkProps, 'className'> {
  className?: string | ((state: { isActive: boolean }) => string);
  end?: boolean;
}

export function NavLink({ className, to, end = false, ...props }: NavLinkProps) {
  const { pathname } = useRouter();
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
  const resolvedClass = typeof className === 'function' ? className({ isActive }) : className;
  return <Link {...props} to={to} className={resolvedClass} aria-current={isActive ? 'page' : props['aria-current']} />;
}

export function Navigate({ to, replace = false }: { to: string; replace?: boolean }) {
  const { navigate } = useRouter();
  useEffect(() => navigate(to, { replace }), [navigate, replace, to]);
  return null;
}

export function useLocation() {
  const { pathname, search } = useRouter();
  return { pathname, search };
}

export function useNavigate() {
  return useRouter().navigate;
}

export function useParams(): { slug?: string; id?: string; category?: string; tag?: string } {
  const { pathname } = useRouter();
  const parts = pathname.split('/').filter(Boolean);
  const decoded = (value: string) => { try { return decodeURIComponent(value); } catch { return ''; } };
  if (parts[0] === 'blog' && parts[1] === 'kategori' && parts[2] && parts.length === 3) {
    return { category: decoded(parts[2]).toLowerCase() };
  }
  if (parts[0] === 'blog' && parts[1] === 'tag' && parts[2] && parts.length === 3) {
    return { tag: decoded(parts[2]).toLowerCase() };
  }
  if (parts[0] === 'blog' && parts[1] && parts[1] !== 'kategori' && parts[1] !== 'tag' && parts.length === 2) {
    return { slug: decoded(parts[1]) };
  }
  if ((parts[0] === 'id' && parts[1] === 'solusi' || parts[0] === 'en' && parts[1] === 'solutions') && parts[2]) return { slug: decoded(parts[2]) };
  if (parts[0] === 'admin' && parts[1] === 'posts' && parts[2] && parts[2] !== 'new') return { id: parts[2] };
  return {};
}
