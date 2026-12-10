import type { Locale } from '@/config/site';
import type { ScreenerFile } from '@/lib/types';
import Gauge from './Gauge';

export default function RiskRadar({ risk, locale }: { risk: ScreenerFile['risk']; locale: Locale }) {
  const stateLabel =
    risk.state === 'low'
      ? locale === 'zh'
        ? '低风险'
        : 'Low risk'
      : risk.state === 'high'
        ? locale === 'zh'
          ? '高风险'
          : 'High risk'
        : locale === 'zh'
          ? '中性'
          : 'Neutral';
  const tone = risk.state === 'low' ? 'text-emerald-300' : risk.state === 'high' ? 'text-rose-300' : 'text-amber-300';

  return (
    <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
      <div className="flex flex-col items-center justify-center">
        <Gauge value={risk.score} label={locale === 'zh' ? '风险分' : 'RISK'} />
        <div className={`mt-1 text-[11px] font-medium ${tone}`}>{stateLabel}</div>
      </div>
      <div className="space-y-3">
        {risk.rows.map((r) => (
          <div key={r.key}>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">{locale === 'zh' ? r.labelZh : r.label}</span>
              <span className="tabular font-mono text-zinc-300">{r.value}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div
                className={`h-full rounded-full ${r.value < 35 ? 'bg-emerald-400' : r.value < 60 ? 'bg-amber-400' : 'bg-rose-400'}`}
                style={{ width: `${Math.min(100, r.value)}%` }}
              />
            </div>
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5">
            <div className="text-[10px] text-zinc-500">{locale === 'zh' ? '建议权益仓位' : 'Suggested equity'}</div>
            <div className="tabular mt-0.5 font-mono text-[20px] font-medium text-emerald-300">{risk.suggestedEquity}%</div>
          </div>
          <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5">
            <div className="text-[10px] text-zinc-500">{locale === 'zh' ? '最大回调风险' : 'Max drawdown risk'}</div>
            <div className="tabular mt-0.5 font-mono text-[20px] font-medium text-amber-300">−{risk.maxDrawdown}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
