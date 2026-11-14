import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Split layout for Login / Signup / Forgot password: forest brand panel (>=1024px) + form. */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-forest p-12 text-gold-tint lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-ctl bg-white/10 font-display text-base font-semibold">
            GJ
          </span>
          <span className="font-display text-xl font-semibold text-white">Ganga Jamuna Wholesale</span>
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-4xl font-medium leading-[1.1] text-white">
            Stock the shelves,
            <br />
            the usual way.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-gold-tint/80">
            Bulk pricing applied automatically, reorder in a tap, and OTP-verified delivery to your counter.
          </p>
        </div>
        <p className="relative z-10 text-xs text-gold-tint/60">© 2026 Ganga Jamuna Wholesale</p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-gold/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full border border-gold/25"
        />
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-ctl bg-forest font-display text-base font-semibold text-gold-tint">
              GJ
            </span>
            <span className="font-display text-lg font-semibold text-ink">Ganga Jamuna Wholesale</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-2">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
