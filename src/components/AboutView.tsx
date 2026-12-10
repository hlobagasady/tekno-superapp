import {
  AtSign,
  ChevronRight,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useData } from '../context/DataContext';

export function AboutView() {
  const { siteSettings } = useData();

  const waDigits = siteSettings.whatsapp.replace(/[^\d]/g, '');
  const igHandle = siteSettings.instagram.replace(/^@/, '');
  const threadsHandle = siteSettings.threads.replace(/^@/, '');

  const contactItems = [
    siteSettings.email
      ? {
          label: 'Email',
          value: siteSettings.email,
          href: `mailto:${siteSettings.email}`,
          icon: Mail,
          colorClass: 'bg-sky-50 text-[#1C8BE3] dark:bg-sky-950/60 dark:text-sky-400',
        }
      : null,
    waDigits
      ? {
          label: 'WhatsApp',
          value: `+${waDigits}`,
          href: `https://wa.me/${waDigits}`,
          icon: MessageCircle,
          colorClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
        }
      : null,
    igHandle
      ? {
          label: 'Instagram',
          value: `@${igHandle}`,
          href: `https://instagram.com/${igHandle}`,
          icon: Instagram,
          colorClass: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
        }
      : null,
    threadsHandle
      ? {
          label: 'Threads',
          value: `@${threadsHandle}`,
          href: `https://threads.net/@${threadsHandle}`,
          icon: AtSign,
          colorClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        }
      : null,
    siteSettings.website
      ? {
          label: 'Website',
          value: siteSettings.website.replace(/^https?:\/\//, ''),
          href: siteSettings.website.startsWith('http')
            ? siteSettings.website
            : `https://${siteSettings.website}`,
          icon: Globe,
          colorClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
        }
      : null,
  ].filter(Boolean) as Array<{
    label: string;
    value: string;
    href: string;
    icon: typeof Mail;
    colorClass: string;
  }>;

  return (
    <div className="pb-24 md:pb-14">
      {/* TeknoTemu Bright Sky-Blue Profile Header */}
      <div className="bg-gradient-to-b from-[#2B9CF0] via-[#1C8BE3] to-[#0E74D1] px-4 pb-10 pt-7 text-center text-white dark:from-[#176AA8] dark:via-[#0F4F86] dark:to-[#0A3F70] md:pb-12 md:pt-10">
        <img
          src="/icons/mascot.png"
          alt={siteSettings.brandName}
          className="mx-auto h-20 w-20 rounded-full bg-white object-cover shadow-lg ring-4 ring-white/40 md:h-24 md:w-24"
        />
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white md:text-2xl">
          {siteSettings.brandName}
        </h1>
        <p className="mx-auto mt-1 max-w-md text-xs text-sky-100 md:text-sm">
          {siteSettings.tagline}
        </p>
        {siteSettings.location && (
          <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            <MapPin className="h-3 w-3" />
            {siteSettings.location}
          </div>
        )}
      </div>

      {/* Curved Ice Content Sheet */}
      <div className="relative z-10 -mt-5 rounded-t-[28px] bg-[#F4F7FB] px-4 pt-5 md:pt-8 dark:bg-slate-950">
        <div className="mx-auto max-w-5xl space-y-4 md:grid md:grid-cols-12 md:items-start md:gap-6 md:space-y-0">
          <div className="space-y-4 md:col-span-7">
        {/* About Story Card */}
        <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#1C8BE3] dark:text-sky-400">
            <Sparkles className="h-4 w-4" />
            {siteSettings.aboutTitle}
          </div>
          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {siteSettings.aboutDescription}
          </p>
        </section>

        {/* Services / Focus Areas */}
        {siteSettings.services.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Yang Kami Hadirkan
            </h2>
            <div className="space-y-2">
              {siteSettings.services.map((srv, idx) => (
                <div
                  key={`${srv.title}-${idx}`}
                  className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-50 text-[10px] font-extrabold text-[#1C8BE3] dark:bg-sky-950/60 dark:text-sky-300">
                      0{idx + 1}
                    </span>
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {srv.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 pl-8 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {srv.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Contact Info Grouped List (Screen 10 clean list style) */}
          </div>
          <section className="space-y-2.5 md:col-span-5">
          <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Informasi Kontak
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {contactItems.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.colorClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        {item.label}
                      </div>
                      <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.value}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                </a>
              );
            })}
          </div>
        </section>

        <p className="pt-4 text-center text-[10px] text-slate-400 md:col-span-12">
          © {new Date().getFullYear()} {siteSettings.brandName}. Semua hak cipta dilindungi.
        </p>
        </div>
      </div>
    </div>
  );
}
