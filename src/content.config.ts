import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import {
  bilingual,
  checklistSchema,
  editorsSchema,
  factSchema,
  moduleSchema,
  photoSchema,
  stepSchema,
  symptomSchema,
  termSchema,
} from './content/schemas'

// The real site reads `src/content`; the fixture site sets CONTENT_ROOT to its
// own folder. Interface strings always come from `src/content/ui.yaml`.
const root = process.env.CONTENT_ROOT ?? 'src/content'

const folder = (name: string) => glob({ base: `${root}/${name}`, pattern: '*.yaml' })

export const collections = {
  modules: defineCollection({ loader: folder('modules'), schema: moduleSchema }),
  steps: defineCollection({ loader: folder('steps'), schema: stepSchema }),
  terms: defineCollection({ loader: folder('terms'), schema: termSchema }),
  symptoms: defineCollection({ loader: folder('symptoms'), schema: symptomSchema }),
  photos: defineCollection({ loader: folder('photos'), schema: photoSchema }),
  facts: defineCollection({ loader: folder('facts'), schema: factSchema }),
  checklists: defineCollection({ loader: folder('checklists'), schema: checklistSchema }),
  // One entry, `table`: the whole menu table of the editors.
  editors: defineCollection({ loader: folder('editors'), schema: editorsSchema }),
  // Each top-level key of the file is one entry.
  ui: defineCollection({ loader: file('src/content/ui.yaml'), schema: bilingual }),
}
