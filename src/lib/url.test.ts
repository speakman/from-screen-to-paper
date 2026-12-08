import { describe, expect, it } from 'vitest'
import { asset, href } from './url'

describe('href', () => {
  it('prefixes the base path', () => {
    expect(href('/')).toBe('/from-screen-to-paper/')
    expect(href('/step/paper-test/')).toBe('/from-screen-to-paper/step/paper-test/')
  })

  it('rejects a path without a leading or trailing slash', () => {
    expect(() => href('step/paper-test/')).toThrow()
    expect(() => href('/step/paper-test')).toThrow()
  })

  it('takes a query appended to its result', () => {
    expect(href('/step/paper-test/') + '?via=too-dark').toBe(
      '/from-screen-to-paper/step/paper-test/?via=too-dark',
    )
  })
})

describe('asset', () => {
  it('prefixes the base path', () => {
    expect(asset('/photos/a.jpg')).toBe('/from-screen-to-paper/photos/a.jpg')
  })

  it('rejects a path without a leading slash', () => {
    expect(() => asset('photos/a.jpg')).toThrow()
  })
})
