import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(' '); }

export function Card({ children, className, onClick, label }: { children: ReactNode; className?: string; onClick?: () => void; label?: string }) {
  const cls = cx('rounded-card bg-white dark:bg-night-700/80 shadow-card ring-1 ring-black/5 dark:ring-white/5 p-5', onClick && 'text-left w-full active:scale-[0.985] transition-transform', className);
  return onClick ? <button type="button" aria-label={label} onClick={onClick} className={cls}>{children}</button> : <section aria-label={label} className={cls}>{children}</section>;
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'light';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-electric to-violet text-white shadow-glow',
  secondary: 'bg-night/5 dark:bg-white/10 text-night dark:text-white',
  ghost: 'bg-transparent text-electric dark:text-electric-400',
  danger: 'bg-[#FF3B30] text-white',
  success: 'bg-[#34C759] text-white',
  light: 'bg-white text-night shadow-lg',
};

export function Button({ variant = 'secondary', icon, children, className, size = 'md', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'lg' ? 'h-14 px-6 text-[17px]' : size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4 text-[15px]';
  return (
    <button type="button" {...rest} className={cx('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric', sz, VARIANTS[variant], className)}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 20} />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, active, className, filled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; active?: boolean; filled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={cx('inline-flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-electric',
        active ? 'bg-violet/15 text-violet dark:text-violet-400' : 'bg-night/5 dark:bg-white/10 text-night/80 dark:text-white/85', className)}>
      <Icon name={icon} size={20} filled={filled} />
    </button>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', className ?? 'bg-electric/10 text-electric dark:text-electric-400')}>{children}</span>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between px-1">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-night/50 dark:text-white/50">{children}</h2>
      {action}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-night/5 dark:bg-white/10 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('flex-1 rounded-full px-3 py-1.5 text-sm font-semibold transition', value === o.value ? 'bg-white dark:bg-night-600 shadow text-night dark:text-white' : 'text-night/60 dark:text-white/60')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-sm text-night/55 dark:text-white/55">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
        className={cx('relative h-[31px] w-[51px] shrink-0 rounded-full transition', checked ? 'bg-[#34C759]' : 'bg-night/15 dark:bg-white/20')}>
        <span className={cx('absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-[2px]')} />
      </button>
    </label>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-electric/15 to-violet/20 text-violet"><Icon name={icon} size={30} /></div>
      <p className="text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-night/55 dark:text-white/55">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
