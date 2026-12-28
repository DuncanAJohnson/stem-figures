// Every generator on the site. Their names, addresses and search words are
// in the STEM Figures catalog ($shared/catalog), with every other site's;
// here each gets the component drawing its directory preview. Page titles,
// the sitemap and the top bar read GENERATORS.
//
// The Coil and Magnet generator (coil-and-magnet/) is switched off for now:
// it has no catalog entry, preview here or page. Restore all three to bring
// it back.

import type { Component } from 'svelte'
import { generatorsOn, matches } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import CircularMotionPreview from './circular-motion/Preview.svelte'
import CircuitDiagramPreview from './circuit-diagram/Preview.svelte'
import FieldsPreview from './fields/Preview.svelte'
import FreeBodyPreview from './free-body-diagram/Preview.svelte'
import InclinedPlanePreview from './inclined-plane/Preview.svelte'
import LeverPreview from './lever/Preview.svelte'
import LengthReadingPreview from './length-reading/Preview.svelte'
import MagneticForcePreview from './magnetic-force/Preview.svelte'
import MotionGraphsPreview from './motion-graphs/Preview.svelte'
import MotionMapPreview from './motion-map/Preview.svelte'
import PendulumPreview from './pendulum/Preview.svelte'
import StartFromGraph from './motion-map/StartFromGraph.svelte'
import ProjectileMotionPreview from './projectile-motion/Preview.svelte'
import PulleyPreview from './pulley/Preview.svelte'
import RayDiagramPreview from './ray-diagram/Preview.svelte'
import RollerCoasterPreview from './roller-coaster/Preview.svelte'
import SpringScalePreview from './spring-scale/Preview.svelte'
import SpringPreview from './spring/Preview.svelte'
import TorquePreview from './torque/Preview.svelte'
import VectorDiagramPreview from './vector-diagram/Preview.svelte'
import WavePreview from './waves/Preview.svelte'

/** Each generator's directory preview, by id. */
export const PREVIEWS: Record<string, Component> = {
  'free-body-diagram': FreeBodyPreview,
  'vector-diagram': VectorDiagramPreview,
  'inclined-plane': InclinedPlanePreview,
  'pulley': PulleyPreview,
  'projectile-motion': ProjectileMotionPreview,
  'motion-graphs': MotionGraphsPreview,
  'motion-map': MotionMapPreview,
  'spring-scale': SpringScalePreview,
  'length-reading': LengthReadingPreview,
  'waves': WavePreview,
  'circuit-diagram': CircuitDiagramPreview,
  'ray-diagram': RayDiagramPreview,
  'roller-coaster': RollerCoasterPreview,
  'electric-and-magnetic-fields': FieldsPreview,
  'magnetic-force-on-a-wire': MagneticForcePreview,
  'circular-motion': CircularMotionPreview,
  'lever': LeverPreview,
  'torque': TorquePreview,
  'pendulum': PendulumPreview,
  'spring': SpringPreview,
}

/** Another way to start, under "Start from an example" in a generator's lead
 *  card, by id: its own button, given the same `apply`. */
export const STARTS: Record<string, Component<{ apply: (settings: object) => void }>> = {
  'motion-map': StartFromGraph,
}

export const GENERATORS = generatorsOn(SITE_ID, PREVIEWS)

export type Generator = (typeof GENERATORS)[number]

export const findGenerator = (path: string) => GENERATORS.find((g) => g.path === path)

/** What a generator's figures are called: its name without "Generator", like "Free Body Diagram". */
export const figureName = (g: { name: string }) => g.name.replace(/ Generator$/, '')

/** The site's own generators matching a search. */
export const searchGenerators = (query: string) => GENERATORS.filter((g) => matches(g, query))
