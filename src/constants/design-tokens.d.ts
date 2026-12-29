type ColorName =
  | 'primary'
  | 'on-primary'
  | 'background'
  | 'on-background'
  | 'surface'
  | 'on-surface'
  | 'surface-muted'
  | 'on-surface-muted'
  | 'olive-accent'
  | 'olive-tint'
  | 'on-olive-tint'
  | 'secondary-text'
  | 'border'
  | 'success'
  | 'on-success'
  | 'error'
  | 'on-error'
  | 'error-tint'
  | 'on-error-tint'
  | 'pending-tint'
  | 'on-pending-tint';

export declare const colors: Record<ColorName, string>;
export declare const spacing: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'page-x', number>;
export declare const radius: Record<'sm' | 'DEFAULT' | 'md' | 'lg' | 'xl' | 'full', number>;
export declare const fontFamily: Record<
  'manrope-semibold' | 'manrope-bold' | 'inter' | 'inter-medium' | 'inter-semibold',
  string
>;
export declare const fontSize: Record<string, [number, number, number]>;
