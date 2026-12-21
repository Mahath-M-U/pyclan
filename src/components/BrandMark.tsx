interface BrandMarkProps {
  /** Rendered size in CSS pixels; the files are 2x for sharp high-DPI screens. */
  size?: number
  /** "emblem" is the snakes and Python mark only, which reads at small sizes.
      "crest" is the full logo with its PY CLAN banner. */
  variant?: 'emblem' | 'crest'
}

const SOURCES = {
  emblem: '/brand/pyclan-emblem-96.png',
  crest: '/brand/pyclan-crest-240.png',
}

export function BrandMark({ size = 40, variant = 'emblem' }: BrandMarkProps) {
  return (
    <img
      className={`brand-logo brand-logo-${variant}`}
      src={SOURCES[variant]}
      width={size}
      height={size}
      // Decorative: the link around it carries the accessible name.
      alt=""
      decoding="async"
    />
  )
}
