// The order of the course: modules by their `order`, steps by theirs within a
// module. Previous and Next, the module map and the step numbers all follow it.
import type { z } from 'astro/zod'
import type { Bilingual, moduleSchema, stepSchema, symptomSchema } from '../content/schemas'

export type ModuleEntry = { id: string } & z.infer<typeof moduleSchema>
export type StepEntry = { id: string } & z.infer<typeof stepSchema>
export type SymptomEntry = { id: string } & z.infer<typeof symptomSchema>

/** A step's place in the course. `number` is `<module order>.<step order>`, '' for the start step. */
export interface StepRef {
  id: string
  module: string
  number: string
  title: Bilingual
}

/** The module's label in the course, such as `A1`; '' for the start module. */
export function moduleNumber(module: Pick<ModuleEntry, 'part' | 'order'>): string {
  return module.part === 'start' ? '' : `${module.part}${module.order}`
}

/** Every step in course order. Throws on a step whose module does not exist. */
export function orderedSteps(modules: ModuleEntry[], steps: StepEntry[]): StepRef[] {
  const byId = new Map(modules.map((module) => [module.id, module]))
  for (const step of steps) {
    if (!byId.has(step.module)) throw new Error(`Step "${step.id}" names an unknown module "${step.module}"`)
  }
  const moduleOf = (step: StepEntry) => byId.get(step.module)!
  return [...steps]
    .sort((a, b) => moduleOf(a).order - moduleOf(b).order || a.order - b.order)
    .map((step) => {
      const module = moduleOf(step)
      return {
        id: step.id,
        module: step.module,
        number: module.part === 'start' ? '' : `${module.order}.${step.order}`,
        title: step.title,
      }
    })
}

/** The steps before and after `id` in `ordered`; either is missing at the ends. */
export function neighbours(ordered: StepRef[], id: string): { previous?: StepRef; next?: StepRef } {
  const index = ordered.findIndex((step) => step.id === id)
  if (index === -1) return {}
  return { previous: ordered[index - 1], next: ordered[index + 1] }
}

/** The step ids a symptom leads through: every cause's steps in order, each once. */
export function symptomPath(symptom: Pick<SymptomEntry, 'causes'>): string[] {
  return [...new Set(symptom.causes.flatMap((cause) => cause.steps))]
}
