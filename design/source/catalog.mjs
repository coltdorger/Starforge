import {squads} from './squads.mjs'
import {vehicles} from './vehicles.mjs'
import {aircraft} from './aircraft.mjs'
import {fleet} from './fleet.mjs'
import {elven} from './elven.mjs'
export const catalog={...squads,...vehicles,...aircraft,...fleet,...elven}
import {reinforcements} from './reinforcements.mjs'
Object.assign(catalog,reinforcements)
