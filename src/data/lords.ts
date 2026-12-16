// The home page's affinities and Nexus Lords. Card art is
// /assets/cards/<id>.webp and <id>-ascended.webp; each affinity's first Lord
// is its hero, painted in /assets/art/<id>.webp.

export interface Affinity {
  /** Also its icon (Symbols.astro) and the gallery's backdrop, /assets/art/<id>.webp. */
  id: string;
  title: string;
  tint: string;
  /** Where the hero Lord's face sits in the painting, for the round portrait. */
  pos: string;
  zoom: string;
  /** What its Lords believe. */
  lore: string;
  /** Three Lords, in roster order. */
  cast: string[];
}

export interface Side {
  story: string;
  quote: string;
}

export interface Lord {
  name: string;
  title: string;
  /** Their story and a line of theirs, for each side of the card. */
  lore: Side;
  ascendedLore: Side;
  /** How they play, from the front face. */
  play: string;
  /** Their Ascension condition. */
  goal: string;
  /** What Ascending gives. */
  payoff: string;
  /** Ascending unlocks a once-per-game Ultimate. */
  ultimate: boolean;
}

/** In hero order. */
export const affinities: Affinity[] = [
  {
    id: 'divinity',
    title: 'Divinity',
    tint: '#ffd27d',
    pos: '74.5% 1%',
    zoom: '485%',
    lore: "The Lords of Divinity believe the strong have a duty to protect the weak. Their light can shield an army, heal the wounded and even call the dead back to life.",
    cast: ['seris', 'curasais', 'maerion'],
  },
  {
    id: 'corruption',
    title: 'Corruption',
    tint: '#fa8871',
    pos: '71% 6%',
    zoom: '482%',
    lore: "The Lords of Corruption believe no one should have to accept the life they were born to. Blood, loyalty and even death can buy the power to change it.",
    cast: ['valthorian', 'mirexa', 'khaz'],
  },
  {
    id: 'arcane',
    title: 'Arcane',
    tint: '#8dd9fc',
    pos: '70% 23%',
    zoom: '381%',
    lore: "Arcane Lords study the laws of magic. Once they understand how a spell works, they can teach it to an army, weave it around a city or turn it against its maker.",
    cast: ['seralyth', 'lorian', 'aelorian'],
  },
  {
    id: 'primal',
    title: 'Primal',
    tint: '#aad685',
    pos: '83.5% 13%',
    zoom: '460%',
    lore: "Primal Lords draw strength from the living world. When they fight for their homes, the forests, the beasts and the spirits of their ancestors fight beside them.",
    cast: ['elowen', 'ragnar', 'fraela'],
  },
  {
    id: 'chaos',
    title: 'Chaos',
    tint: '#f09fea',
    pos: '74% 21%',
    zoom: '610%',
    lore: "The Lords of Chaos believe even the laws of nature can be overthrown. Their magic tears open paths between worlds. Some of those paths should have stayed closed.",
    cast: ['xalith', 'drazhul', 'vekk'],
  },
];

