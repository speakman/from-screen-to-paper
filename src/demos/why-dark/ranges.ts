export interface RangeValues {
  baseDark: number
  baseLight: number
  screenFactor: number
  roomFactor: number
  matteDark: number
}

export interface RangeSwitches {
  bright: boolean
  dim: boolean
  matte: boolean
}

export function rangeEnds(values: RangeValues, switches: RangeSwitches): { screen: [number, number]; print: [number, number] } {
  const { baseDark, baseLight, screenFactor, roomFactor, matteDark } = values
  const room = switches.dim ? roomFactor : 1
  return {
    screen: [baseDark, baseLight * (switches.bright ? screenFactor : 1)],
    print: [(switches.matte ? matteDark : baseDark) * room, baseLight * room],
  }
}
