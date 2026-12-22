import { Logo } from '../ui';
import { Icon } from '../icons';
import type { SiteSettings } from '../../lib/types';

export function Footer({ site }: { site: SiteSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-white/[0.07] bg-ink-950">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-mist-400">{site.heroSubtitle}</p>
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={site.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="ring-focus grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-mist-300 hover:border-pink-400/40 hover:text-white"
              >
                <Icon name="instagram" className="-ml-[4px] h-[48px] w-[48px]" />
              </a>
              <a
                href={site.telegram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="ring-focus grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-mist-300 hover:border-sky-400/40 hover:text-white"
              >
                <Icon name="telegram" className="h-[18px] w-[18px]" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-display text-[13px] font-bold uppercase tracking-[0.18em] text-mist-300">Bo‘limlar</h4>
            <ul className="mt-4 space-y-2.5 text-[13px] text-mist-400">
              {[
                ['#kurslar', 'Kurslar'],
                ['#oqituvchilar', 'O‘qituvchilar'],
                ['#testlar', 'Online testlar'],
                ['#biz-haqimizda', 'Biz haqimizda'],
                ['#boglanish', 'Bog‘lanish'],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="ring-focus rounded transition-colors hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-[13px] font-bold uppercase tracking-[0.18em] text-mist-300">Aloqa</h4>
            <ul className="mt-4 space-y-3 text-[13px] text-mist-400">
              <li className="flex items-start gap-2.5">
                <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                <span>{site.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                <span>{site.workingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="phone" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                <a href={`tel:${site.phone.replace(/\s+/g, '')}`} className="ring-focus rounded hover:text-white">
                  {site.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                <a href={`mailto:${site.email}`} className="ring-focus rounded hover:text-white">
                  {site.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {site.demoNotice && (
          <div className="mt-10 rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] px-4 py-3 text-[12px] leading-relaxed text-amber-100/90">
            {site.demoNotice}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-6 text-[12px] text-mist-500 sm:flex-row">
          <p>
            © {year} {site.brandName} — {site.tagline}. Barcha huquqlar himoyalangan.
          </p>
          <p>
            Demo loyiha · <span className="text-mist-400">DASTURCHI_26</span> portfoliosi
          </p>
        </div>
      </div>
    </footer>
  );
}
