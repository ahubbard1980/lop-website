// Three cards that pair well with each Nexus Lord, shown once the Lord Ascends
// on the home page. `card` is the card's permanent key in the Card Editor.
// After a change here, run `node scripts/sync-pairings.mjs`: it brings the
// cards over from the game, and says when one these reasons describe changes.

export interface Pairing {
  card: string;
  /** Why they belong together. */
  why: string;
}

export const pairings: Record<string, Pairing[]> = {
  seris: [
    { card: 'Divinity::Elaria, Gracekeeper', why: 'Every time Seris heals you, Elaria puts a +1/+1 counter on a creature. Small prayers add up to a towering army.' },
    { card: 'Divinity::Gabriel, Shield of Lumoria', why: 'Seris’s Edict gains life, and Gabriel answers it: your whole army gets +1/+1 for the turn.' },
    { card: 'Divinity::Eternal of Divinity', why: 'Gain 5 life and take a big step toward 30, where her army gets +2/+2. Once she Ascends, the Djinn banishes an exhausted threat as well.' },
  ],
  curasais: [
    { card: 'Divinity::For Lumoria!', why: 'His Leadership of 3 calls three Knights in one spell, all of them ready. That’s nearly half the Knights he needs to Ascend.' },
    { card: 'Divinity::Resonate Halo', why: 'Once he Ascends, his Edict costs exactly 2 Focus. Use it each turn and every creature you control earns a +1/+1 counter.' },
    { card: 'Divinity::Seraphiel, Blade of Judgement', why: 'An Angel who is also a Knight, so he counts her too. After he Ascends, she banishes a small creature as she attacks and still stays ready to defend.' },
  ],
  maerion: [
    { card: 'Divinity::Throne of Burden', why: 'Attacks already cost your rival extra against Maerion. Now their Edicts and Ultimates do too.' },
    { card: "Divinity::Seris's Absolution", why: 'Destroy every creature. His Intelligence takes 2 off the cost and his Edict takes off another, and the spell still counts toward Ascension.' },
    { card: 'Divinity::Herald of Final Covenant', why: 'Pay its cost and Maerion Ascends on the spot, with a 6/6 that has Soar at his side and Judgement on the way.' },
  ],
  valthorian: [
    { card: 'Corruption::Eldarak, Mask of the Forgotten', why: 'Each card Valthorian tears from a rival’s hand sends you a Thrall. After he Ascends, those Thralls grow stronger.' },
    { card: 'Corruption::Fiend of Blackmar', why: 'Feed it two creatures and your rival discards two cards. With Eldarak beside it, two fresh Thralls take their place.' },
    { card: 'Corruption::Veiled Covenant', why: 'A curse with three prices: a card, a creature or 3 life. Your rival pays one each turn, and only chooses the order.' },
  ],
  mirexa: [
    { card: 'Corruption::Eternal of Corruption', why: 'It Siphons 2 as it arrives. Mark it with Blood and it Soars over the front line to Siphon again and again.' },
    { card: 'Corruption::Vorcal, Harbinger of Ashe', why: 'A 4/4 with Soar is the perfect hunter to mark. For 4 Focus, Vorcal brings a fallen one back from your Dustrealm.' },
    { card: 'Corruption::Crimson Hierophant', why: 'With Vorcal’s help, Mirexa reaches 3 Intelligence. Once she Ascends, the Hierophant then Siphons at the start of every turn.' },
  ],
  khaz: [
    { card: 'Corruption::Bone-Crest Knight', why: 'When the Knight falls, a Skeleton rises for each action your rival took that turn. Then it can climb out of your Dustrealm to fight again.' },
    { card: 'Corruption::Deathmarshal of Khaz', why: 'Khaz’s own Deathmarshal draws you a card when another of your nontoken corrupt creatures dies, and makes Reassemble cheaper for the whole army.' },
    { card: 'Corruption::Grave Giant of Umbranis', why: 'It gives every other Skeleton +1/+1 and pulls one back out of your Dustrealm. All those 1/1s become a real army.' },
  ],
  seralyth: [
    { card: "Arcane::Glacial Prison", why: 'For 2 Resonance, freeze a creature, relic or enchantment and silence it. It loses all its abilities for as long as the Frost lasts.' },
    { card: 'Arcane::Eternal of Arcane', why: 'A 4/4 with Soar that can arrive with two Frost counters for an enemy. Once Seralyth Ascends, it draws you a card as well.' },
    { card: 'Arcane::Silverdawn Skylancer', why: 'Every attack leaves Frost behind. Before Seralyth Ascends, the first Frost each turn can ready the Skylancer again.' },
  ],
  lorian: [
    { card: 'Arcane::Lyra, Codex Prodigy', why: 'Your second card each turn already lets Lorian Learn. Lyra adds a Focus, and for 4 more she hands back a chant you’ve cast.' },
    { card: 'Arcane::Scripts of the Codex', why: 'The top card of your deck comes to you every turn. Learn beforehand to leave a chant there, and you can often cast it for free.' },
    { card: 'Arcane::The Final Equation', why: 'Let Brilliance find it and you pay nothing. With Lorian’s 4 Intelligence, choose four effects, then draw three cards.' },
  ],
  aelorian: [
    { card: "Arcane::Aelorian's Vanguard", why: 'It Learns whenever it attacks, and gives a Soldier in the charge +2/+2. That’s a big step toward the 6 Attack he needs.' },
    { card: 'Arcane::Varro, Silverdawn General', why: 'The first time you Learn each turn, another Soldier joins the line. Aelorian teaches and Varro recruits.' },
    { card: 'Arcane::Silverdawn Officer', why: 'Other Soldiers get +1/+1. With Varro on the field, you have the 4 Leadership to bring an extra Soldier too.' },
  ],
  elowen: [
    { card: 'Primal::Dance of Elowen', why: 'Trade a creature to destroy an enemy’s, then grow a copy of it. It comes back as one of Elowen’s Plants, with its abilities.' },
    { card: 'Primal::Banner of Elowen', why: 'Every creature you control gets +1/+1. Suddenly all those harmless little Plants can fight.' },
    { card: 'Primal::Tecthurn, Living Mountain', why: 'A 7/7 wall that can sprout a Plant each turn you play a primal Leyline. Once Elowen Ascends, the mountain joins the attack.' },
  ],
  ragnar: [
    { card: 'Primal::Borag, the Brutal', why: 'Borag gives Ragnar the 4 Leadership he needs to Ascend. For 2 Focus he lends any creature +1/+1 and Hunt.' },
    { card: 'Primal::Highfang Berserker', why: 'Stampede, Swiftstrike and +1 Attack from Ragnar. Each time it wounds an enemy, the rest of your creatures get a +1/+1 counter.' },
    { card: 'Primal::Gravok, the Hammer', why: 'A 9/9 Ursari. Sound the Highfang Howl first and Gravok charges the moment he arrives.' },
  ],
  fraela: [
    { card: 'Primal::Primal Symbiosis', why: 'Summon creatures, then go to combat: one of them gets a +1/+1 counter for each that arrived. Fraela can pass them along.' },
    { card: 'Primal::Eternal of Primal', why: 'It hands out three +1/+1 counters as it arrives. Once Fraela Ascends, it also sends a creature to Hunt with +2/+2.' },
    { card: 'Primal::Vaeloria, Harmony Ascendant', why: 'Move your +1/+1 counters onto a champion with Soar, then spend 2 Focus to draw a card, Channel Resonance or ready two creatures.' },
  ],
  xalith: [
    { card: 'Chaos::Will of Xalith', why: 'A free roll at the start of every turn: Spawns, damage or a stampede. With Xalith’s nudge, a 2 becomes the 3 he needs.' },
    { card: 'Chaos::Herald of the Final Rift', why: 'Every roll gives your army +1/+1. After Xalith Ascends, you can turn one die into a 6 each turn.' },
    { card: 'Chaos::The Coil Unleashed', why: 'Two dice, six possible disasters, and all of them are good for you. Nudge a 5 up to a 6 and choose the one you want.' },
  ],
  drazhul: [
    { card: "Chaos::Drazhul's Command", why: 'Three Dragon Whelps in one spell. If the sky is already full, give every creature +2 Attack instead.' },
    { card: 'Chaos::Brood of Drazhul', why: 'Pay 2 life each turn for another Whelp, ready to block. Once Drazhul Ascends, the whole brood gets +1/+1.' },
    { card: 'Chaos::Idol of Fractured Fury', why: 'Sacrifice a Whelp to burn an enemy creature and the Idol gives you 1 Focus. Once Drazhul Ascends, that pays for the next Whelp.' },
  ],
  vekk: [
    { card: "Chaos::Vekk's Fury", why: 'For 2 Resonance, deal 3 damage to anything and gain 1 Focus. Aim it at your rival and Vekk moves closer to Ascending.' },
    { card: "Chaos::Dravok's Spawnlord", why: 'A 5/5 that brings another Spawn every turn. Attack with two of them and Vekk picks a creature that can’t block.' },
    { card: 'Chaos::Tyrant of the Scarlet Rift', why: 'Your rival splits their army in two, and a die decides which half may block the 7/6 charging at them.' },
  ],
};
