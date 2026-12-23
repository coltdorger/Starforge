// Regional air and naval forces. Ranges in km, fuel per plane or ship per day.
export const wingKinds={
  fighter:{name:'Fighter wing',range:2200,fuel:.10,missions:['Superiority','Intercept']},
  strike:{name:'Strike wing',range:1700,fuel:.12,missions:['Ground support','Interdiction','Naval strike']},
  bomber:{name:'Bomber wing',range:5200,fuel:.22,missions:['Strategic strike','Interdiction']},
  transport:{name:'Transport wing',range:4500,fuel:.14,missions:['Air supply','Reconnaissance','Airborne']}
} as const
export type WingKind=keyof typeof wingKinds
export type AirMission='Reserve'|typeof wingKinds[WingKind]['missions'][number]
export const fleetMissions=['In port','Patrol','Escort','Shore support','Blockade','Carrier operations'] as const
export type FleetMission=typeof fleetMissions[number]
export const airsea={
  planes:60,elvenAir:[0,2,4.5,7,9],threat:[0,3,6,9,12],supportCap:.35,interdictCap:.45,
  seaSpeed:38,embark:30,sealift:8,shipFuel:1.4,spireDamage:2.4,wreck:.012
}
export const weapons={
  cruise:{name:'Cruise missile salvo',missiles:12,range:2600,strength:16,cohesion:35,works:1,spire:22},
  nuclear:{name:'Nuclear strike',missiles:30,range:14000,strength:72,cohesion:100,works:5,spire:100}
} as const
