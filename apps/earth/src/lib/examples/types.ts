// What an example figure is: one generator's settings, with the words a
// teacher would search for it by. Earth Science Figures has none yet; when a
// generator gets examples, add its settings type to SettingsById (as a type
// import, so the gallery doesn't pull in every generator) and bring back the
// example pages route from Biology Figures.

/** Each generator's settings, by generator id. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface SettingsById {}

export type ExampleGeneratorId = keyof SettingsById & string

/** One example as written in ./examples.ts. */
export interface ExampleSpec {
  /** the page's and the image's name, in keywords */
  slug: string
  /** the page's heading, as a teacher would search for it */
  title: string
  /** the image's alt text: what it shows, labels included */
  alt: string
  /** two to four sentences saying exactly what the figure shows */
  caption: string
  /** the settings that differ from the generator's defaults */
  settings: Record<string, unknown>
}

/** An example with where it lives. */
export interface Example extends Omit<ExampleSpec, 'settings'> {
  generator: string
  settings: Record<string, unknown>
  /** the example's page, e.g. "/station-model/examples/<slug>" */
  path: string
  /** the image, in static/, e.g. "/examples/station-model/<slug>.png" */
  image: string
  /** the image's size in pixels (0 until it has been snapshotted) */
  width: number
  height: number
}
