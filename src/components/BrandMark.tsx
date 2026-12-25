interface ThemedImageProps {
  /** File name without the "on-dark" or "on-light" part. */
  name: string
  suffix: string
  width: number
  height: number
}

/** Both theme versions; CSS shows the one that suits the theme, and lazy
    loading means the hidden one is not downloaded. */
function ThemedImage({ name, suffix, width, height }: ThemedImageProps) {
  return (
    <>
      {(['dark', 'light'] as const).map((theme) => (
        <img
          key={theme}
          className={`brand-crest brand-crest-on-${theme}`}
          src={`/brand/${name}-on-${theme}-${suffix}.webp`}
          width={width}
          height={height}
          // Decorative: the link around it carries the accessible name.
          alt=""
          loading="lazy"
          decoding="async"
        />
      ))}
    </>
  )
}

/** The shared crest beside the site wordmark. */
export function BrandMark({ placement = 'header' }: { placement?: 'header' | 'footer' }) {
  const inFooter = placement === 'footer'
  const size = inFooter ? 120 : 60

  return (
    <img
      className={inFooter ? 'brand-crest' : 'brand-header-mark'}
      src="/brand/pyclan-crest-on-dark-240.webp"
      width={size}
      height={size}
      alt=""
      loading={inFooter ? 'lazy' : undefined}
      decoding="async"
    />
  )
}

/** The full crest: snakes, shield and name ribbon. */
export function BrandCrest({ size = 112 }: { size?: number }) {
  return <ThemedImage name="pyclan-crest" suffix="240" width={size} height={size} />
}
