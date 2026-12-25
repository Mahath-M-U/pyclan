/** The address of a lesson, as in ../course.ts, for lists that are worked out at build time. */
export const lessonHref = (l: { id: string; module: string }) => `/learning-path/${l.module}/${l.id.replace('/', '-')}`
