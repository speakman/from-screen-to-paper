import { printXyz, type PaperParams } from '../../print/model'
import { illuminant } from '../paper-does-not-glow/light'

export function highlight(stock: PaperParams, amount: number) {
  return printXyz(stock, [amount, amount, amount], illuminant)
}
