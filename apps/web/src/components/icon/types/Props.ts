/* eslint-disable */
// @ts-nocheck
interface Props extends Omit<IconProps, 'size' | 'weight'> {
  icon: PhosphorIcon;
  /** Fill weight is for the active or on state only (docs/01). */
  on?: boolean;
  size?: number;
}
