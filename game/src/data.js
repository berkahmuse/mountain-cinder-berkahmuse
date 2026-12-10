// Static tables for Salt and Cinder: nine volcanic regions, gear, foes, quests.
export const REGIONS = [
  'Salt Gate', 'Brine Flats', 'Ember Pines',
  'Ash Stairs', 'Cinder Chapel', 'Glass Ridge',
  'Smoke Hollow', 'Lava Cut', 'Caldera Shrine',
];
export const KIT = {
  gloves: { mark: 'v', label: 'Asbestos Gloves', use: 'walk ember tiles (e) unburned; handle the Ember Heart' },
  flask:  { mark: 'f', label: 'Brine Flask', use: 'Q: cool down and douse one lava tile into crust (=)' },
  pouch:  { mark: 'p', label: 'Salt Pouch', use: 'X: throw salt — stuns imps and ash priests for 2 turns' },
  mirror: { mark: 'm', label: 'Mirror Shield', use: 'reflects ash-priest curses; breaks the ash curse at the shrine' },
  pick:   { mark: 'k', label: 'Obsidian Pick', use: 'bump glass walls (%) to shatter a shortcut' },
  ration: { mark: '+', label: 'Salt Ration', use: 'eaten on pickup: +6 HP' },
};
export const FOES = {
  i: { label: 'cinder imp', hp: 3, dmg: 2 },
  d: { label: 'salt hound', hp: 5, dmg: 3 },
  a: { label: 'ash priest', hp: 5, dmg: 3 },
  M: { label: 'the Caldera Maw', hp: 15, dmg: 4 },
};
export const QUEST_LIST = [
  { kind: 'relic', name: 'Recover the Ember Heart',
    brief: 'Lift the Ember Heart (*) in the Caldera Shrine (region 9) with Asbestos Gloves, then escape west (<).' },
  { kind: 'curse', name: 'Break the Ash Curse',
    brief: 'Face the curse stone (*) in region 9 behind the Mirror Shield, then escape west (<).' },
  { kind: 'beast', name: 'Drive Out the Caldera Maw',
    brief: 'Beat the Maw (M) in region 9 until it dives back into the caldera, then escape west (<).' },
];
export const CLUES = {
  relic: 'Carved tablet: "The Heart burns in region 9. Bare hands die: gloves wait in the Ember Pines (3)."',
  curse: 'Carved tablet: "The ash curse breaks on a mirror. The Mirror Shield lies on Glass Ridge (6)."',
  beast: 'Carved tablet: "The Maw hates brine. Douse its lava (Q) and it will not heal there."',
};
