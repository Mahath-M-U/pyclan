interface MarkProps {
  /** Rendered size in CSS pixels. */
  size?: number
}

/** The PyClan Sett, a tartan weave with one coral thread: the mark for small
    sizes. Inline SVG, so it takes the text colour in both themes. */
export function BrandMark({ size = 44 }: MarkProps) {
  return (
    <svg
      className="brand-logo"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      // Decorative: the link around it carries the accessible name.
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M12 4h9v17.5h-9zM12 35.5h9V60h-9zM44 4h9v17.5h-9zM44 35.5h9V52h-9zM28 19.5h9v18h-9zM23.5 8h18v9h-18zM23.5 40h18v9h-18z"
      />
      <path className="brand-thread" d="M6 24h19.5v9H6zM39.5 24H59v9H39.5z" />
    </svg>
  )
}

/** The full crest, for 96px and up. CSS shows the file that suits the theme. */
export function BrandCrest({ size = 112 }: MarkProps) {
  return (
    <>
      {(['dark', 'light'] as const).map((theme) => (
        <img
          key={theme}
          className={`brand-crest brand-crest-on-${theme}`}
          src={`/brand/pyclan-crest-on-${theme}-240.webp`}
          width={size}
          height={size}
          // Decorative: the link around it carries the accessible name.
          alt=""
          loading="lazy"
          decoding="async"
        />
      ))}
    </>
  )
}
