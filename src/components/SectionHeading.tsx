import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function SectionHeading({
  title,
  sub,
  action,
  eyebrow,
  className = '',
}: {
  title: string;
  sub?: string;
  action?: { href: string; label: string };
  eyebrow?: string;
  className?: string;
}) {
  return (
    <div className={`mb-5 flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div>
        {eyebrow && (
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400/80">
            <span className="h-px w-5 bg-emerald-500/60" />
            {eyebrow}
          </div>
        )}
        <h2 className="text-[19px] font-semibold tracking-tight text-zinc-100 sm:text-[21px]">{title}</h2>
        {sub && <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-zinc-500">{sub}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 text-[11.5px] font-medium text-zinc-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
        >
          {action.label}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
