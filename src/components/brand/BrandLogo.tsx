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
          'relative shrink-0 overflow-hidden rounded-lg bg-white shadow-md shadow-brand-navy/20',
          MARK_SIZES[size]
        )}
      >
        <img
          src="/images/logo-gestion-suivis.png"
          alt=""
          aria-hidden="true"
          className="absolute left-[-50%] top-0 h-[200%] w-[200%] max-w-none object-cover object-top"
        />
      </div>

      {showText && (
        <span
          className={cn(
            'font-bold tracking-tight',
            TEXT_SIZES[size],
            variant === 'onDark' ? 'text-white' : 'text-brand-navy dark:text-white'
          )}
        >
          ALTIORA
          <span
            className={
              variant === 'onDark'
                ? 'text-brand-gold-light'
                : 'text-brand-gold-text dark:text-brand-gold-light'
            }
          >
            -PREST
          </span>
        </span>
      )}
    </div>
  );
}

export { APP_NAME };
