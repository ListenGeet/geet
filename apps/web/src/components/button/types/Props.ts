/* eslint-disable */
// @ts-nocheck
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  small?: boolean;
  /** Destructive only: the filled version for confirm dialogs. */
  confirm?: boolean;
  /** Replaces the label with the equalizer and locks the width (docs/03). */
  loading?: boolean;
}
