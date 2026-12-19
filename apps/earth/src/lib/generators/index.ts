// Every generator on the site. Their names, addresses and search words are
// in the STEM Figures catalog ($shared/catalog), with every other site's;
// here each gets the component drawing its directory preview. Page titles,
// the sitemap and the top bar read GENERATORS.

import type { Component } from 'svelte'
import { generatorsOn } from '$shared/catalog/index'
import { SITE_ID } from '$lib/site/config'
import SeasonsPreview from './seasons/Preview.svelte'
import MoonPhasePreview from './moon-phase/Preview.svelte'
import MoonOrbitPreview from './moon-orbit/Preview.svelte'
import StationModelPreview from './station-model/Preview.svelte'
import LatitudeLongitudePreview from './latitude-longitude/Preview.svelte'
import EarthquakeEpicenterPreview from './earthquake-epicenter/Preview.svelte'
import SeismogramPreview from './seismogram/Preview.svelte'
import WeatherMapPreview from './weather-map/Preview.svelte'
import TopographicMapPreview from './topographic-map/Preview.svelte'
import OrbitEccentricityPreview from './orbit-eccentricity/Preview.svelte'

/** Each generator's directory preview, by id. */
export const PREVIEWS: Record<string, Component> = {
  seasons: SeasonsPreview,
  'moon-phase': MoonPhasePreview,
  'moon-orbit': MoonOrbitPreview,
  'station-model': StationModelPreview,
  'latitude-longitude': LatitudeLongitudePreview,
  'earthquake-epicenter': EarthquakeEpicenterPreview,
  seismogram: SeismogramPreview,
  'weather-map': WeatherMapPreview,
  'topographic-map': TopographicMapPreview,
  'orbit-eccentricity': OrbitEccentricityPreview,
}

export const GENERATORS = generatorsOn(SITE_ID, PREVIEWS)

export type Generator = (typeof GENERATORS)[number]

export const findGenerator = (path: string) => GENERATORS.find((g) => g.path === path)
