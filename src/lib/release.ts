// Whether a build is the finished course. Only the exact value `true` of the
// build variable RELEASED counts; anything else is a work-in-progress build.

/** True only when `value` is exactly the string `true`. */
export function isReleased(value: string | undefined): boolean {
  return value === 'true'
}
