import {squads} from './squads.mjs'
export const catalog={...squads}
import {vehicles} from './vehicles.mjs'
Object.assign(catalog,vehicles)
import {aircraft} from './aircraft.mjs'
Object.assign(catalog,aircraft)
import {fleet} from './fleet.mjs'
Object.assign(catalog,fleet)
