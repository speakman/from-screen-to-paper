// How a photograph printed on a paper is put on the screen, shared by every
// demonstration that shows a simulated print: the level to show it at, from the
// stored paper test, and the pixel map from the photograph's colours to the
// print's colours on the screen, under the reference light, with the eye
// adapted to the lamp.
import { levelFromPaperTest, printToDisplay } from '../colour/display'
import type { Mat3, Vec3 } from '../colour/spaces'
import { lightWhite, referenceLight } from '../colour/spectral'
import type { PaperTest } from '../lib/store'
import { paper, paperWhite, type PaperId } from '../print/model'
import { printTable, sampleTable } from '../print/table'
import type { PixelMap } from '../ui/photo'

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

const toScreenAtLevelOne = new Map<PaperId, Mat3>()

/**
 * The matrix from a print colour's XYZ to linear screen sRGB at level 1, with
 * the eye adapted to the reference light. `printToDisplay` is linear in the
 * colour, so its columns are what it gives for the three unit vectors.
 */
function toScreenMatrix(paperId: PaperId): Mat3 {
  let m = toScreenAtLevelOne.get(paperId)
  if (!m) {
    const light = referenceLight()
    const lamp = lightWhite(light)
    const white = paperWhite(paper(paperId), light)
    const columns = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((unit) =>
      printToDisplay(unit, lamp, white, { adaptation: 'lamp', level: 1 }),
    )
    m = [0, 1, 2].flatMap((row) => columns.map((column) => column[row]!)) as Mat3
    toScreenAtLevelOne.set(paperId, m)
  }
  return m
}

/** A pixel of the photograph as printed on `paperId` with the relative intent, under the reference light, at `level`. */
export function printMap(paperId: PaperId, level: number): PixelMap {
  const table = printTable(paperId, 'relative')
  const m = toScreenMatrix(paperId).map((v) => v * level)
  const xyz: Vec3 = [0, 0, 0]
  return (r, g, b, out) => {
    sampleTable(table, r, g, b, xyz)
    const [x, y, z] = xyz
    out[0] = m[0]! * x + m[1]! * y + m[2]! * z
    out[1] = m[3]! * x + m[4]! * y + m[5]! * z
    out[2] = m[6]! * x + m[7]! * y + m[8]! * z
  }
}
