/* eslint-disable */
// @ts-nocheck
export function Icon({ icon: Glyph, on = false, size = 24, ...rest }: Props) {
  const decorative = rest['aria-label'] === undefined;
  return (
    <Glyph
      size={size}
      weight={on ? 'fill' : 'regular'}
      aria-hidden={decorative ? true : undefined}
      {...rest}
    />
  );
}
