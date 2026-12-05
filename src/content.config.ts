import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const biblioteka = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/biblioteka' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    /** Provenance codes from the Knowledge Base (P, E, B, K, A, T). */
    sources: z.array(z.string()),
    /** course: developed in the notes; supplementary: [A/T]; mixed: both, marked in the text. */
    provenance: z.enum(['kurs', 'plotesuese', 'perzier']),
    algorithms: z.array(z.string()).default([]),
    group: z.enum(['Bazat matematikore', 'Teknikat e skemave', 'Analiza dhe metoda']),
  }),
});

export const collections = { biblioteka };
