// Writes, as JSON, the linear sRGB that the print model gives for each paper's
// bare white and full black under the reference light, with the eye adapted to
// the lamp, at the level given as the first argument. Run with tsx: the
// Playwright loader cannot import the model's JSON parameter files.
import { printToDisplay } from '../../../src/colour/display'
import { lightWhite, referenceLight } from '../../../src/colour/spectral'
import { paper, paperBlack, paperWhite, PAPER_IDS } from '../../../src/print/model'

const level = Number(process.argv[2])
const light = referenceLight()
const ends = Object.fromEntries(
  PAPER_IDS.map((id) => {
    const white = paperWhite(paper(id), light)
    const black = paperBlack(paper(id), light)
    const view = { adaptation: 'lamp', level } as const
    return [id, { white: printToDisplay(white, lightWhite(light), white, view), black: printToDisplay(black, lightWhite(light), white, view) }]
  }),
)
process.stdout.write(JSON.stringify(ends))
