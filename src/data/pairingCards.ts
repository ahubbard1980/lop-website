// Made by scripts/sync-pairings.mjs from the game's published cards. Don't edit it here.

export interface PairingCard {
  name: string;
  /** Its picture, /assets/cards/pairings/<file>.webp. */
  file: string;
  type: string;
  /** What the card says, for anyone who can't see the picture. */
  text: string;
}

export const pairingCards: Record<string, PairingCard> = {
  "Divinity::Elaria, Gracekeeper": {
    "name": "Elaria, Gracekeeper",
    "file": "divinity-elaria-gracekeeper",
    "type": "Champion Creature · Human Cleric",
    "text": "Costs 4 Resonance. 2/3. Your leadership is increased by 1. When you gain life, choose a creature and put a +1/+1 counter on it. 2 Focus: Gain 1 life."
  },
  "Divinity::Gabriel, Shield of Lumoria": {
    "name": "Gabriel, Shield of Lumoria",
    "file": "divinity-gabriel-shield-of-lumoria",
    "type": "Ancient Creature · Human Knight",
    "text": "Costs 4 Resonance. 3/3. Absorb, Swiftstrike When you gain life, creatures you control get +1/+1 until end of turn. This triggers only once per turn."
  },
  "Divinity::Eternal of Divinity": {
    "name": "Djinn of Solreach",
    "file": "divinity-eternal-of-divinity",
    "type": "Creature · Elemental Genie",
    "text": "Costs 5 Resonance. 3/4. Soar, Steadfast When this is summoned, choose one: - Gain 5 life - Choose an exhausted creature and banish it for as long as this is on the field. ascendeddivinity You may choose both instead."
  },
  "Divinity::For Lumoria!": {
    "name": "For Lumoria!",
    "file": "divinity-for-lumoria",
    "type": "Chant · Ritual",
    "text": "Costs 3 Resonance. Conjure X 1/1 divine Knights with Steadfast, where X is your leadership. Those Knights enter ready."
  },
  "Divinity::Resonate Halo": {
    "name": "Resonate Halo",
    "file": "divinity-resonate-halo",
    "type": "Enchantment · Rune",
    "text": "Costs 2 Resonance. When you have spent 2 or more focus this turn, put a +1/+1 counter on each creature you control. This triggers only once each turn."
  },
  "Divinity::Seraphiel, Blade of Judgement": {
    "name": "Seraphiel, Blade of Judgement",
    "file": "divinity-seraphiel-blade-of-judgement",
    "type": "Champion Creature · Angel Knight",
    "text": "Costs 5 Resonance. 4/4. Your intelligence is increased by 1. Soar, Steadfast ascendeddivinity This gains \"When this attacks, choose an enemy creature with attack less than or equal to your intelligence and banish it.\" 1 Focus: Increase your intelligence by 1 until end of turn."
  },
  "Divinity::Throne of Burden": {
    "name": "Throne of Burden",
    "file": "divinity-throne-of-burden",
    "type": "Enchantment · Rune",
    "text": "Costs 3 Resonance. Enemy edicts and ultimates cost 1 additional focus to activate."
  },
  "Divinity::Seris's Absolution": {
    "name": "Seris's Absolution",
    "file": "divinity-seriss-absolution",
    "type": "Chant · Ritual",
    "text": "Costs 7 Resonance. This costs X less to cast, where X is half your intelligence rounded up. Destroy all creatures."
  },
  "Divinity::Herald of Final Covenant": {
    "name": "Herald of Final Covenant",
    "file": "divinity-herald-of-final-covenant",
    "type": "Creature · Harbinger",
    "text": "Costs 8 Resonance. 6/6. Soar When this is summoned, if you paid its resonance cost, you immediately ascend. Enemy Ultimates and Edicts cost 2 more Focus to activate."
  },
  "Corruption::Eldarak, Mask of the Forgotten": {
    "name": "Eldarak, Mask of the Forgotten",
    "file": "corruption-eldarak-mask-of-the-forgotten",
    "type": "Ancient Creature · Veilkin Lord",
    "text": "Costs 3 Resonance. 3/4. When an enemy discards a card, conjure a 1/1 corrupt Thrall. ascendedcorruption Other Veilkin and Thralls you control get +1/+1."
  },
  "Corruption::Fiend of Blackmar": {
    "name": "Fiend of Blackmar",
    "file": "corruption-fiend-of-blackmar",
    "type": "Creature · Demon",
    "text": "Costs 5 Resonance. 5/5. Soar, Stampede When you summon this, sacrifice two creatures. For each creature sacrificed this way, choose an enemy and they discard a card."
  },
  "Corruption::Veiled Covenant": {
    "name": "Veiled Covenant",
    "file": "corruption-veiled-covenant",
    "type": "Ancient Enchantment · Rune",
    "text": "Costs 3 Resonance. When this enters the field, curse an enemy. At the beginning of turn, the cursed enemy chooses one that hasn't been chosen yet. After all options have been chosen, sacrifice this. - Discard a card - Sacrifice a creature - Lose 3 life. ascendedcorruption The first time this would be sacrificed, reset all options instead."
  },
  "Corruption::Eternal of Corruption": {
    "name": "Shaitan of the Veil",
    "file": "corruption-eternal-of-corruption",
    "type": "Creature · Elemental Genie",
    "text": "Costs 5 Resonance. 2/4. Soar, Absorb When this is summoned, choose one: - Siphon 2. - Choose an enemy, they discard two cards. ascendedcorruption You may choose both instead."
  },
  "Corruption::Vorcal, Harbinger of Ashe": {
    "name": "Vorcal, Harbinger of Ashe",
    "file": "corruption-vorcal-harbinger-of-ashe",
    "type": "Champion Creature · Demon",
    "text": "Costs 5 Resonance. 4/4. Your intelligence is increased by 1. Soar 4 Focus: Choose a creature in your dustrealm and return it to the field with an Adrenaline counter. It is a 2/2 corrupt Thrall in addition to its other types."
  },
  "Corruption::Crimson Hierophant": {
    "name": "Crimson Hierophant",
    "file": "corruption-crimson-hierophant",
    "type": "Creature · Bloodwright",
    "text": "Costs 3 Resonance. 2/3. Absorb ascendedcorruption At the start of the turn, if your intelligence is 3 or greater, Siphon 1."
  },
  "Corruption::Bone-Crest Knight": {
    "name": "Bone-Crest Knight",
    "file": "corruption-bone-crest-knight",
    "type": "Creature · Skeleton Knight",
    "text": "Costs 5 Resonance. 3/3. Reassemble 2 (You may cast this from your dustrealm by banishing two other creature cards from your dustrealm in addition to paying its normal costs.) When this dies, conjure X 1/1 corrupt Skeletons where X is the number of actions the enemy has taken this turn."
  },
  "Corruption::Deathmarshal of Khaz": {
    "name": "Deathmarshal of Khaz",
    "file": "corruption-deathmarshal-of-khaz",
    "type": "Creature · Skeleton Knight",
    "text": "Costs 5 Resonance. 4/4. Reassemble 2. When another non-token corrupt creature you control dies, draw a card. This triggers only once per turn. Creatures with Reassemble require banishing one fewer other creature card, to a minimum of 1."
  },
  "Corruption::Grave Giant of Umbranis": {
    "name": "Grave Giant of Umbranis",
    "file": "corruption-grave-giant-of-umbranis",
    "type": "Creature · Skeleton Giant",
    "text": "Costs 6 Resonance. 5/5. Reassemble 3 (You may cast this from your dustrealm by banishing three other creature cards from your dustrealm in addition to paying its normal costs.) Other Skeletons you control have +1/+1. When this is summoned, return a Skeleton from your dustrealm to the field with cost less than or equal to your leadership."
  },
  "Arcane::Glacial Prison": {
    "name": "Seralyth's Stillness",
    "file": "arcane-glacial-prison",
    "type": "Chant · Ritual",
    "text": "Costs 2 Resonance. Choose an enemy non-leyline permanent and put a Frost counter on it. This costs 1 Resonance less if combat is the first action the enemy took this turn. The chosen permanent loses all abilities so long as it has a Frost counter on it."
  },
  "Arcane::Eternal of Arcane": {
    "name": "Marid of Eldenspire",
    "file": "arcane-eternal-of-arcane",
    "type": "Creature · Elemental Genie",
    "text": "Costs 5 Resonance. 4/4. Soar, Protection 1 When this is summoned, choose one: - Learn 2, then draw a card. - Choose an enemy creature and put two Frost counters on it. ascendedarcane You may choose both instead."
  },
  "Arcane::Silverdawn Skylancer": {
    "name": "Silverdawn Skylancer",
    "file": "arcane-silverdawn-skylancer",
    "type": "Creature · Elf Soldier Dragon",
    "text": "Costs 6 Resonance. 5/5. Soar, Protection 2. When this attacks, choose an enemy creature and put a Frost counter on it. ascendedarcane When this attacks, choose up to two enemy creatures instead."
  },
  "Arcane::Lyra, Codex Prodigy": {
    "name": "Lyra, Codex Prodigy",
    "file": "arcane-lyra-codex-prodigy",
    "type": "Champion Creature · Human Sorcerer",
    "text": "Costs 2 Resonance. 1/3. Your intelligence is increased by 1. When you draw your second card each turn, gain 1 focus. 4 Focus: Choose a chant in your dustrealm and return it to your hand."
  },
  "Arcane::Scripts of the Codex": {
    "name": "Scripts of the Codex",
    "file": "arcane-scripts-of-the-codex",
    "type": "Enchantment · Rune",
    "text": "Costs 5 Resonance. When this enters, Learn 2. At the start of turn, reveal the top card of your deck, if it's a chant you may cast it without paying its resonance cost if it is less than or equal to your intelligence, otherwise put it into your hand."
  },
  "Arcane::The Final Equation": {
    "name": "The Final Equation",
    "file": "arcane-the-final-equation",
    "type": "Chant · Ritual",
    "text": "Costs 7 Resonance. Choose one for each point of intelligence you have, you may choose one mode more than once. Then draw three cards. - Choose an enemy or enemy creature and inflict 1 damage to it. - Conjure a 1/1 arcane Illusion. Gain 1 focus."
  },
  "Arcane::Aelorian's Vanguard": {
    "name": "Aelorian's Vanguard",
    "file": "arcane-aelorians-vanguard",
    "type": "Creature · Elf Soldier",
    "text": "Costs 3 Resonance. 2/2. When this attacks, Learn 1. When one or more Soldiers you control attack, choose one of them. It gets +2/+2 until end of turn."
  },
  "Arcane::Varro, Silverdawn General": {
    "name": "Varro, Silverdawn General",
    "file": "arcane-varro-silverdawn-general",
    "type": "Champion Creature · Elf Soldier",
    "text": "Costs 4 Resonance. 3/4. Your leadership is increased by 1. The first time you Learn each turn, conjure a 1/1 arcane Elf Soldier. 2 Focus: Soldiers you control get +1/+1 until end of turn."
  },
  "Arcane::Silverdawn Officer": {
    "name": "Silverdawn Officer",
    "file": "arcane-silverdawn-officer",
    "type": "Creature · Elf",
    "text": "Costs 3 Resonance. 2/2. Other Soldiers you control have +1/+1. When this is summoned, if your leadership is 4 or greater, conjure a 1/1 arcane Elf Soldier."
  },
  "Primal::Dance of Elowen": {
    "name": "Dance of Elowen",
    "file": "primal-dance-of-elowen",
    "type": "Chant · Ritual",
    "text": "Costs 4 Resonance. As you cast this, sacrifice a non-token creature you control. Choose an enemy creature and destroy it. Conjure a copy of that creature under your control. It is a 1/1 primal Plant in addition to its other types."
  },
  "Primal::Banner of Elowen": {
    "name": "Banner of Elowen",
    "file": "primal-banner-of-elowen",
    "type": "Enchantment · Rune",
    "text": "Costs 3 Resonance. Increase your leadership by 1. Creatures you control gain +1/+1."
  },
  "Primal::Tecthurn, Living Mountain": {
    "name": "Tecthurn, Living Mountain",
    "file": "primal-tecthurn-living-mountain",
    "type": "Ancient Creature · Elemental",
    "text": "Costs 6 Resonance. 7/7. Stampede. This cannot attack, and enemy damage must be assigned to this before other blockers. The first time each turn you play a primal leyline from your hand, choose one: - Gain 1 focus. - Conjure a 0/1 primal Plant. acenddedprimal This can attack."
  },
  "Primal::Borag, the Brutal": {
    "name": "Borag, the Brutal",
    "file": "primal-borag-the-brutal",
    "type": "Champion Creature · Ursari Warrior",
    "text": "Costs 4 Resonance. 4/3. Your leadership is increased by 1. Hunt 2 Focus: Choose a creature you control, it gets +1/+1 and Hunt until end of turn."
  },
  "Primal::Highfang Berserker": {
    "name": "Highfang Berserker",
    "file": "primal-highfang-berserker",
    "type": "Creature · Ursari Warrior",
    "text": "Costs 5 Resonance. 4/4. Stampede, Swiftstrike When this deals combat damage to an enemy, put a +1/+1 counter on each other creature you control."
  },
  "Primal::Gravok, the Hammer": {
    "name": "Gravok, the Hammer",
    "file": "primal-gravok-the-hammer",
    "type": "Ancient Creature · Ursari Giant",
    "text": "Costs 8 Resonance. 9/9. Hunt, Prepared When this Hunts, excess damage that would be dealt to that creature is dealt to that creature's controller instead."
  },
  "Primal::Primal Symbiosis": {
    "name": "Primal Symbiosis",
    "file": "primal-primal-symbiosis",
    "type": "Enchantment · Rune",
    "text": "Costs 2 Resonance. At the beginning of your combat, choose a creature and put a +1/+1 counter on it for each creature that entered the field under your control this turn."
  },
  "Primal::Eternal of Primal": {
    "name": "Jann of the Oldgrowth",
    "file": "primal-eternal-of-primal",
    "type": "Creature · Elemental Genie",
    "text": "Costs 5 Resonance. 2/3. Soar, Impose When this is summoned, choose one: - Distribute three +1/+1 counters among creatures you control. - Choose a creature you control, it gets +2/+2 and Hunt until end of turn. acenddedprimal You may choose both instead."
  },
  "Primal::Vaeloria, Harmony Ascendant": {
    "name": "Vaeloria, Harmony Ascendant",
    "file": "primal-vaeloria-harmony-ascendant",
    "type": "Champion Creature · Elf Spirit",
    "text": "Costs 5 Resonance. 3/5. Your intelligence is increased by 1. Soar 2 Focus: Choose one: - Draw a card. - Channel 2 Resonance. - Ready up to two creatures you control."
  },
  "Chaos::Will of Xalith": {
    "name": "Will of Xalith",
    "file": "chaos-will-of-xalith",
    "type": "Enchantment · Rune",
    "text": "Costs 6 Resonance. At the beginning of the turn, roll a d6. For each result: 1-2: Conjure two 1/1 chaotic Spawns. 3-4: Choose an enemy creature and inflict 3 damage to it. 5-6: Creatures you control get +1/+0 and Stampede until end of turn. ascendedchaos Roll 2d6 instead."
  },
  "Chaos::Herald of the Final Rift": {
    "name": "Herald of the Final Rift",
    "file": "chaos-herald-of-the-final-rift",
    "type": "Creature · Harbinger",
    "text": "Costs 5 Resonance. 4/4. Protection 2 When you roll one or more dice, creatures you control get +1/+1 until end of turn. ascendedchaos Once during each turn, you may change a dice result to 6."
  },
  "Chaos::The Coil Unleashed": {
    "name": "The Coil Unleashed",
    "file": "chaos-the-coil-unleashed",
    "type": "Chant · Ritual",
    "text": "Costs 5 Resonance. Roll 2d6. For each result: 1 - Inflict 3 damage to each enemy creature. 2 - Each enemy loses 3 life. 3 - You draw 2 cards. 4 - Conjure an X/X chaotic Spawn where X is equal to your intelligence. 5 - You gain 3 focus. 6 - Choose one effect numbered 1-5."
  },
  "Chaos::Drazhul's Command": {
    "name": "Drazhul's Command",
    "file": "chaos-drazhuls-command",
    "type": "Chant · Ritual",
    "text": "Costs 4 Resonance. Choose one: - Conjure three 1/1 chaotic Dragon Whelps with Soar. - Creatures you control get +2/+0 until end of turn."
  },
  "Chaos::Brood of Drazhul": {
    "name": "Brood of Drazhul",
    "file": "chaos-brood-of-drazhul",
    "type": "Enchantment · Rune",
    "text": "Costs 3 Resonance. At the beginning of turn, you may pay 2 life. If you do, conjure a 1/1 chaotic Dragon Whelp with Soar. Dragon Whelps you control have Prepared. ascendedchaos Dragon Whelps you control get +1/+1."
  },
  "Chaos::Idol of Fractured Fury": {
    "name": "Idol of Fractured Fury",
    "file": "chaos-idol-of-fractured-fury",
    "type": "Enchantment · Rune",
    "text": "Costs 2 Resonance. When one or more creatures you control die, gain 1 focus. This triggers once per turn."
  },
  "Chaos::Vekk's Fury": {
    "name": "Vekk's Fury",
    "file": "chaos-vekks-fury",
    "type": "Chant · Ritual",
    "text": "Costs 2 Resonance. Choose an enemy or creature and inflict 3 damage to it. Gain 1 focus."
  },
  "Chaos::Dravok's Spawnlord": {
    "name": "Dravok's Spawnlord",
    "file": "chaos-dravoks-spawnlord",
    "type": "Creature · Spawn Beast",
    "text": "Costs 7 Resonance. 5/5. Impose When this is summoned and at the beginning of the turn, conjure a 1/1 chaotic Spawn. ascendedchaos If a Spawn you control would inflict combat damage to a creature, prevent that damage and put that many -1/-1 Mutate counters on that creature instead."
  },
  "Chaos::Tyrant of the Scarlet Rift": {
    "name": "Tyrant of the Scarlet Rift",
    "file": "chaos-tyrant-of-the-scarlet-rift",
    "type": "Creature · Giant Elemental",
    "text": "Costs 8 Resonance. 7/6. Rush, Stampede When this attacks, the enemy separates their creatures into an odd pile and even pile, then roll a d6. Only creatures in the pile matching the result can block this turn. Other effects cannot modify or reroll this result. ascendedchaos You may reroll the dice and choose one of the results."
  }
};
