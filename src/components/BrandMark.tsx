interface ThemedCrestProps {
  width: number
  height: number
  className?: string
}

/** The crest in both theme versions; CSS shows the one that suits the theme, and
    lazy loading means the hidden one is not downloaded. */
function ThemedCrest({ width, height, className = '' }: ThemedCrestProps) {
  return (
    <>
      {(['dark', 'light'] as const).map((theme) => (
        <img
          key={theme}
          className={`${className} brand-crest brand-crest-on-${theme}`.trim()}
          src={`/brand/pyclan-crest-on-${theme}.svg`}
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
  return placement === 'footer'
    ? <ThemedCrest width={129} height={92} />
    : <ThemedCrest className="brand-header-mark" width={85} height={61} />
}

/** The crest beside the home page headline. */
export function BrandCrest() {
  return <ThemedCrest width={144} height={103} />
}
