// Occupied Earth tuning. Days, percentage points and hidden supplies.
export type Kind='network'|'workshop'|'aid'|'ground'|'decoy'|'raid'|'rescue'|'listen'|'muster'
export const orders:Record<Kind,{name:string,days:number,supplies:number,net:number,heat:number,text:string}>={
  network:{name:'Build network',days:7,supplies:4,net:0,heat:5,text:'Recruits cells. Opens a state beside one you already reach, or port to port'},
  workshop:{name:'Hide a workshop',days:10,supplies:10,net:25,heat:4,text:'Makes supplies every day. Each one is harder to hide'},
  aid:{name:'Feed people',days:8,supplies:10,net:15,heat:2,text:'Raises trust while it is below 50'},
  ground:{name:'Go to ground',days:5,supplies:0,net:1,heat:-28,text:'Lowers attention and blunts any sweep that arrives'},
  decoy:{name:'Run a decoy',days:5,supplies:4,net:30,heat:-25,text:'Moves attention, and sometimes a garrison, to a neighbor'},
  raid:{name:'Raid the depot',days:4,supplies:8,net:40,heat:26,text:'Steals supplies, weakens garrisons, lifts trust and delays the Anchor'},
  rescue:{name:'Free prisoners',days:6,supplies:6,net:30,heat:16,text:'Brings back a veteran and lifts trust'},
  listen:{name:'Trace the drive',days:7,supplies:5,net:35,heat:6,text:'Gathers clues to where the star drive is guarded'},
  muster:{name:'Muster a division',days:14,supplies:22,net:50,heat:7,text:'Hides one light division until the rising. Needs a workshop'}
}
export const occupation={
  calm:90,                 // days between defeat and the first order
  organize:{states:3,net:40},
  rising:{states:3,net:55,ready:6,notice:5,late:2},
  decay:.09,decayGrowth:.00035,anchor:.17,anchorRaid:1.4,anchorSpire:6,
  sweep:{heat:32,notice:4,base:22,scale:.32},
  hosts:105,spires:9,reserve:150,raise:14,
  breaking:.6,wither:1.1,  // share of states free before the occupation starts to collapse
  liberate:3,launch:10,local:75
}
export const openings={
  Morale:{leader:'A civilian administration under Elven supervision',trust:36,supplies:60,veterans:4,
    text:'The signature was theirs to give. The ministries still open at nine, and an Elven officer sits in every one. Most factories still run. So do the lists of who works in them.'},
  Cities:{leader:'A convoy of coastal governments',trust:46,supplies:45,veterans:6,
    text:'Six great cities are dark. What remains of the government sleeps aboard ships and in a few harbors the Elven have not bothered to take.'},
  Army:{leader:'Local cells with no shared command',trust:42,supplies:38,veterans:10,
    text:'The last order told every unit to bury its weapons and go home. Some did. They remember where.'}
} as const
export type Cause=keyof typeof openings
export const launchSites=[
  {name:'Cape Canaveral',at:[-80.5,27.4]},{name:'Baikonur',at:[65.4,45.5]},{name:'Kourou',at:[-52,4.1]},
  {name:'Jiuquan',at:[101.2,39.5]},{name:'Sriharikota',at:[80.3,13.1]}
] as const
