import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Button, Logo, cx } from '../ui';
import { Icon } from '../icons';
import { useAuth } from '../../lib/auth';
import { useT } from '../../lib/i18n';

const SECTIONS = [
  { id: 'bosh', key: 'home' },
  { id: 'kurslar', key: 'courses' },
  { id: 'oqituvchilar', key: 'teachers' },
  { id: 'testlar', key: 'tests' },
  { id: 'biz-haqimizda', key: 'about' },
  { id: 'boglanish', key: 'contact' },
] as const;

export function Navbar({ instagramUrl }: { instagramUrl: string }) {
  const { t } = useT();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('bosh');
  const location = useLocation();
  const navigate = useNavigate();
  const onHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!onHome) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [onHome, location.key]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.key]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const goTo = (id: string) => {
    setOpen(false);
    if (onHome) {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', `#${id}`);
      }
    } else {
      navigate(`/#${id}`);
    }
  };

  const dashboardPath = user ? (user.role === 'admin' ? '/admin' : '/kabinet') : '/kirish';

  return (
    <header
      className={cx(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled ? 'border-b border-white/[0.07] bg-ink-950/80 backdrop-blur-xl' : 'border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="ring-focus rounded-xl" aria-label="EDUVERSE bosh sahifa" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Asosiy navigatsiya">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goTo(s.id)}
              className={cx(
                'ring-focus rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                onHome && active === s.id ? 'text-white' : 'text-mist-400 hover:text-white',
              )}
            >
              {t.nav[s.key]}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram sahifamiz"
            className="ring-focus hidden h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-mist-300 transition-all hover:border-pink-400/40 hover:text-white sm:grid"
          >
            <Icon name="instagram" className="h-[18px] w-[18px]" />
          </a>
          {user ? (
            <>
              <Link to={dashboardPath} className="hidden sm:block">
                <Button variant="secondary" size="sm" className="h-10">
                  <Icon name="grid" className="h-4 w-4" />
                  {user.role === 'admin' ? 'Admin panel' : 'Shaxsiy kabinet'}
                </Button>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Tizimdan chiqish"
                className="ring-focus grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-mist-400 hover:text-white"
              >
                <Icon name="logout" className="h-[18px] w-[18px]" />
              </button>
            </>
          ) : (
            <Link to="/kirish" className="hidden sm:block">
              <Button size="sm" className="h-10">
                {t.nav.login}
                <Icon name="arrowRight" className="h-4 w-4" />
              </Button>
            </Link>
          )}
          <button
            type="button"
            aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="ring-focus grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white lg:hidden"
          >
            <Icon name={open ? 'close' : 'menu'} className="h-5 w-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="border-t border-white/[0.07] bg-ink-950/95 backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Mobil navigatsiya" className="mx-auto max-w-7xl space-y-1 px-5 py-5 sm:px-8">
              {SECTIONS.map((s, i) => (
                <motion.button
                  key={s.id}
                  type="button"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.03 * i }}
                  onClick={() => goTo(s.id)}
                  className="ring-focus flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-[15px] font-medium text-mist-100 hover:bg-white/[0.05]"
                >
                  {t.nav[s.key]}
                  <Icon name="arrowRight" className="h-4 w-4 text-mist-500" />
                </motion.button>
              ))}
              <div className="grid gap-2.5 pt-3 sm:grid-cols-2">
                <Link to={dashboardPath} onClick={() => setOpen(false)}>
                  <Button className="w-full">
                    {user ? (user.role === 'admin' ? 'Admin panel' : 'Shaxsiy kabinet') : t.nav.login}
                  </Button>
                </Link>
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="secondary" className="w-full">
                    <Icon name="instagram" className="h-4 w-4" />
                    Instagram
                  </Button>
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export { SECTIONS };
