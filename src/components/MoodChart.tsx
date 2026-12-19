import { formatShortDate } from '../utils/date';

/** Évolution collective du Mood Meter (moyenne par réunion). */
export function MoodChart({ series }: { series: { date: string; average: number; count: number }[] }) {
  if (series.length === 0) return <p className="py-6 text-center text-sm text-night/55 dark:text-white/55">Aucune mesure enregistrée pour l’instant.</p>;
  const data = series.slice(-16);
  const W = 320, H = 150, px = 24, py = 16;
  const x = (i: number) => (data.length === 1 ? W / 2 : px + (i * (W - 2 * px)) / (data.length - 1));
  const y = (v: number) => H - py - ((v - 1) / 4) * (H - 2 * py);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.average).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${H - py} L${x(0)},${H - py} Z`;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Évolution du Mood Meter sur ${data.length} réunions`}>
        <defs>
          <linearGradient id="mcArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7856FF" stopOpacity="0.35" /><stop offset="1" stopColor="#3478F6" stopOpacity="0" /></linearGradient>
          <linearGradient id="mcLine" x1="0" x2="1"><stop offset="0" stopColor="#3478F6" /><stop offset="1" stopColor="#7856FF" /></linearGradient>
        </defs>
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={px} x2={W - px} y1={y(v)} y2={y(v)} className="stroke-night/10 dark:stroke-white/10" strokeDasharray="3 4" />
            <text x={4} y={y(v) + 4} className="fill-night/40 dark:fill-white/40" fontSize="10">{v}</text>
          </g>
        ))}
        <path d={area} fill="url(#mcArea)" />
        <path d={line} fill="none" stroke="url(#mcLine)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => <circle key={d.date} cx={x(i)} cy={y(d.average)} r="4" fill="#fff" stroke="#7856FF" strokeWidth="2.5" />)}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-night/45 dark:text-white/45">
        <span>{formatShortDate(data[0].date)}</span><span>Dernière : {data[data.length - 1].average.toFixed(1)} / 5</span>
      </figcaption>
    </figure>
  );
}
