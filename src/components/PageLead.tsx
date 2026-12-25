/** The short answer under a page's heading: 40 to 60 words on what the page is about. The build checks the length and that it follows the heading. */
export function PageLead({ children, className = 'page-lead' }: { children: string; className?: string }) {
  return (
    <p className={className} data-lead="">
      {children}
    </p>
  )
}