// Short summaries; the printed faces carry the full rules.
export const lords: Record<string, Lord> = {
  seris: {
    name: "Seris",
    title: "the Radiant",
    lore: {
      story: "Seris leads the armies of Lumoria, a kingdom she has sworn to defend. The archangel makes the same promise to every soldier who marches beside her. However far from home they fall, she will come for them.",
      quote: "“Walk as far as you can. I’ll carry you from there.”",
    },
    ascendedLore: {
      story: "When an enemy charge tore her army apart at the Battle of Evershine, Seris called the fallen back to life. Then she knelt in the mud to heal one more soldier. A guard warned her the man might be a traitor.",
      quote: "“Then he can answer for it alive.”",
    },
    play: "Shelter an ally while you heal. The first time you gain life each turn, Seris places a Ward counter on a creature of your choice.",
    goal: "Gain 2 or more life at once on four different turns.",
    payoff: "Your creatures get +1/+1, or +2/+2 at 30 life or more. Divine Call brings up to two fallen creatures back from your Dustrealm.",
    ultimate: true,
  },
  curasais: {
    name: "Curasais",
    title: "Knight of Lumoria",
    lore: {
      story: "Curasais commands the finest knights in the kingdom. Before his first battle, his hands shook so badly he couldn’t buckle his armor. Now he makes sure no young rider ever faces that fear alone.",
      quote: "“Your first ride west? Then you ride beside me.”",
    },
    ascendedLore: {
      story: "When the charge comes, Curasais looks down the line. Every veteran has taken a new knight under their wing. For the first time in his life, he can see how the order will survive him.",
      quote: "“One day they’ll look to you. Make sure you’re there.”",
    },
    play: "Lead a charge and still hold the gate. The Knights you conjure have Steadfast, so they stay ready when they attack.",
    goal: "Bring seven Knights onto the field under your control over the course of the game.",
    payoff: "At the start of each turn, Inspire counters strengthen a Knight. Spend three on Inspired Stand and none of your creatures can be destroyed this turn.",
    ultimate: false,
  },
  maerion: {
    name: "Maerion",
    title: "High Protectorate",
    lore: {
      story: "Maerion is a judge with the power to call the stars as witnesses. They remember every oath sworn beneath them. He’s sworn that a king who orders a crime will face the same justice as the soldier who carries it out.",
      quote: "“Do you remember your oath? The stars do.”",
    },
    ascendedLore: {
      story: "The king who appointed Maerion rides home in triumph. At the palace gates, the judge is waiting with the survivors of a village the king ordered burned. The crowd falls silent as Maerion opens the trial.",
      quote: "“Let the king stand. Give his chair to the witness.”",
    },
    play: "Pay less for your next divine spell. Repel one attacker in the first assault each turn unless its controller pays 1 Resonance.",
    goal: "Cast a divine noncreature spell on four different turns.",
    payoff: "Now every attacker faces the toll. If the field is lost, invoke Judgement to banish every creature on the field and in every Dustrealm.",
    ultimate: true,
  },
  valthorian: {
    name: "Valthorian",
    title: "the Dark Oath",
    lore: {
      story: "For centuries, two kingdoms have sent their children to die over the same stretch of land. Valthorian, the fallen angel who commands the western armies, sees one way to end the war forever. He’ll rule both kingdoms.",
      quote: "“How many times must you bleed for the same ground?”",
    },
    ascendedLore: {
      story: "Valthorian once sang in the same choir as Seris. Now she leads the army defending the last pass into her kingdom. Under a flag of truce, he offers to spare every life in her care if she’ll order her people to kneel.",
      quote: "“I will be the last enemy your children ever have.”",
    },
    play: "If your rival starts the turn with four or more cards in hand, they lose 1 life. Force a discard to narrow their options.",
    goal: "An enemy discards a card on four different turns.",
    payoff: "Play a non-Leyline card your Edict made an enemy discard this turn. Dark Oath lets you seize up to three of their creatures for one turn.",
    ultimate: true,
  },
  mirexa: {
    name: "Mirexa",
    title: "Veil Regent",
    lore: {
      story: "Mirexa was meant to rule only until the young prince came of age. He died an old man. She hasn’t aged a day. Her blood magic feeds on every life her hunters take, and she means to reign forever.",
      quote: "“My hunters keep the strength. I keep the years.”",
    },
    ascendedLore: {
      story: "In the first year of peace, Mirexa’s hunters have no enemies left to kill. Fine lines appear around her eyes. That night, every hunter who bears her mark ages a year. By morning the lines are gone.",
      quote: "“Just one year. You’d give me that, wouldn’t you?”",
    },
    play: "Mark your hunters with Blood. Each gets +1 Attack and Siphons 1 Focus whenever it deals combat damage to an enemy.",
    goal: "Siphon on four different turns.",
    payoff: "Mark your whole army. Each ally gets +1/+1 per Blood counter on it. If you Siphon more Focus than an enemy has, Bloodtithe takes the rest in life.",
    ultimate: false,
  },
  khaz: {
    name: "Khaz",
    title: "Warlord of Bone",
    lore: {
      story: "A king once abandoned an entire army to save his own life. Khaz died beside his soldiers. When the old commander clawed his way out of the grave, he still had one promise to keep.",
      quote: "“Every last one of you is marching home with me.”",
    },
    ascendedLore: {
      story: "The dead marched home and dragged their king from his throne. Now, wherever a ruler sends soldiers to die and leaves them where they fall, Khaz plants his banner among the bones.",
      quote: "“Every grave within earshot… on your feet!”",
    },
    play: "Raise a Skeleton for 1 Focus. The first time a nontoken creature you control dies each turn, you can pay 1 Resonance to replace it with a Skeleton.",
    goal: "Have five creatures you control die over the course of the game.",
    payoff: "Every Marrow counter adds another Skeleton to your next Edict. Spend two on Marrowforge to give all your Skeletons +1/+1 for the turn.",
    ultimate: false,
  },
  seralyth: {
    name: "Seralyth",
    title: "Mirror of Frost",
    lore: {
      story: "After centuries of watching mortals repeat the same mistakes, the frost dragon Seralyth has decided to improve us. In the ice, he shapes a reflection of each person, free of whatever flaw he finds in the original.",
      quote: "“Look again. Your reflection moved first.”",
    },
    ascendedLore: {
      story: "The first king Seralyth replaced ended a war before sunrise. By noon, people were lining up outside the dragon’s lair with the names of others they wanted replaced.",
      quote: "“How many lives would you spend to have the old king back?”",
    },
    play: "Freeze a threat and ready an ally. The first time you put Frost on a permanent each turn, you also gain a Reflection counter.",
    goal: "Put Frost on a permanent four times over the course of the game.",
    payoff: "Shatter hits every enemy creature harder for each Frost counter you control on permanents. Then two 3/3 Reflections arrive ready to block.",
    ultimate: true,
  },
  lorian: {
    name: "Lorian",
    title: "Codex Savant",
    lore: {
      story: "Lorian wrote the spells that protect his city. Now, one by one, they’re failing. The old wizard has checked every word. Something is changing the laws of magic, and he needs to find it before the last spell breaks.",
      quote: "“Yesterday this spell held back a river. Today it won’t stop the rain.”",
    },
    ascendedLore: {
      story: "Lorian opens the Codex, a book that rewrites itself whenever magic changes. This time he catches a sentence forming on the page. Before the ink can dry, he crosses out a single word.",
      quote: "“If someone can change the laws of magic, so can I.”",
    },
    play: "Draw your second card of the turn to Learn 1. Peek at your next draw and decide whether to keep it on top or send it to the bottom.",
    goal: "Learn from a spell or another ability on five different turns.",
    payoff: "Your first Learn each turn readies a Leyline. With Brilliance, cast up to two noncreature spells from your top ten cards without paying Resonance.",
    ultimate: true,
  },
  aelorian: {
    name: "Aelorian",
    title: "Silverdawn Marshall",
    lore: {
      story: "Aelorian wants to win a war without losing a single soldier. His fellow commanders call that impossible. The elven general invites them to stand beside him at the map and answer one question.",
      quote: "“Which soldier does your plan require me to lose?”",
    },
    ascendedLore: {
      story: "Aelorian leaves a gap in his ranks just wide enough to tempt the enemy cavalry. The riders charge through. As his soldiers close ranks behind them, the general rides out alone to offer terms.",
      quote: "“I’d like to send your soldiers home, too.”",
    },
    play: "Strengthen an Elf or Soldier with a +1/+1 counter. Choose combat as your Action, then pick one to Learn 1 when it attacks.",
    goal: "Have at least 6 total Attack among your Elves and Soldiers on six different turns.",
    payoff: "An Elf Captain arrives to strengthen your Soldiers. Spend two +1/+1 counters on Silverdawn Maneuver and your whole army can attack without exhausting.",
    ultimate: false,
  },
  elowen: {
    name: "Elowen",
    title: "Verdant Mother",
    lore: {
      story: "Elowen can feel an axe bite into a tree a hundred miles away. For generations, two kingdoms have felled her forests to build their war machines. The guardian of the wilds means to reclaim every acre, starting with the battlefield.",
      quote: "“They’ve taken enough from the forest. Let them give back the ground.”",
    },
    ascendedLore: {
      story: "On the eve of the Battle of Evershine, Elowen planted seeds in the path of the enemy cavalry. By dawn, a wall of living trees sheltered thousands of soldiers. Then she asked the trees to take their first step.",
      quote: "“Up, my loves. Let them hear a forest walk.”",
    },
    play: "A Plant takes root at the end of each turn you summon a nontoken creature. Use Elowen’s Edict to let those Plants Channel Resonance for bigger allies.",
    goal: "Control six or more Plants at the same time.",
    payoff: "Your Plants ready as Elowen Ascends. Keep them to Channel Resonance, or feed them to Evolution. Six Plants make a 6/6 Treant.",
    ultimate: false,
  },
  ragnar: {
    name: "Ragnar",
    title: "the Highfang",
    lore: {
      story: "Ragnar is the fiercest warrior among the Ursari, the bear clans of the mountains. With an invading army closing in, he must unite the clans. Half their chiefs still carry scars he gave them.",
      quote: "“I know how to beat every chief in this hall. I need them to follow me.”",
    },
    ascendedLore: {
      story: "Ragnar lays his axes at the feet of his oldest rival and offers him command. By the time the invaders reach the pass, the clans are fighting under one banner. Ragnar takes his place in the front rank.",
      quote: "“Take the banner, cub. I’ll need both axes.”",
    },
    play: "Call a 2/2 Ursari Warrior to your side. Whenever you attack with an Ursari, choose one of your bears to gain +1 Attack for the turn.",
    goal: "Have at least 4 Leadership and control at least four creatures at once.",
    payoff: "Ready your Ursari and gain two Fury counters. One more fuels Highfang Howl, letting fresh Ursari enter ready and charge with Rush this turn.",
    ultimate: false,
  },
  fraela: {
    name: "Fraela",
    title: "Weaver of Harmony",
    lore: {
      story: "Fraela is a healer who can weave two lives together. She keeps the dying alive by lending them the strength of her own heart. She’s determined to save everyone she can, even as her pulse grows fainter.",
      quote: "“Feel that second heartbeat? That one’s mine.”",
    },
    ascendedLore: {
      story: "When Fraela finally collapses, a golden thread appears at the wrist of every person she’s ever saved. Across the islands, thousands feel her heart begin to fail. For the first time, she asks them for help.",
      quote: "“One beat each. That’s all I need.”",
    },
    play: "Grow an ally with a +1/+1 counter. Choose combat as your Action and you can move a counter to the creature your rival least expects.",
    goal: "Put a +1/+1 counter on a creature you control on four different turns.",
    payoff: "Every ally gains a +1/+1 counter. When one falls, Harmonize lets you pass all but one of its +1/+1 counters to a survivor.",
    ultimate: false,
  },
  drazhul: {
    name: "Drazhul",
    title: "Scourge of Drakenmarch",
    lore: {
      story: "Hunters once crossed the mountains for a chance to bring home a dragon’s head. Now Drazhul has young of his own. He intends to make the skies safe for them, even if he has to burn every hunting lodge in the valley.",
      quote: "“Those shadows on your rooftops are my young. I’m still on the spire.”",
    },
    ascendedLore: {
      story: "At dusk, one of the young dragons fails to return. By sunrise, Drazhul has followed the hunters to a walled city. From the tallest tower hangs a pair of wings he taught to fly.",
      quote: "“You took the breath from my brood. Let me give it back.”",
    },
    play: "Fill the skies with Dragon Whelps. Let them Soar over the front line or pay 1 Resonance and sacrifice one to finish off a wounded creature.",
    goal: "Have five Dragons you control die over the course of the game.",
    payoff: "Two Whelps take flight and Drazhul gains two Cinder counters. Gather one more to unleash Scourge Breath for 3 damage to a creature or enemy.",
    ultimate: false,
  },
  vekk: {
    name: "Vekk",
    title: "the Infinite Coil",
    lore: {
      story: "Vekk is a single creature trapped on the far side of a tear between worlds. He wants to cross. The thousands of beasts pouring through the opening are the parts of him that fit.",
      quote: "“Wider. Teeth first.”",
    },
    ascendedLore: {
      story: "Each time one of the beasts feeds, the tear grows wider. At noon the sky goes dark over the plains. For the first time, the opening is wide enough for Vekk to press an eye against it.",
      quote: "“Now I can see you.”",
    },
    play: "Attack with two or more Elementals, Spawns or Beasts and choose a creature that cannot block this turn. Spend Focus to strike an enemy directly.",
    goal: "Deal damage to an enemy on four different turns. Any source you control counts.",
    payoff: "Fracture Reality destroys every non-chaotic creature. You conjure a 1/1 Spawn for each one destroyed, and Vekk gives each Spawn +1 Attack.",
    ultimate: true,
  },
  xalith: {
    name: "Xalith",
    title: "the Shattered Mind",
    lore: {
      story: "The sorcerer Xalith wanted to see every life he might have lived. He saw them all at once. It shattered his mind. Somewhere inside him, a king, a prisoner and a thousand other selves are fighting for a turn.",
      quote: "“Most of us are pleased to meet you.”",
    },
    ascendedLore: {
      story: "Xalith has found a way to give every one of those lives a world of its own. All he has to do is pull this one apart. He suspects you might even help him.",
      quote: "“Tell me about the choice you wish you could make again.”",
    },
    play: "Turn a towering threat into a 1/1 Spawn with no abilities for the turn. Once each turn, nudge one of your die rolls up or down by 1.",
    goal: "Finish a roll you control with a result of 3 or higher on four different turns.",
    payoff: "Shrink two enemy creatures at once. For the finishing blow, roll three six-sided dice, add 3 and divide that much damage among enemy creatures.",
    ultimate: true,
  },
};
