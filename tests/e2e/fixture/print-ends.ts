// Writes, as JSON, the linear sRGB that the print model gives for each paper's
// bare white and full black under the reference light, at the level given as
// the first argument, with the eye adapted as the second argument says
// (`lamp`, `screen` or `paper`; `lamp` when it is left out). Run with tsx: the
// Playwright loader cannot import the model's JSON parameter files.
import { printToDisplay, type Adaptation } from '../../../src/colour/display'
import { lightWhite, referenceLight } from '../../../src/colour/spectral'
import { paper, paperBlack, paperWhite, PAPER_IDS } from '../../../src/print/model'

const level = Number(process.argv[2])
const adaptation = (process.argv[3] ?? 'lamp') as Adaptation
const light = referenceLight()
const ends = Object.fromEntries(
  PAPER_IDS.map((id) => {
    const white = paperWhite(paper(id), light)
    const black = paperBlack(paper(id), light)
    const view = { adaptation, level }
    return [id, { white: printToDisplay(white, lightWhite(light), white, view), black: printToDisplay(black, lightWhite(light), white, view) }]
  }),
)
process.stdout.write(JSON.stringify(ends))
