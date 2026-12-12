import type { DemoEnv } from './types'

/** Guard a callback invoked outside the host's own control handlers. */
export function guardCallback<Args extends unknown[]>(
  env: Pick<DemoEnv, 'signal' | 'fail'>,
  callback: (...args: Args) => void,
): (...args: Args) => void {
  return (...args) => {
    if (env.signal.aborted) return
    try {
      callback(...args)
    } catch (error) {
      env.fail(error)
    }
  }
}
