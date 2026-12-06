import { useMemo } from 'react';
import { useT } from '../i18n';

export type SliderProps = {
  id: string;
  label: string;
  value: string | [string, string];
  set: (v: string | [string, string]) => void;
  min?: number;
  max?: number;
  step?: number;
  range?: boolean;
  marks?: boolean;
  color?: string;
  prefix?: string;
  suffix?: string;
  readOnly?: boolean;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Single or dual-handle range slider with tone color, value pill, and optional marks. */
export function Slider({
  id,
  label,
  value,
  set,
  min = 0,
  max = 100,
  step = 1,
  range = false,
  marks = false,
  color = 'primary',
  prefix,
  suffix,
  readOnly,
  invalid,
  describedBy,
  labelledBy,
}: SliderProps) {
  const t = useT();
  const safeMax = max > min ? max : min + 1;
  const span = safeMax - min;

  const num = (raw: unknown, fallback: number) => {
    const n = Number(raw);
    return raw !== '' && raw !== undefined && raw !== null && Number.isFinite(n) ? clamp(n, min, safeMax) : fallback;
  };

  const singleVal = num(Array.isArray(value) ? value[0] : value, min);
  const pair: [number, number] = Array.isArray(value)
    ? [num(value[0], min), num(value[1], safeMax)]
    : [min, safeMax];
  const lo = Math.min(pair[0], pair[1]);
  const hi = Math.max(pair[0], pair[1]);

  const startPct = range ? ((lo - min) / span) * 100 : 0;
  const endPct = range ? ((hi - min) / span) * 100 : ((singleVal - min) / span) * 100;

  const formatVal = (n: number) => `${prefix ?? ''}${n}${suffix ?? ''}`;

  const valueWidth = Math.max(formatVal(min).length, formatVal(safeMax).length);

  const ticks = useMemo(() => {
    if (!marks) return [];
    const steps = span / (step > 0 ? step : 1);
    const count = steps <= 10 && Number.isInteger(steps) ? steps : 4;
    return Array.from({ length: count + 1 }, (_, i) => {
      const val = Number((min + (span * i) / count).toFixed(4));
      return { val, pct: (i / count) * 100 };
    });
  }, [marks, min, span, step]);

  return (
    <div
      data-lk="slider"
      data-range={range || undefined}
      data-color={color}
      className={`slider-field tone-${color} space-y-2`}
      role={range ? 'group' : undefined}
      aria-labelledby={range ? labelledBy : undefined}
      aria-describedby={range ? describedBy : undefined}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="slider-track relative flex h-6 items-center">
            <div className="slider-rail" aria-hidden="true">
              <div
                className="slider-fill"
                style={{ insetInlineStart: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }}
              />
            </div>
            {range ? (
              <>
                <input
                  id={id}
                  type="range"
                  className="slider-input slider-dual"
                  style={{ zIndex: lo > min + span / 2 ? 4 : 3 }}
                  min={min}
                  max={safeMax}
                  step={step}
                  value={lo}
                  disabled={readOnly}
                  aria-label={`${label} (${t('form.sliderMin')})`}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    const next = Math.min(Number(e.target.value), hi);
                    set([String(next), String(hi)]);
                  }}
                />
                <input
                  type="range"
                  className="slider-input slider-dual"
                  style={{ zIndex: 3 }}
                  min={min}
                  max={safeMax}
                  step={step}
                  value={hi}
                  disabled={readOnly}
                  aria-label={`${label} (${t('form.sliderMax')})`}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  onChange={(e) => {
                    const next = Math.max(Number(e.target.value), lo);
                    set([String(lo), String(next)]);
                  }}
                />
              </>
            ) : (
              <input
                id={id}
                type="range"
                className="slider-input"
                min={min}
                max={safeMax}
                step={step}
                value={singleVal}
                disabled={readOnly}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                onChange={(e) => set(e.target.value)}
              />
            )}
          </div>
          {marks && ticks.length > 0 && (
            <div className="slider-marks relative h-4 select-none overflow-hidden" aria-hidden="true">
              {ticks.map((tk, i) => {
                const posClass = i === 0
                  ? 'translate-x-0 rtl:-translate-x-0'
                  : i === ticks.length - 1
                    ? '-translate-x-full rtl:translate-x-full'
                    : '-translate-x-1/2 rtl:translate-x-1/2';
                const leftExpr = i === 0 || i === ticks.length - 1
                  ? `${tk.pct}%`
                  : `calc((100% - 1.1rem) * ${Number((tk.pct / 100).toFixed(6))} + 0.55rem)`;
                return (
                  <span
                    key={tk.val}
                    className={`muted absolute text-[11px] leading-none tabular-nums ${posClass}`}
                    style={{ insetInlineStart: leftExpr }}
                  >
                    {tk.val}
                  </span>
                );
              })}
            </div>
          )}
        </div>
        <output
          data-lk="slider-value"
          htmlFor={id}
          style={{ minWidth: `calc(${range ? valueWidth * 2 + 3 : valueWidth}ch + 1rem + 2px)` }}
          className={`badge tone-${color} mt-0.5 shrink-0 px-2 py-0.5 text-center font-mono text-xs tabular-nums`}
        >
          {range ? `${formatVal(lo)} – ${formatVal(hi)}` : formatVal(singleVal)}
        </output>
      </div>
    </div>
  );
}
