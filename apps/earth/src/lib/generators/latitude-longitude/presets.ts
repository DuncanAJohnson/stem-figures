// Latitude and Longitude's starting points, grouped by view: the figures
// from the approved plan, each as the settings that differ from the
// defaults. Picking one replaces every setting, so each is complete.

import { latLonSettings, type LatLonSettings, type View } from './settings'

export interface StartingPoint {
  name: string
  view: View
  settings: LatLonSettings
}

const make = (name: string, view: View, changes: Partial<LatLonSettings>): StartingPoint => ({
  name,
  view,
  settings: latLonSettings.tidy({ ...latLonSettings.defaults, view, ...changes }),
})

export const STARTING_POINTS: StartingPoint[] = [
  make('Labeled grid globe', 'globe', {
    points: 'A 40N 30W',
    pointLabels: 'coords',
    callouts: 'northPole,equator,primeMeridian',
  }),
  make('Continents with latitude only', 'globe', {
    latStep: '15',
    lonStep: 'none',
    continents: 'filled',
    lon0: -20,
    tilt: 28,
    points: '',
    callouts: '',
  }),
  make('Lettered points to locate', 'globe', {
    latStep: '30',
    lonStep: '30',
    latLabels: 'none',
    lonLabels: 'none',
    lon0: 10,
    tilt: 15,
    points: 'A 30N 30W; B 30S 30E; C 60N 0E; D 0N 60E',
    callouts: '',
    answerKey: true,
  }),
  make('Callouts left blank', 'globe', {
    latStep: '20',
    lonStep: '20',
    latLabels: 'none',
    lonLabels: 'none',
    tilt: 25,
    points: '',
    callouts: 'northPole,equator,primeMeridian',
    calloutMode: 'blank',
  }),
  make('Looking down on the North Pole', 'pole', {
    latStep: '30',
    lonStep: '30',
    points: 'X 40N 60E',
  }),
  make('Flat grid map', 'flat', {
    latStep: '30',
    lonStep: '30',
    lonLabels: 'alternate',
    points: 'A 40N 75W; B 33S 151E; C 0N 30E; D 60N 150W',
  }),
  make('Polaris altitude equals latitude', 'polaris', {
    observer: 42,
    polarisAngles: 'altitude',
  }),
]
