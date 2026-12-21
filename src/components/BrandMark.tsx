interface BrandMarkProps {
  /** Rendered size in CSS pixels; the files are 2x for sharp high-DPI screens. */
  size?: number
  /** "small" is the 96px file for the masthead, "large" the 240px file for the footer.
      Both are the complete crest, never cropped, so nothing is cut off. */
  variant?: 'small' | 'large'
}

const SOURCES = {
  small: '/brand/pyclan-logo-96.png',
  large: '/brand/pyclan-crest-240.png',
}

export function BrandMark({ size = 44, variant = 'small' }: BrandMarkProps) {
  return (
    <img
      className="brand-logo"
      src={SOURCES[variant]}
      width={size}
      height={size}
      // Decorative: the link around it carries the accessible name.
      alt=""
      decoding="async"
    />
  )
}
