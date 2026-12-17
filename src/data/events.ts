// Random events. Every few days one eligible event is drawn and the player must choose a
// response. Each choice trades between morale, alliance unity, and resources. An event left
// unanswered for 48 hours resolves itself with its `fallback` option and costs extra unity,
// because indecision at the top is its own kind of damage.
//
// Events are pure data so they can be balanced and added to without touching game logic.

export interface EventEffects {
  credits?: number;
  manpower?: number;
  materials?: number;
  energy?: number;
  morale?: number;
  unity?: number;
  /** Research points added to whatever is being researched. */
  research?: number;
  /** Hours by which the next Elven wave is delayed. */
  delayWave?: number;
}

export interface EventOption {
  label: string;
  effects: EventEffects;
  /** How the newspaper reports this choice. */
  news: string;
}

export interface EventWhen {
  press?:'news'|'hidden'|'low';
  impact?:boolean;
  phase?: 'prep' | 'invasion';
  /** At least this many territories are Elven-held. */
  minOccupied?: number;
  /** At least this many Spires have been destroyed. */
  minSpires?: number;
  maxMorale?: number;
  maxUnity?: number;
  /** A research project must be active. */
  researching?: boolean;
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  when: EventWhen;
  weight: number;
  options: EventOption[];
  /** Index of the option taken if the player does not answer in time. */
  fallback: number;
}

