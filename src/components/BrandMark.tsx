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

/** The compact crest for the masthead: no ribbon, because the name is beside
    it, and no fine detail that would blur at this size. */
export function BrandMark() {
  return <ThemedImage name="pyclan-crest-compact" suffix="144" width={65} height={46} />
}

/** The full crest, for 96px and up. */
export function BrandCrest({ size = 112 }: { size?: number }) {
  return <ThemedImage name="pyclan-crest" suffix="240" width={size} height={size} />
}
