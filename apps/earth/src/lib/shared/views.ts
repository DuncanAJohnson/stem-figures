// A generator's views: the different pictures it draws (Seasons draws the
// orbit from the side, from above, or one Earth up close). The view is the
// first choice, shown as picture buttons; the settings panel then shows only
// the settings that view uses, and the starting points are grouped by view.
//
//   const VIEWS = defineViews({
//     orbit: { name: 'Around the Sun', what: 'Earth at 4 or 8 places on its orbit' },
//     above: { name: 'From above', what: 'The orbit seen from above the North Pole' },
//   }, { positions: ['orbit', 'above'] })
//   VIEWS.field             a settings field for the view, starting on the first one
//   VIEWS.shows(view, key)  does this setting belong in the panel for this view?

import { choice } from '$shared/settings'

export interface ViewInfo {
  /** The button's name, two or three words. */
  name: string
  /** One line on what the view is for, under the name. */
  what: string
}

export function defineViews<const V extends string, K extends string>(
  views: Record<V, ViewInfo>,
  /** The settings that only some views use, and which. A setting not listed is in every view. */
  shownIn: Partial<Record<K, readonly NoInfer<V>[]>> = {},
) {
  const ids = Object.keys(views) as V[]
  return {
    ids,
    views,
    list: ids.map((id) => ({ id, ...views[id] })),
    field: choice(ids, ids[0]),
    shows: (view: V, key: string) => {
      const only = (shownIn as Record<string, readonly V[] | undefined>)[key]
      return !only || only.includes(view)
    },
    /** Names of the views a setting appears in, for the About text. */
    shownInNames: (key: string) => ((shownIn as Record<string, readonly V[] | undefined>)[key] ?? ids).map((id) => views[id].name),
  }
}

export type Views<V extends string, K extends string> = ReturnType<typeof defineViews<V, K>>