export const EVENT_LIST: EventDef[] = [
  {id:'journalist',title:'A reporter finds the files',weight:10,when:{press:'hidden'},fallback:0,
   text:'A correspondent is going to print with evidence of a cover-up. The truth will come out.',
   options:[{label:'Release the files',effects:{unity:2},news:'The Council opened the archives to independent review.'},
   {label:'Defend the decision',effects:{unity:-2,morale:1},news:'Officials defended secrecy on grounds of public safety.'}]},
  {id:'sensation',title:'A newsreel sensation',weight:4,when:{press:'news'},fallback:0,
   text:'Queues stretch around the block for a film shot at the front.',
   options:[{label:'Show it in schools',effects:{morale:2},news:'School halls filled for a screening of the latest front-line film.'},
   {label:'Tour the world',effects:{credits:-90,morale:5},news:'Crews took their film on the road to sold-out theaters.'}]},
  {id:'defector',title:'Broadcaster defects',weight:5,when:{press:'low'},fallback:0,
   text:'A familiar voice has joined the Elven service.',
   options:[{label:'Acknowledge the loss',effects:{morale:-3},news:'The national network confirmed the defection on air.'},
   {label:'Replace the team',effects:{credits:-100,unity:-1},news:'New anchors took over the evening bulletin after the defection.'}]},
  {id:'after_impact',title:'After the sky fell',weight:30,when:{impact:true},fallback:0,
   text:'Survivors ask whether Earth should keep using nuclear force.',
   options:[
    {label:'Keep the option open',effects:{unity:-4,morale:3},news:'The Council defended its right to answer the invaders with every means available.'},
    {label:'Urge restraint',effects:{unity:5,morale:-3},news:'The Council called for restraint after hearing testimony from the impact zone.'}
   ]},
  {
    id: 'command_dispute', title: 'Dispute Over Supreme Command', weight: 3, when: {}, fallback: 1,
    text: 'Two blocs of nations each insist that their own general must lead the joint defense. Staff talks have stopped, and both delegations are briefing the press against each other.',
    options: [
      { label: 'Back the larger bloc', effects: { unity: -8, credits: 150 }, news: 'Smaller nations protested after the Council named the larger bloc\'s candidate to lead the joint defense. The winning bloc pledged new funding within hours.' },
      { label: 'Rotate the command', effects: { unity: 4, morale: -2 }, news: 'The Council settled its command quarrel with a rotating chair. Critics called it "leadership by calendar".' },
      { label: 'Call an emergency session', effects: { credits: -150, unity: 8 }, news: 'After a costly three-day emergency session, the delegations emerged with a single agreed chain of command.' },
    ],
  },
  {
    id: 'supply_dispute', title: 'Allies Quarrel Over Supply Shares', weight: 3, when: {}, fallback: 0,
    text: 'Front-line nations demand first call on ammunition and fuel. Those far from the fighting say they are being stripped bare to defend someone else\'s cities.',
    options: [
      { label: 'Priority to the front line', effects: { unity: -6, materials: 120 }, news: 'Supply convoys were redirected to the front-line states. Rear-area governments lodged formal objections.' },
      { label: 'Equal shares for all', effects: { unity: 5, materials: -80 }, news: 'The Council voted for equal supply shares. Quartermasters warned of thinner stocks where the fighting is heaviest.' },
    ],
  },
  {
    id: 'neutral_bloc', title: 'Neutral Bloc Hesitates', weight: 2, when: { phase: 'prep' }, fallback: 1,
    text: 'A group of smaller states will not commit troops until they know who will defend them. Their envoys are waiting for an answer.',
    options: [
      { label: 'Guarantee their defense', effects: { credits: -150, unity: 7 }, news: 'The Council signed a defense guarantee for the neutral bloc, which joined the common command the same evening.' },
      { label: 'Pressure them to join', effects: { manpower: 100, unity: -6 }, news: 'Under heavy diplomatic pressure the neutral bloc committed its conscripts. Its envoys did not attend the signing.' },
    ],
  },
  {
    id: 'panic_buying', title: 'Panic Empties the Shelves', weight: 3, when: { phase: 'prep' }, fallback: 1,
    text: 'News of the approaching fleet has cleared supermarket shelves on every continent. Prices are doubling by the day, and queues have turned ugly.',
    options: [
      { label: 'Impose price controls', effects: { credits: -150, morale: 4 }, news: 'Emergency price controls took effect at midnight. Shops reported calmer queues by morning.' },
      { label: 'Let the markets settle', effects: { credits: 100, morale: -5 }, news: 'Governments declined to intervene as prices soared. Traders did well. Their customers did not.' },
    ],
  },
  {
    id: 'factory_strike', title: 'Munitions Workers Walk Out', weight: 3, when: {}, fallback: 0,
    text: 'Workers at the largest shell plants have stopped the lines over eighteen-hour shifts and unpaid overtime. Every idle day costs the front.',
    options: [
      { label: 'Meet their demands', effects: { credits: -200, morale: 4 }, news: 'The munitions strike ended after the government agreed to shorter shifts and back pay. Lines restarted within the day.' },
      { label: 'Order them back to work', effects: { materials: 150, morale: -7 }, news: 'Troops escorted munitions workers back to their benches under emergency powers. Output rose. So did resentment.' },
    ],
  },
  {
    id: 'volunteer_wave', title: 'Volunteers Flood the Depots', weight: 2, when: {}, fallback: 1,
    text: 'Recruiting offices are overwhelmed. Tens of thousands with no training are asking for a rifle and a place in the line.',
    options: [
      { label: 'Take everyone', effects: { manpower: 250, morale: 2 }, news: 'Recruiters stopped turning anyone away. Barracks overflowed into schools and stadiums.' },
      { label: 'Screen and train them properly', effects: { manpower: 120, unity: 3 }, news: 'Volunteers are being put through a shared six-week course before joining mixed-nation units.' },
    ],
  },
  {
    id: 'breakthrough', title: 'A Laboratory Breakthrough', weight: 2, when: { researching: true }, fallback: 1,
    text: 'A research team has solved in a week a problem expected to take months. They want to know who gets the results.',
    options: [
      { label: 'Rush it to the field', effects: { research: 300 }, news: 'A classified research result went straight into production. Details were withheld even from allied governments.' },
      { label: 'Share it with every nation', effects: { research: 150, unity: 6 }, news: 'Scientists published a major finding to every allied laboratory at once. "There are no rival teams now," said its lead author.' },
    ],
  },
  {
    id: 'blackout', title: 'Rolling Blackouts', weight: 2, when: {}, fallback: 0,
    text: 'War production has pushed the power grid past its limit. Whole districts are going dark each evening.',
    options: [
      { label: 'Ration electricity', effects: { energy: -80, morale: -3 }, news: 'Households were limited to four hours of power a day so the factories could keep running.' },
      { label: 'Buy emergency fuel', effects: { credits: -200 }, news: 'The Treasury paid well over the odds for emergency fuel to keep the lights on.' },
    ],
  },
  {
    id: 'profiteering', title: 'War Profiteering Scandal', weight: 2, when: {}, fallback: 1,
    text: 'An audit shows a major contractor has been billing for armor plate it never delivered. Its owners are well connected in three capitals.',
    options: [
      { label: 'Prosecute in open court', effects: { credits: 200, unity: -3 }, news: 'Executives of a major arms contractor were charged with fraud and their accounts seized. Three governments complained of being embarrassed.' },
      { label: 'Settle it quietly', effects: { materials: 100, morale: -5 }, news: 'A contractor accused of fraud quietly agreed to make good its deliveries. The story leaked anyway.' },
    ],
  },
  {
    id: 'cult', title: 'A Movement Welcomes the Invaders', weight: 2, when: {}, fallback: 0,
    text: 'A fast-growing movement preaches that the Elven come as rescuers and that resistance is a sin. Its rallies are drawing crowds.',
    options: [
      { label: 'Arrest its leaders', effects: { morale: -2, unity: 4 }, news: 'Police detained the leaders of the so-called Welcome movement. Allied governments praised the firm line. Civil liberties groups did not.' },
      { label: 'Answer it with the truth', effects: { credits: -120, morale: 4 }, news: 'A public information campaign set captured Elven orders beside the Welcome movement\'s claims. Attendance at its rallies collapsed.' },
    ],
  },
  {
    id: 'harvest', title: 'Harvest Failure', weight: 2, when: {}, fallback: 0,
    text: 'With farmhands in uniform and fuel diverted to the army, a third of the harvest has been left in the fields.',
    options: [
      { label: 'Ration food', effects: { morale: -5 }, news: 'Bread and meat went on the ration. Ministers asked for patience.' },
      { label: 'Import at any price', effects: { credits: -250 }, news: 'Grain ships were chartered at ruinous rates to keep rationing off the table.' },
    ],
  },
  {
    id: 'refugees', title: 'Refugee Columns', weight: 4, when: { phase: 'invasion', minOccupied: 3 }, fallback: 1,
    text: 'Millions are on the roads out of the occupied territories. Neighboring states say they cannot feed or house them and want the borders shut.',
    options: [
      { label: 'Fund relief corridors', effects: { credits: -250, energy: -50, morale: 6, unity: 3 }, news: 'Relief corridors opened for those fleeing the occupied territories, paid for from the common war chest.' },
      { label: 'Close the borders', effects: { manpower: 120, morale: -6, unity: -5 }, news: 'Borders were closed to refugees from the occupied zones. Men of fighting age were offered entry in exchange for enlistment.' },
    ],
  },
  {
    id: 'elven_broadcast', title: 'The Elven Offer Terms', weight: 3, when: { phase: 'invasion' }, fallback: 0,
    text: 'A broadcast in every human language promises that cities which lay down their arms will be spared. Some governments want to hear more.',
    options: [
      { label: 'Reject it on every channel', effects: { morale: 6 }, news: 'The Council\'s reply to the Elven offer was four words long and was broadcast worldwide: "Come and take it."' },
      { label: 'Stall them with talks', effects: { delayWave: 72, morale: -5, unity: -4 }, news: 'Envoys opened talks with the Elven to buy time. The next landings came three days late. Many asked what else had been discussed.' },
    ],
  },
  {
    id: 'sabotage', title: 'Sabotage at the Rail Yards', weight: 2, when: { phase: 'invasion' }, fallback: 1,
    text: 'Explosions have wrecked two marshalling yards far behind the lines. Whether it was Elven agents or human collaborators, nobody knows.',
    options: [
      { label: 'Martial law around the depots', effects: { morale: -4 }, news: 'Depots and rail junctions were placed under martial law after a wave of sabotage. Deliveries continued on schedule.' },
      { label: 'Accept the delays', effects: { materials: -150 }, news: 'Sabotage at two rail yards destroyed weeks of stockpiled supplies. The government declined to impose emergency measures.' },
    ],
  },
  {
    id: 'deserters', title: 'Deserters in the Rear', weight: 3, when: { phase: 'invasion', maxMorale: 50 }, fallback: 0,
    text: 'Thousands of soldiers have walked away from broken units. Commanders want examples made. Ministers fear what that would do at home.',
    options: [
      { label: 'Offer an amnesty', effects: { manpower: 80, morale: 2, unity: -2 }, news: 'An amnesty brought thousands of absent soldiers back to the colors. Front-line commanders called it a reward for running.' },
      { label: 'Convene tribunals', effects: { morale: -4, unity: 3 }, news: 'Military tribunals began hearing desertion cases. The sentences were severe and widely reported.' },
    ],
  },
  {
    id: 'hero', title: 'A Hero for the Front Page', weight: 2, when: { phase: 'invasion', maxMorale: 60 }, fallback: 0,
    text: 'A tank crew that held a crossroads alone for nine hours has become a sensation. Everyone wants a piece of them.',
    options: [
      { label: 'Decorate them in public', effects: { morale: 6 }, news: 'The crew of a single tank that held a crossroads for nine hours were decorated before a crowd of two hundred thousand.' },
      { label: 'Send them recruiting', effects: { manpower: 150, morale: 2 }, news: 'The celebrated crossroads tank crew began a recruiting tour. Depots along the route reported queues around the block.' },
    ],
  },
  {
    id: 'captured_officer', title: 'An Elven Officer Is Taken Alive', weight: 3, when: { phase: 'invasion', minSpires: 1 }, fallback: 0,
    text: 'Troops clearing a fallen Spire have captured a senior Elven officer. Intelligence wants months alone with the prisoner. The public wants to see the enemy brought low.',
    options: [
      { label: 'Interrogate in secret', effects: { research: 250 }, news: 'Rumors persist that a senior Elven officer is being held at a secret site. The government will neither confirm nor deny it.' },
      { label: 'Show the world', effects: { morale: 7 }, news: 'A captured Elven officer was shown to the world\'s cameras. "They bleed. They surrender. They can lose," said the Council spokesman.' },
    ],
  },
];

export const EVENTS: Record<string, EventDef> = Object.fromEntries(EVENT_LIST.map((e) => [e.id, e]));

/** Hours before an unanswered event resolves itself. */
export const EVENT_TIMEOUT = 48;
/** Unity lost when an event times out. */
export const INDECISION_UNITY = 3;
