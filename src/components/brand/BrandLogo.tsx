import { cn } from '../../utils/cn';
import { APP_NAME } from '../../constants/brand';

export type BrandLogoVariant = 'onDark' | 'onLight';
export type BrandLogoSize = 'sm' | 'md' | 'lg';

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  showText?: boolean;
  className?: string;
}

const MARK_SIZES: Record<BrandLogoSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

const ICON_SIZES: Record<BrandLogoSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-[18px] w-[18px]',
  lg: 'h-5 w-5',
};

const TEXT_SIZES: Record<BrandLogoSize, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
};

export function BrandLogo({
  variant = 'onDark',
  size = 'md',
  showText = true,
  className,
}: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-600 shadow-lg shadow-indigo-500/30',
          MARK_SIZES[size]
        )}
      >
        <svg
          className={ICON_SIZES[size]}
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4.5 19.5 12 4.5l7.5 15" />
          <path d="M8 14h8" />
          <circle cx="12" cy="19.5" r="1" fill="white" stroke="none" />
        </svg>
      </div>

      {showText && (
        <span
          className={cn(
            'font-bold tracking-tight',
            TEXT_SIZES[size],
            variant === 'onDark' ? 'text-white' : 'text-slate-900 dark:text-white'
          )}
        >
          ALTIORA
          <span className={variant === 'onDark' ? 'text-indigo-300' : 'text-indigo-600 dark:text-indigo-400'}>
            -PREST
          </span>
        </span>
      )}
    </div>
  );
}

export { APP_NAME };
