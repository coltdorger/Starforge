/** Interface preferences. Kept out of campaign saves. */
export type Prefs={sound:boolean,large:boolean,calm:boolean,coach:boolean,pause:{battle:boolean,landing:boolean,agenda:boolean,crisis:boolean}}
const key='starforge.prefs'
export const prefs:Prefs={sound:true,large:false,calm:false,coach:true,pause:{battle:false,landing:true,agenda:false,crisis:true}}
try{
  const old=JSON.parse(localStorage.getItem(key)??'{}')
  Object.assign(prefs,old,{pause:{...prefs.pause,...old.pause}})
}catch{/* Defaults are fine when storage is blocked. */}
export function savePrefs(){
  try{localStorage.setItem(key,JSON.stringify(prefs))}catch{/* Private browsing. */}
  document.body.classList.toggle('large-text',prefs.large)
  document.body.classList.toggle('calm',prefs.calm)
}
let audio:AudioContext|undefined
const cues={alert:[330,247],good:[392,523],page:[520],strike:[92,61]} as const
/** Short synthesized cues. No audio files are needed, and a real sound set can replace this later. */
export function cue(name:keyof typeof cues){
  if(!prefs.sound)return
  try{
    audio??=new AudioContext()
    cues[name].forEach((hz,i)=>{
      const o=audio!.createOscillator(),g=audio!.createGain(),t=audio!.currentTime+i*.13
      o.frequency.value=hz;o.type=name==='strike'?'sawtooth':'sine'
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3)
      o.connect(g).connect(audio!.destination);o.start(t);o.stop(t+.32)
    })
  }catch{/* Sound is optional. */}
}
