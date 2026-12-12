// How a photograph printed on a paper is put on the screen, shared by every
// demonstration that shows a simulated print: the level to show it at, from the
// stored paper test, and the pixel map from the photograph's colours to the
// print's colours on the screen, under the reference light, with the eye
// adapted to the lamp unless another adaptation is asked for.
import { levelFromPaperTest, printToDisplay, type Adaptation } from '../colour/display'
import type { Mat3, Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import type { PaperTest } from '../lib/store'
import { paper, paperWhite, type IntentId, type PaperId } from '../print/model'
import { lampWhite } from '../print/patches'
import { printTable, sampleTable } from '../print/table'
import type { PixelMap } from '../ui/photo'
import type { DemoEnv } from './types'

/** Level and explanatory notes for a drawn print patch under the reference light. */
export function patchView(env: DemoEnv, controls: HTMLElement) {
  const stored = env.store.get().paperTest
  const assumed = env.note(() => env.shared('print.assumed'), {
    href: env.stepHref('paper-test'),
    label: () => env.shared('paper-test.link'),
  })
  const lower = env.note(() => env.shared('print.lower-bound'))
  controls.append(assumed.el, lower.el)
  return (white: Vec3): number => {
    const view = levelFromPaperTest(stored, {
      lampWhite,
      paperWhite: white,
      adaptation: 'lamp',
    })
    assumed.el.hidden = !view.assumed
    lower.el.hidden = !view.lowerBound
    return view.level
  }
}

/**
 * The level to show the print on `paperId` at: the paper test's, the assumed
 * one, or for paper brighter than the screen the brightest at which the
 * paper's white fits the screen; times two to the power of `stops`.
 */
export function viewLevel(
  stored: PaperTest | undefined,
  stops: number,
  paperId: PaperId,
): { level: number; assumed: boolean; lowerBound: boolean } {
  const light = referenceLight()
  const view = levelFromPaperTest(stored, {
    lampWhite: lightWhite(light),
    paperWhite: paperWhite(paper(paperId), light),
    adaptation: 'lamp',
  })
  return { ...view, level: view.level * 2 ** stops }
}

const toScreenAtLevelOne = new Map<string, Mat3>()

/**
 * The matrix from a print colour's XYZ to linear screen sRGB at level 1, under
 * the reference light, with the eye's `adaptation`. `printToDisplay` is linear
 * in the colour, so its columns are what it gives for the three unit vectors.
 */
function toScreenMatrix(paperId: PaperId, adaptation: Adaptation): Mat3 {
  const key = `${paperId}/${adaptation}`
  let m = toScreenAtLevelOne.get(key)
  if (!m) {
    const light = referenceLight()
    const lamp = lightWhite(light)
    const white = paperWhite(paper(paperId), light)
    const columns = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((unit) =>
      printToDisplay(unit, lamp, white, { adaptation, level: 1 }),
    )
    m = [0, 1, 2].flatMap((row) => columns.map((column) => column[row]!)) as Mat3
    toScreenAtLevelOne.set(key, m)
  }
  return m
}

/**
 * A pixel of the photograph as printed on `paperId` with `intent`, under the
 * reference light, at `level`, seen with the eye's `adaptation`.
 */
export function printMap(paperId: PaperId, level: number, intent: IntentId = 'relative', adaptation: Adaptation = 'lamp'): PixelMap {
  const table = printTable(paperId, intent)
  const m = toScreenMatrix(paperId, adaptation).map((v) => v * level)
  const xyz: Vec3 = [0, 0, 0]
  return (r, g, b, out) => {
    sampleTable(table, r, g, b, xyz)
    const [x, y, z] = xyz
    out[0] = m[0]! * x + m[1]! * y + m[2]! * z
    out[1] = m[3]! * x + m[4]! * y + m[5]! * z
    out[2] = m[6]! * x + m[7]! * y + m[8]! * z
  }
}
