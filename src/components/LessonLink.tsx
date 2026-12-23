import { ArrowRight, BookOpen } from 'lucide-react'

/** From a page that explains something in full to its lesson, which takes it step by step and keeps the reader's progress. */
export const LessonLink = ({ href }: { href: string }) => (
  <p className="lesson-link">
    <a href={href}>
      <BookOpen size={15} aria-hidden="true" /> Learn it step by step <ArrowRight size={15} aria-hidden="true" />
    </a>
  </p>
)
