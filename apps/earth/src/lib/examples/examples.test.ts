// Every example draws exactly the figure its settings say (see details.server.ts).
import { describe, expect, it } from 'vitest'
import { EXAMPLES } from './examples'
import { exampleDetails } from './details.server'

describe('examples', () => {
  it('have unique slugs', () => {
    expect(new Set(EXAMPLES.map((e) => e.path)).size).toBe(EXAMPLES.length)
  })
  for (const e of EXAMPLES) {
    it(`${e.path} keeps every setting as written`, () => {
      expect(() => exampleDetails(e)).not.toThrow()
    })
  }
})
