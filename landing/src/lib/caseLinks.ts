// The address of a case study ("#case/<slug>"). Kept apart from the case
// studies themselves (src/caseStudies.ts) so that linking to one does not
// load them all: they arrive with the reader, in their own script.

/** The address that opens a case study over the page. */
export const caseHref = (slug: string) => `#case/${slug}`;
/** The case study an address asks for, or ''. */
export const caseSlugIn = (hash: string) => (hash.startsWith('#case/') ? decodeURIComponent(hash.slice(6)) : '');
