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

/** The small crest beside the masthead wordmark. */
export function BrandMark() {
  return <img className="brand-crest" src="/brand/pyclan-header-crest.png" width={40} height={40} alt="" decoding="async" />
}

/** The full crest: snakes, shield and name ribbon. */
export function BrandCrest({ size = 112 }: { size?: number }) {
  return <ThemedImage name="pyclan-crest" suffix="240" width={size} height={size} />
}
