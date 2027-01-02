// Persistent meta-progression module for K-26 (localStorage-backed)
(() => {
  const STORAGE_KEY = 'k26_profile_v1';

  const RARITIES = {
    common:    { label: 'COMMON',    color: '#9aa7b0', unlockLv: 1 },
    uncommon:  { label: 'UNCOMMON',  color: '#4ade80', unlockLv: 5 },
    rare:      { label: 'RARE',      color: '#38bdf8', unlockLv: 10 },
    epic:      { label: 'EPIC',      color: '#c084fc', unlockLv: 18 },
    legendary: { label: 'LEGENDARY', color: '#fb923c', unlockLv: 28 },
    mythic:    { label: 'MYTHIC',    color: '#ff3b6b', unlockLv: 40 },
  };

  // 30 Skins — 5 distinct designs per rarity tier
  const SKINS = [
    // COMMON (LV 1)
    { id: 'night_guard',    name: 'Night Guard',      rarity: 'common', price: 0,    body: '#3a6e7c', trim: '#1f3f4a', visor: '#a8e6f0', beam: 'rgba(255,232,165,0.22)', spark: '#ffe18a', style: 'cap' },
    { id: 'boiler_tech',    name: 'Boiler Tech',      rarity: 'common', price: 200,  body: '#5c6b73', trim: '#a65e3a', visor: '#ffd29d', beam: 'rgba(255,205,130,0.22)', spark: '#ffcf82', style: 'helmet' },
    { id: 'hall_janitor',   name: 'Hall Janitor',     rarity: 'common', price: 220,  body: '#4e6349', trim: '#2d3b2a', visor: '#d9ead3', beam: 'rgba(235,245,235,0.22)', spark: '#e6ffe6', style: 'cap' },
    { id: 'intake_clerk',   name: 'Intake Clerk',     rarity: 'common', price: 260,  body: '#636873', trim: '#383c45', visor: '#f0ece1', beam: 'rgba(255,245,220,0.22)', spark: '#fff1cc', style: 'visor' },
    { id: 'dock_watch',     name: 'Dock Watch',       rarity: 'common', price: 300,  body: '#2a4563', trim: '#162638', visor: '#9bd1f5', beam: 'rgba(185,225,255,0.22)', spark: '#bde0ff', style: 'cap' },

    // UNCOMMON (LV 5)
    { id: 'hazmat_bio',     name: 'Hazmat Bio-Unit',  rarity: 'uncommon', price: 550, body: '#d4b43a', trim: '#2a2d24', visor: '#52ff9b', beam: 'rgba(130,255,150,0.24)', spark: '#86efac', style: 'mask' },
    { id: 'cryo_eng',       name: 'Cryo Engineer',    rarity: 'uncommon', price: 600, body: '#c8dce6', trim: '#356075', visor: '#66f0ff', beam: 'rgba(135,235,255,0.24)', spark: '#8be9ff', style: 'helmet' },
    { id: 'field_medic',    name: 'Field Medic',      rarity: 'uncommon', price: 650, body: '#dfe8e5', trim: '#c93c4e', visor: '#8effc1', beam: 'rgba(160,255,205,0.24)', spark: '#98ffc7', style: 'helmet' },
    { id: 'fuse_runner',    name: 'Fuse Runner',      rarity: 'uncommon', price: 720, body: '#a8603a', trim: '#2c2523', visor: '#ffe07a', beam: 'rgba(255,215,115,0.24)', spark: '#ffd97d', style: 'visor' },
    { id: 'riot_trainee',   name: 'Riot Trainee',     rarity: 'uncommon', price: 800, body: '#5a5f4c', trim: '#22261e', visor: '#e2e8f0', beam: 'rgba(225,235,245,0.24)', spark: '#e2e8f0', style: 'armor' },

    // RARE (LV 10)
    { id: 'abyss_diver',    name: 'Abyss Diver',      rarity: 'rare', price: 1100, body: '#1e6e7a', trim: '#0d3138', visor: '#5cf2ff', beam: 'rgba(85,235,255,0.26)', spark: '#66f2ff', style: 'helmet' },
    { id: 'metro_stalker',  name: 'Metro Stalker',    rarity: 'rare', price: 1250, body: '#374859', trim: '#19222b', visor: '#7dd3fc', beam: 'rgba(115,195,255,0.26)', spark: '#7dd3fc', style: 'cape' },
    { id: 'thermal_scout',  name: 'Thermal Scout',    rarity: 'rare', price: 1400, body: '#8f4726', trim: '#2f1a10', visor: '#ffb703', beam: 'rgba(255,180,95,0.26)', spark: '#ffbd69', style: 'visor' },
    { id: 'signal_spec',    name: 'Signal Spec',      rarity: 'rare', price: 1550, body: '#3b3c7a', trim: '#1b1b3d', visor: '#60a5fa', beam: 'rgba(105,175,255,0.26)', spark: '#6eb5ff', style: 'mask' },
    { id: 'flood_warden',   name: 'Flood Warden',     rarity: 'rare', price: 1750, body: '#236b63', trim: '#0f302c', visor: '#5eead4', beam: 'rgba(94,234,212,0.26)', spark: '#5eead4', style: 'armor' },

    // EPIC (LV 18)
    { id: 'chapel_exorcist',name: 'Chapel Exorcist',  rarity: 'epic', price: 2200, body: '#2c2930', trim: '#d4a64a', visor: '#fff0bd', beam: 'rgba(255,238,185,0.28)', spark: '#ffe9a8', style: 'halo' },
    { id: 'neon_surgeon',   name: 'Neon Surgeon',     rarity: 'epic', price: 2450, body: '#1f1d2b', trim: '#d946ef', visor: '#ff70c8', beam: 'rgba(255,115,215,0.28)', spark: '#ff7dd8', style: 'mask' },
    { id: 'plague_courier', name: 'Plague Courier',   rarity: 'epic', price: 2700, body: '#33422b', trim: '#b59449', visor: '#bef264', beam: 'rgba(190,242,100,0.28)', spark: '#c8ff6e', style: 'cape' },
    { id: 'static_priest',  name: 'Static Priest',    rarity: 'epic', price: 2950, body: '#493c66', trim: '#cbd5e1', visor: '#e9d5ff', beam: 'rgba(216,180,254,0.28)', spark: '#d8b4fe', style: 'halo' },
    { id: 'vault_enforcer', name: 'Vault Enforcer',   rarity: 'epic', price: 3200, body: '#2d353b', trim: '#22c55e', visor: '#86efac', beam: 'rgba(74,222,128,0.28)', spark: '#5ef2a8', style: 'armor' },

    // LEGENDARY (LV 28)
    { id: 'red_sector',     name: 'Red Sector',       rarity: 'legendary', price: 4200, body: '#9e1f2f', trim: '#1d1215', visor: '#ffbe3d', beam: 'rgba(255,135,70,0.3)', spark: '#ff904d', style: 'armor' },
    { id: 'solar_warden',   name: 'Solar Warden',     rarity: 'legendary', price: 4600, body: '#1f1c18', trim: '#f5b301', visor: '#fff08a', beam: 'rgba(255,220,90,0.32)', spark: '#ffe066', style: 'halo' },
    { id: 'ghost_protocol', name: 'Ghost Protocol',   rarity: 'legendary', price: 5000, body: '#2c5364', trim: '#7ef9ff', visor: '#e0ffff', beam: 'rgba(130,250,255,0.3)', spark: '#8bfbff', style: 'cape' },
    { id: 'blood_marshal',  name: 'Blood Marshal',    rarity: 'legendary', price: 5500, body: '#59121e', trim: '#e6d8c5', visor: '#ff5268', beam: 'rgba(255,82,104,0.3)', spark: '#ff5c72', style: 'horns' },
    { id: 'iron_seraph',    name: 'Iron Seraph',      rarity: 'legendary', price: 6000, body: '#d8dde6', trim: '#eab308', visor: '#fef08a', beam: 'rgba(255,240,145,0.32)', spark: '#ffed85', style: 'halo' },

    // MYTHIC (LV 40)
    { id: 'ichor_host',     name: 'Ichor Host',       rarity: 'mythic', price: 8000,  body: '#15101c', trim: '#ff3b6b', visor: '#e879f9', beam: 'rgba(232,100,255,0.34)', spark: '#e879f9', style: 'horns' },
    { id: 'abyss_sovereign',name: 'Abyss Sovereign',  rarity: 'mythic', price: 9000,  body: '#0c1824', trim: '#2dd4bf', visor: '#99f6e4', beam: 'rgba(45,212,191,0.34)', spark: '#5eead4', style: 'cape' },
    { id: 'crimson_eclipse',name: 'Crimson Eclipse',  rarity: 'mythic', price: 10000, body: '#0f0b0c', trim: '#ff5722', visor: '#ff1744', beam: 'rgba(255,80,45,0.34)', spark: '#ff6b4a', style: 'halo' },
    { id: 'pale_hollow',    name: 'Pale Hollow',      rarity: 'mythic', price: 11500, body: '#e5e0dc', trim: '#581c2b', visor: '#ff2a55', beam: 'rgba(255,235,240,0.34)', spark: '#ffd6e0', style: 'horns' },
    { id: 'sector_zero',    name: 'Sector Zero Apex', rarity: 'mythic', price: 13000, body: '#1a1129', trim: '#38bdf8', visor: '#ff4d94', beam: 'rgba(180,120,255,0.34)', spark: '#c084fc', style: 'armor' },
  ];

  const DAILY_REWARDS = [
    { day: 1, credits: 15,  xp: 30 },
    { day: 2, credits: 25,  xp: 45 },
    { day: 3, credits: 35,  xp: 60 },
    { day: 4, credits: 50,  xp: 80 },
    { day: 5, credits: 70,  xp: 100 },
    { day: 6, credits: 95,  xp: 130 },
    { day: 7, credits: 150, xp: 200 },
  ];

  // Permanent Tech Lab Perks (Credits sink for real progression)
  const LAB_PERKS = [
    { id: 'hp',     name: 'Reinforced Vest',    icon: '🛡️', desc: '+12 Max HP per level',          max: 5, baseCost: 120, step: 90 },
    { id: 'speed',  name: 'Combat Boots',       icon: '👢', desc: '+4% Move Speed per level',      max: 5, baseCost: 140, step: 110 },
    { id: 'sonar',  name: 'Overclocked Sonar',  icon: '📡', desc: '-0.25s Sonar CD per level',     max: 5, baseCost: 160, step: 120 },
    { id: 'beam',   name: 'High-Beam Battery',  icon: '🔋', desc: '+8% Flashlight DPS per level',  max: 5, baseCost: 180, step: 140 },
    { id: 'hazard', name: 'Hazard Pay Contract',icon: '💼', desc: '+8% Credits Earned per level',  max: 5, baseCost: 220, step: 160 },
  ];

  const MISSION_POOL = [
    { id: 'kills_60',    title: 'Clear the Hallway',    desc: 'Burn 60 horrors across your shifts',     stat: 'kills',     target: 60,  credits: 35, xp: 65 },
    { id: 'kills_150',   title: 'Heavy Containment',    desc: 'Burn 150 horrors across your shifts',    stat: 'kills',     target: 150, credits: 65, xp: 120 },
    { id: 'kills_300',   title: 'Purge Protocol',       desc: 'Burn 300 horrors across your shifts',    stat: 'kills',     target: 300, credits: 110, xp: 190 },
    { id: 'breaker_2',   title: 'Power Engineer',       desc: 'Restore 2 Breaker Boxes in blackouts',   stat: 'breakers',  target: 2,   credits: 45, xp: 80 },
    { id: 'breaker_4',   title: 'Grid Master',          desc: 'Restore 4 Breaker Boxes in blackouts',   stat: 'breakers',  target: 4,   credits: 80, xp: 140 },
    { id: 'medkit_2',    title: 'Field Scavenger',      desc: 'Collect 2 First-Aid Medkits',            stat: 'medkits',   target: 2,   credits: 30, xp: 55 },
    { id: 'medkit_5',    title: 'Emergency Medic',      desc: 'Collect 5 First-Aid Medkits',            stat: 'medkits',   target: 5,   credits: 60, xp: 105 },
    { id: 'boss_1',      title: 'Apex Hunter',          desc: 'Defeat 1 Boss Horror',                   stat: 'bosses',    target: 1,   credits: 70, xp: 130 },
    { id: 'boss_2',      title: 'Boss Breaker',         desc: 'Defeat 2 Boss Horrors',                  stat: 'bosses',    target: 2,   credits: 120, xp: 210 },
    { id: 'survive_180', title: 'Night Watch',          desc: 'Survive 03:00 in a single shift',        stat: 'bestTime',  target: 180, credits: 40, xp: 75 },
    { id: 'survive_360', title: 'Deep Shift',           desc: 'Survive 06:00 in a single shift',        stat: 'bestTime',  target: 360, credits: 75, xp: 135 },
    { id: 'survive_600', title: 'Dawn Watcher',         desc: 'Survive 10:00 in a single shift',        stat: 'bestTime',  target: 600, credits: 130, xp: 220 },
    { id: 'runs_2',      title: 'Double Shift',         desc: 'Complete 2 shifts today',                stat: 'runs',      target: 2,   credits: 30, xp: 60 },
    { id: 'runs_4',      title: 'Overtime Guard',       desc: 'Complete 4 shifts today',                stat: 'runs',      target: 4,   credits: 65, xp: 120 },
  ];

  const ACHIEVEMENTS = [
    { id: 'first_shift',  name: 'Clocked In',         desc: 'Finish your first shift',               credits: 20,  xp: 40,  check: (p) => p.stats.runs >= 1 },
    { id: 'runs_10',      name: 'Veteran Guard',      desc: 'Complete 10 total shifts',              credits: 60,  xp: 110, check: (p) => p.stats.runs >= 10 },
    { id: 'runs_25',      name: 'Sector Legend',      desc: 'Complete 25 total shifts',              credits: 130, xp: 240, check: (p) => p.stats.runs >= 25 },
    { id: 'kills_100',    name: 'Exterminator',       desc: 'Reach 100 best kills in one shift',     credits: 45,  xp: 80,  check: (p) => p.stats.bestKills >= 100 },
    { id: 'kills_250',    name: 'Ward Cleaner',       desc: 'Reach 250 best kills in one shift',     credits: 90,  xp: 160, check: (p) => p.stats.bestKills >= 250 },
    { id: 'kills_500',    name: 'Human Beacon',       desc: 'Reach 500 best kills in one shift',     credits: 180, xp: 300, check: (p) => p.stats.bestKills >= 500 },
    { id: 'breaker_5',    name: 'Grid Keeper',        desc: 'Restore 5 Breaker Boxes total',         credits: 50,  xp: 90,  check: (p) => p.stats.blackoutsCleared >= 5 },
    { id: 'breaker_15',   name: 'Master Electrician', desc: 'Restore 15 Breaker Boxes total',        credits: 120, xp: 210, check: (p) => p.stats.blackoutsCleared >= 15 },
    { id: 'medkit_10',    name: 'Field Surgeon',      desc: 'Collect 10 Medkits total',              credits: 45,  xp: 80,  check: (p) => (p.stats.medkitsCollected || 0) >= 10 },
    { id: 'boss_1',       name: 'Boss Slayer',        desc: 'Defeat your first Boss Horror',         credits: 75,  xp: 140, check: (p) => (p.stats.bossesKilled || 0) >= 1 },
    { id: 'boss_5',       name: 'Warden Breaker',     desc: 'Defeat 5 Boss Horrors total',           credits: 150, xp: 260, check: (p) => (p.stats.bossesKilled || 0) >= 5 },
    { id: 'boss_15',      name: 'Apex Predator',      desc: 'Defeat 15 Boss Horrors total',          credits: 260, xp: 420, check: (p) => (p.stats.bossesKilled || 0) >= 15 },
    { id: 'win_1',        name: 'Saw the Dawn',       desc: 'Survive to 10:00 and win a shift',      credits: 100, xp: 200, check: (p) => p.stats.victories >= 1 },
    { id: 'win_5',        name: 'Daybreak Hero',      desc: 'Win 5 shifts to Dawn',                  credits: 200, xp: 350, check: (p) => p.stats.victories >= 5 },
    { id: 'skins_3',      name: 'Sharp Dressed',      desc: 'Own 3 different skins',                 credits: 40,  xp: 75,  check: (p) => p.ownedSkins.length >= 3 },
    { id: 'skins_10',     name: 'Armory Collector',   desc: 'Own 10 different skins',                credits: 120, xp: 220, check: (p) => p.ownedSkins.length >= 10 },
    { id: 'skins_20',     name: 'Vault Curator',      desc: 'Own 20 different skins',                credits: 240, xp: 400, check: (p) => p.ownedSkins.length >= 20 },
    { id: 'badges_3',     name: 'Badge Hunter',       desc: 'Own 3 profile badges',                  credits: 40,  xp: 75,  check: (p) => (p.ownedAvatars || []).length >= 3 },
    { id: 'badges_10',    name: 'Emblem Master',      desc: 'Own 10 profile badges',                 credits: 120, xp: 220, check: (p) => (p.ownedAvatars || []).length >= 10 },
    { id: 'lore_3',       name: 'Archivist',          desc: 'Find 3 Sector 09 Lore Notes',           credits: 45,  xp: 85,  check: (p) => (p.lore || []).length >= 3 },
    { id: 'lore_10',      name: 'Truth Seeker',       desc: 'Collect all 10 Lore Notes',             credits: 180, xp: 320, check: (p) => (p.lore || []).length >= 10 },
    { id: 'acct_5',       name: 'Uncommon Clearance', desc: 'Reach Account LV 5',                    credits: 35,  xp: 60,  check: (p) => p.level >= 5 },
    { id: 'acct_10',          name: 'Rare Clearance',       desc: 'Reach Account LV 10',                   credits: 75,  xp: 120, check: (p) => p.level >= 10 },
    { id: 'lab_3',            name: 'Field Upgraded',       desc: 'Buy 3 Tech Lab perk levels',            credits: 50,  xp: 90,  check: (p) => Object.values(p.lab || {}).reduce((a, b) => a + b, 0) >= 3 },
    { id: 'first_escape',     name: 'First Escape',         desc: 'Extract or survive to Dawn once',       credits: 90,  xp: 170, check: (p) => (p.stats.victories || 0) >= 1 },
    { id: 'monster_survivor', name: 'Monster Survivor',     desc: 'Eliminate 500 horrors total',           credits: 130, xp: 240, check: (p) => (p.stats.totalKills || 0) >= 500 },
    { id: 'secret_finder',    name: 'Secret Finder',        desc: 'Claim a classified Secret Mission',     credits: 120, xp: 210, check: (p) => p.missionBoard && p.missionBoard.claimed && (p.missionBoard.claimed.sc_1 || p.missionBoard.claimed.sc_2 || p.missionBoard.claimed.sc_3) },
    { id: 'master_explorer',  name: 'Master Explorer',      desc: 'Discover 6 Sector 09 Lore Notes',       credits: 110, xp: 200, check: (p) => (p.lore || []).length >= 6 },
    { id: 'nights_100',       name: '100 Nights Survived',  desc: 'Complete 100 total shifts in K-26',     credits: 500, xp: 900, check: (p) => (p.stats.runs || 0) >= 100 },
  ];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const LORE_NOTES = [
    { id: 'log_01', title: 'LOG #01 — First Leak',       text: 'Basement valves burst at 02:14. Black ichor seeped up through the chapel floor drains.' },
    { id: 'log_02', title: 'LOG #02 — Light Burns',      text: 'The things recoil from halogen bulbs. Standard night-shift torches actually sear their tissue.' },
    { id: 'log_03', title: 'LOG #03 — Sonar Echo',       text: 'Motion pingers show their silhouettes right through concrete. Never walk a blind corner.' },
    { id: 'log_04', title: 'LOG #04 — The Stalker',      text: 'When the breaker trips, it wakes. Do not fight it—restore power to force it back.' },
    { id: 'log_05', title: 'LOG #05 — Ichor Mutations',  text: 'Guards who touched the shard grew stronger—and started hearing whispers through the walls.' },
    { id: 'log_06', title: 'LOG #06 — The Welder',       text: 'Chief Foreman disappeared in Boiler 4. We heard his torch firing blindly in the dark.' },
    { id: 'log_07', title: 'LOG #07 — Drowned Matron',   text: 'She stays inside the flooded wing. Every ripple brings more crawlers out of the grates.' },
    { id: 'log_08', title: 'LOG #08 — Mimic Units',      text: 'Twice now a glowing breaker box wasn’t a breaker. Check your radar before touching one.' },
    { id: 'log_09', title: 'LOG #09 — Shadow Dashers',   text: 'If you blink or turn your beam away, they move three times faster. Keep them pinned.' },
    { id: 'log_10', title: 'LOG #10 — Project K-26',     text: 'Sector 09 was never a hospital. It was a lockbox. You are the last shift keeping it shut.' },
  ];

  const BOOSTS = [
    { id: 'cr2x',    name: '2× Credits',      icon: '💰', price: 90,  desc: 'Double Credits earned on your next shift.' },
    { id: 'xp2x',    name: '2× Account XP',   icon: '⭐', price: 90,  desc: 'Double Account XP earned on your next shift.' },
    { id: 'hp40',    name: '+40 Start HP',    icon: '❤️', price: 70,  desc: 'Start your next shift with +40 Max HP.' },
    { id: 'beam30',  name: 'Overcharge Beam', icon: '🔦', price: 100, desc: '+30% Flashlight burn DPS for the full shift.' },
    { id: 'sonar35', name: 'Sonar Radar+',    icon: '📡', price: 80,  desc: '-35% Sonar cooldown for the full shift.' },
    { id: 'medpack', name: 'Medkit Pack',     icon: '🩹', price: 60,  desc: 'Spawns 3 extra Medkits right near you at start.' },
  ];

  function generateRandomCallsign() {
    const prefixes = [
      'WARDEN', 'ECHO', 'SHADOW', 'HOLLOW', 'SPECTER', 'RAVEN',
      'PHANTOM', 'VORTEX', 'CIPHER', 'DREAD', 'ASH', 'ZERO',
      'PULSE', 'SHADE', 'FROST', 'EMBER', 'WRAITH', 'STATIC',
    ];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = String(Math.floor(10 + Math.random() * 89));
    return `${p}-${num}`;
  }

  const INV_SIZE = 12;
  const INV_ITEMS = {
    medkit:   { id: 'medkit',   name: 'Medkit',          icon: '🩹', cat: 'medical',  stack: 5,  desc: 'Field trauma kit. Restores +30 HP immediately.' },
    battery:  { id: 'battery',  name: 'Power Cell',      icon: '🔋', cat: 'utility',  stack: 5,  desc: 'High-density battery. Recharges flashlight by +45%.' },
    keycard:  { id: 'keycard',  name: 'Sector Keycard',  icon: '🗝️', cat: 'key',      stack: 3,  desc: 'Opens Supply Crates silently without alerting horrors.' },
    ammo:     { id: 'ammo',     name: 'Taser Charge',    icon: '⚡', cat: 'ammo',     stack: 8,  desc: 'Overcharge capacitor. Triggers an instant 3-target shock burst.' },
    document: { id: 'document', name: 'Sector Report',   icon: '📄', cat: 'document', stack: 10, desc: 'Classified Sector 09 document. Grants +12 CR & +35 XP.' },
    core:     { id: 'core',     name: 'Ichor Core',      icon: '🔮', cat: 'quest',    stack: 5,  desc: 'Special boss relic. Extract for +25 CR & +60 Account XP.' },
    scrap:    { id: 'scrap',    name: 'Crafting Scrap',  icon: '⚙️', cat: 'material', stack: 20, desc: 'Salvaged alloy. Used to craft survival gear at the workbench.' },
    trap:     { id: 'trap',     name: 'Shock Trap',      icon: '🪤', cat: 'trap',     stack: 5,  desc: 'Deploys an armed floor trap that stuns & burns pursuing horrors.' },
    decoy:    { id: 'decoy',    name: 'Noise Decoy',     icon: '🔊', cat: 'utility',  stack: 5,  desc: 'Deploys a beeping lure that distracts nearby horrors & Stalker for 6s.' },
  };

  const CRAFT_RECIPES = [
    { id: 'medkit',  name: 'Medkit',         icon: '🩹', unlockLv: 1, timeMs: 900,  cost: { scrap: 2 },             desc: 'Restores +30 HP immediately.' },
    { id: 'battery', name: 'Power Cell',     icon: '🔋', unlockLv: 1, timeMs: 900,  cost: { scrap: 2 },             desc: 'Recharges flashlight by +45%.' },
    { id: 'trap',    name: 'Shock Trap',     icon: '🪤', unlockLv: 1, timeMs: 1200, cost: { scrap: 2 },             desc: 'Stuns & burns pursuing horrors.' },
    { id: 'decoy',   name: 'Noise Decoy',    icon: '🔊', unlockLv: 2, timeMs: 1400, cost: { scrap: 2, battery: 1 }, desc: 'Lures monsters & Stalker away for 6s.' },
    { id: 'ammo',    name: 'Taser Charge',   icon: '⚡', unlockLv: 3, timeMs: 1600, cost: { scrap: 2, battery: 1 }, desc: '3-target shock burst capacitor.' },
    { id: 'keycard', name: 'Sector Keycard', icon: '🗝️', unlockLv: 5, timeMs: 2000, cost: { scrap: 4, core: 1 },    desc: 'Silently opens Supply Crates.' },
  ];

  function defaultInventory() {
    const slots = Array(INV_SIZE).fill(null);
    slots[0] = { id: 'medkit', qty: 1 };
    slots[1] = { id: 'battery', qty: 1 };
    slots[2] = { id: 'trap', qty: 1 };
    slots[3] = { id: 'scrap', qty: 2 };
    return slots;
  }

  function defaultProfile() {
    return {
      name: generateRandomCallsign(),
      credits: 25,
      xp: 0,
      level: 1,
      ownedSkins: ['night_guard'],
      equippedSkin: 'night_guard',
      ownedAvatars: ['night_guard'],
      equippedAvatar: 'night_guard',
      boosts: {},
      inventory: defaultInventory(),
      dailyStreak: 0,
      lastDailyDate: '',
      lab: {},
      missionDate: '',
      missions: [],
      achievements: [],
      lore: [],
      lastFreeCapsuleDate: '',
      stats: {
        runs: 0,
        victories: 0,
        bestTime: 0,
        bestKills: 0,
        bestLevel: 1,
        totalCredits: 25,
        blackoutsCleared: 0,
        bossesKilled: 0,
        medkitsCollected: 0,
      },
      history: [],
    };
  }

  function normalizeProfile(parsed, fallbackCode = '') {
    const base = defaultProfile();
    if (!parsed || typeof parsed !== 'object') return base;
    const ownedSkins = Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length
      ? [...new Set(['night_guard', ...parsed.ownedSkins.filter((s) => typeof s === 'string')])]
      : ['night_guard'];
    const ownedAvatars = Array.isArray(parsed.ownedAvatars) && parsed.ownedAvatars.length
      ? [...new Set(['night_guard', ...parsed.ownedAvatars.filter((s) => typeof s === 'string')])]
      : ['night_guard'];
    const safeCredits = Math.max(0, Math.floor(Number(parsed.credits) || 0));
    const safeXp = Math.max(0, Math.floor(Number(parsed.xp) || 0));
    const safeLevel = Math.max(1, Math.floor(Number(parsed.level) || 1));
    const cleanName = typeof parsed.name === 'string' && parsed.name.trim()
      ? parsed.name.trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16) || base.name
      : base.name;
    return {
      ...base,
      ...parsed,
      name: cleanName,
      credits: safeCredits,
      xp: safeXp,
      level: safeLevel,
      syncCode: fallbackCode || (typeof parsed.syncCode === 'string' ? parsed.syncCode : ''),
      ownedSkins,
      ownedAvatars,
      equippedSkin: ownedSkins.includes(parsed.equippedSkin) ? parsed.equippedSkin : 'night_guard',
      equippedAvatar: ownedAvatars.includes(parsed.equippedAvatar) ? parsed.equippedAvatar : 'night_guard',
      lab: parsed.lab && typeof parsed.lab === 'object' ? parsed.lab : {},
      boosts: parsed.boosts && typeof parsed.boosts === 'object' ? parsed.boosts : {},
      inventory: Array.isArray(parsed.inventory) && parsed.inventory.length === INV_SIZE
        ? parsed.inventory.map((s) => (s && INV_ITEMS[s.id] && s.qty > 0 ? { id: s.id, qty: Math.min(INV_ITEMS[s.id].stack, Math.floor(s.qty)) } : null))
        : defaultInventory(),
      missions: Array.isArray(parsed.missions) ? parsed.missions : [],
      missionBoard: parsed.missionBoard && typeof parsed.missionBoard === 'object'
        ? {
            weekKey: typeof parsed.missionBoard.weekKey === 'string' ? parsed.missionBoard.weekKey : '',
            progress: parsed.missionBoard.progress && typeof parsed.missionBoard.progress === 'object' ? parsed.missionBoard.progress : {},
            claimed: parsed.missionBoard.claimed && typeof parsed.missionBoard.claimed === 'object' ? parsed.missionBoard.claimed : {},
          }
        : { weekKey: '', progress: {}, claimed: {} },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      lore: Array.isArray(parsed.lore) ? parsed.lore : [],
      lastFreeCapsuleDate: typeof parsed.lastFreeCapsuleDate === 'string' ? parsed.lastFreeCapsuleDate : '',
      stats: { ...base.stats, ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}) },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 15) : [],
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProfile();
      return normalizeProfile(JSON.parse(raw));
    } catch {
      return defaultProfile();
    }
  }

  let profile = loadProfile();

  function saveProfile() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }

  function xpForNextLevel(lv) {
    return Math.round(90 + (lv - 1) * 48 + Math.pow(lv - 1, 1.28) * 14);
  }

  function checkAndEmitAchievements() {
    const newlyUnlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (!profile.achievements.includes(a.id) && a.check(profile)) {
        profile.achievements.push(a.id);
        addXpAndCredits(a.xp, a.credits);
        newlyUnlocked.push(a);
      }
    }
    if (newlyUnlocked.length) {
      saveProfile();
      if (typeof window.onK26Achievement === 'function') {
        newlyUnlocked.forEach((a) => window.onK26Achievement(a));
      }
    }
    return newlyUnlocked;
  }

  function addXpAndCredits(xpGain, creditGain) {
    const safeXp = Math.max(0, Math.floor(Number(xpGain) || 0));
    const safeCr = Math.max(0, Math.floor(Number(creditGain) || 0));
    profile.credits += safeCr;
    profile.stats.totalCredits = (Number(profile.stats.totalCredits) || 0) + safeCr;
    profile.xp += safeXp;
    let levelsGained = 0;
    let bonusCredits = 0;
    while (profile.xp >= xpForNextLevel(profile.level)) {
      profile.xp -= xpForNextLevel(profile.level);
      profile.level++;
      levelsGained++;
      profile.credits += 15;
      profile.stats.totalCredits += 15;
      bonusCredits += 15;
    }
    saveProfile();
    return { levelsGained, bonusCredits };
  }

  function getSkin(id = profile.equippedSkin) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  function setName(raw) {
    const clean = (raw || '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16);
    profile.name = clean || generateRandomCallsign();
    saveProfile();
    return profile.name;
  }

  function canClaimDaily() {
    return profile.lastDailyDate !== todayStr();
  }

  function getNextDailyIndex() {
    if (profile.lastDailyDate === yesterdayStr()) {
      return profile.dailyStreak % DAILY_REWARDS.length;
    }
    if (profile.lastDailyDate === todayStr()) {
      return (profile.dailyStreak - 1 + DAILY_REWARDS.length) % DAILY_REWARDS.length;
    }
    return 0;
  }

  function claimDaily() {
    if (!canClaimDaily()) return null;
    if (profile.lastDailyDate === yesterdayStr()) {
      profile.dailyStreak = (profile.dailyStreak % DAILY_REWARDS.length) + 1;
    } else {
      profile.dailyStreak = 1;
    }
    profile.lastDailyDate = todayStr();
    const reward = DAILY_REWARDS[profile.dailyStreak - 1];
    const lvlInfo = addXpAndCredits(reward.xp, reward.credits);
    return { reward, ...lvlInfo };
  }

  function buyBoost(boostId) {
    const b = BOOSTS.find((x) => x.id === boostId);
    if (!b) return { ok: false, msg: 'Boost not found' };
    if (profile.credits < b.price) return { ok: false, msg: `Need ${b.price - profile.credits} more CR` };
    profile.credits -= b.price;
    if (!profile.boosts) profile.boosts = {};
    profile.boosts[boostId] = (profile.boosts[boostId] || 0) + 1;
    saveProfile();
    return { ok: true, boost: b, count: profile.boosts[boostId] };
  }

  function consumeRunBoosts() {
    if (!profile.boosts) profile.boosts = {};
    const active = {};
    for (const b of BOOSTS) {
      if ((profile.boosts[b.id] || 0) > 0) {
        active[b.id] = true;
        profile.boosts[b.id]--;
      }
    }
    saveProfile();
    return active;
  }

  function getTotalBoostCount() {
    return Object.values(profile.boosts || {}).reduce((a, b) => a + b, 0);
  }

  function getAvatarPrice(skin) {
    if (skin.id === 'night_guard') return 0;
    const map = { common: 60, uncommon: 140, rare: 280, epic: 550, legendary: 1000, mythic: 1800 };
    return map[skin.rarity] || 100;
  }

  function buyOrEquipAvatar(skinId) {
    const skin = getSkin(skinId);
    if (!skin) return { ok: false, msg: 'Badge not found' };
    if (!Array.isArray(profile.ownedAvatars)) profile.ownedAvatars = ['night_guard'];
    if (profile.ownedAvatars.includes(skin.id)) {
      profile.equippedAvatar = skin.id;
      saveProfile();
      return { ok: true, action: 'equipped', skin };
    }
    const reqLv = RARITIES[skin.rarity].unlockLv;
    if (profile.level < reqLv) {
      return { ok: false, msg: `Requires Account LV ${reqLv}` };
    }
    const price = getAvatarPrice(skin);
    if (profile.credits < price) {
      return { ok: false, msg: `Need ${price - profile.credits} more CR` };
    }
    profile.credits -= price;
    profile.ownedAvatars.push(skin.id);
    profile.equippedAvatar = skin.id;
    saveProfile();
    checkAndEmitAchievements();
    return { ok: true, action: 'bought', skin };
  }

  function setAvatar(skinId) {
    if (!Array.isArray(profile.ownedAvatars) || !profile.ownedAvatars.includes(skinId)) return false;
    profile.equippedAvatar = skinId;
    saveProfile();
    return true;
  }

  function getAvatarSkin() {
    const owned = Array.isArray(profile.ownedAvatars) ? profile.ownedAvatars : ['night_guard'];
    const id = profile.equippedAvatar && owned.includes(profile.equippedAvatar) ? profile.equippedAvatar : 'night_guard';
    return getSkin(id);
  }

  function buyOrEquipSkin(skinId) {
    const skin = getSkin(skinId);
    if (!skin) return { ok: false, msg: 'Skin not found' };
    if (profile.ownedSkins.includes(skin.id)) {
      profile.equippedSkin = skin.id;
      saveProfile();
      return { ok: true, action: 'equipped', skin };
    }
    const reqLv = RARITIES[skin.rarity].unlockLv;
    if (profile.level < reqLv) {
      return { ok: false, msg: `Requires Account LV ${reqLv}` };
    }
    if (profile.credits < skin.price) {
      return { ok: false, msg: `Need ${skin.price - profile.credits} more cr` };
    }
    profile.credits -= skin.price;
    profile.ownedSkins.push(skin.id);
    profile.equippedSkin = skin.id;
    saveProfile();
    checkAndEmitAchievements();
    return { ok: true, action: 'bought', skin };
  }

  function ensureDailyMissions() {
    const today = todayStr();
    if (profile.missionDate === today && profile.missions.length === 5) return profile.missions;
    const shuffled = [...MISSION_POOL].sort(() => Math.random() - 0.5).slice(0, 5);
    profile.missionDate = today;
    profile.missions = shuffled.map((m) => ({ ...m, progress: 0, claimed: false }));
    saveProfile();
    return profile.missions;
  }

  function weekKey() {
    const d = new Date();
    const jan1 = new Date(d.getFullYear(), 0, 1);
    const wk = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
    return `${d.getFullYear()}-W${String(wk).padStart(2, '0')}`;
  }

  const EXTENDED_MISSIONS = [
    // MAIN STORY
    { id: 'st_1', cat: 'story',    diff: 'EASY',    title: 'First Contact',         desc: 'Enter Ward 09 and answer the 114.2 MHz distress call.',       obj: 'Complete 1 shift',                  stat: 'runs',     target: 1,   credits: 50,  xp: 90 },
    { id: 'st_2', cat: 'story',    diff: 'EASY',    title: 'Paper Trail',           desc: 'Recover classified field notes scattered across the sector.', obj: 'Collect 2 Lore Notes',              stat: 'lore',     target: 2,   credits: 70,  xp: 120 },
    { id: 'st_3', cat: 'story',    diff: 'MEDIUM',  title: 'Grid Reboot',           desc: 'Restore blackout power breakers to force the Stalker back.',  obj: 'Restore 3 Breakers total',          stat: 'breakers', target: 3,   credits: 95,  xp: 160 },
    { id: 'st_4', cat: 'story',    diff: 'HARD',    title: 'The Truth in Tape 06',  desc: 'Uncover who really transmitted the Sector 09 signal.',        obj: 'Collect 6 Lore Notes',              stat: 'lore',     target: 6,   credits: 160, xp: 280 },
    // SIDE QUESTS
    { id: 'sq_1', cat: 'side',     diff: 'EASY',    title: 'Field Medic',           desc: 'Scavenge trauma kits to stay standing in the dark.',          obj: 'Collect 4 Medkits total',           stat: 'medkits',  target: 4,   credits: 55,  xp: 95 },
    { id: 'sq_2', cat: 'side',     diff: 'MEDIUM',  title: 'Sweep the Ward',        desc: 'Thin out the roaming anomalies across any location.',         obj: 'Eliminate 150 horrors',             stat: 'kills',    target: 150, credits: 85,  xp: 140 },
    { id: 'sq_3', cat: 'side',     diff: 'MEDIUM',  title: 'Veteran Shift',         desc: 'Clock multiple shifts inside Sector 09.',                     obj: 'Complete 5 shifts',                 stat: 'runs',     target: 5,   credits: 100, xp: 170 },
    // WEEKLY
    { id: 'wk_1', cat: 'weekly',   diff: 'MEDIUM',  title: 'Weekly Purge',          desc: 'Clear horrors across Sector 09 this week.',                   obj: 'Eliminate 300 horrors',             stat: 'wkKills',  target: 300, credits: 140, xp: 240 },
    { id: 'wk_2', cat: 'weekly',   diff: 'MEDIUM',  title: 'Weekly Grid Duty',      desc: 'Keep emergency power online during blackouts.',               obj: 'Restore 5 Breakers this week',      stat: 'wkBrk',    target: 5,   credits: 130, xp: 220 },
    { id: 'wk_3', cat: 'weekly',   diff: 'HARD',    title: 'Weekly Apex Bounty',    desc: 'Bring down Sector 09 boss anomalies.',                        obj: 'Defeat 3 Bosses this week',         stat: 'wkBoss',   target: 3,   credits: 190, xp: 320 },
    // SURVIVAL CHALLENGES
    { id: 'sv_1', cat: 'survival', diff: 'MEDIUM',  title: 'Five Minutes Dark',     desc: 'Hold out inside any sector for 5 full minutes.',              obj: 'Survive 05:00 in 1 shift',          stat: 'bestTime', target: 300, credits: 90,  xp: 160 },
    { id: 'sv_2', cat: 'survival', diff: 'HARD',    title: 'Eight Minutes Deep',    desc: 'Endure escalating phases and relentless blackouts.',          obj: 'Survive 08:00 in 1 shift',          stat: 'bestTime', target: 480, credits: 140, xp: 250 },
    { id: 'sv_3', cat: 'survival', diff: 'EXTREME', title: 'Dawn Survivor',         desc: 'Outlast a full 10-minute shift to daylight.',                 obj: 'Survive 10:00 in 1 shift',          stat: 'bestTime', target: 600, credits: 220, xp: 380 },
    // BOSS MISSIONS
    { id: 'bs_1', cat: 'boss',     diff: 'MEDIUM',  title: 'Breaker of Iron',       desc: 'Defeat your first Boss Horror using its weakness.',           obj: 'Defeat 1 Boss Horror',              stat: 'bosses',   target: 1,   credits: 100, xp: 180 },
    { id: 'bs_2', cat: 'boss',     diff: 'HARD',    title: 'Triple Threat',         desc: 'Clear multiple boss encounters across Sector 09.',            obj: 'Defeat 3 Boss Horrors total',       stat: 'bosses',   target: 3,   credits: 180, xp: 300 },
    { id: 'bs_3', cat: 'boss',     diff: 'EXTREME', title: 'Warden Executioner',    desc: 'Prove mastery over every K-26 anomaly boss.',                 obj: 'Defeat 10 Boss Horrors total',      stat: 'bosses',   target: 10,  credits: 320, xp: 520 },
    // SECRET MISSIONS
    { id: 'sc_1', cat: 'secret',   diff: 'HARD',    title: '??? [CLASSIFIED]',      desc: 'Hidden directive. Keep digging for Sector 09 truths.',        obj: 'Collect all 10 Lore Notes',         stat: 'lore',     target: 10,  credits: 260, xp: 450, secret: true },
    { id: 'sc_2', cat: 'secret',   diff: 'EXTREME', title: '??? [BLACKOUT ECHO]',   desc: 'Hidden directive. Survive the dark without panic.',           obj: 'Restore 10 Breakers total',         stat: 'breakers', target: 10,  credits: 240, xp: 400, secret: true },
    { id: 'sc_3', cat: 'secret',   diff: 'EXTREME', title: '??? [SUBJECT K-26]',    desc: 'Hidden directive. Eliminate the threat relentlessly.',        obj: 'Eliminate 1,000 horrors total',     stat: 'kills',    target: 1000, credits: 350, xp: 600, secret: true },
  ];

  function ensureMissionBoard() {
    if (!profile.missionBoard || typeof profile.missionBoard !== 'object') {
      profile.missionBoard = { weekKey: '', progress: {}, claimed: {} };
    }
    const wk = weekKey();
    if (profile.missionBoard.weekKey !== wk) {
      profile.missionBoard.weekKey = wk;
      // Reset weekly counters only, preserving story/side/boss/survival/secret progress
      EXTENDED_MISSIONS.filter((m) => m.cat === 'weekly').forEach((m) => {
        profile.missionBoard.progress[m.id] = 0;
        profile.missionBoard.claimed[m.id] = false;
      });
      saveProfile();
    }
    return profile.missionBoard;
  }

  function getExtendedMissionProgress(m) {
    ensureMissionBoard();
    const s = profile.stats || {};
    if (m.stat === 'runs') return Math.min(m.target, s.runs || 0);
    if (m.stat === 'kills') return Math.min(m.target, s.totalKills || 0);
    if (m.stat === 'breakers') return Math.min(m.target, s.blackoutsCleared || 0);
    if (m.stat === 'bosses') return Math.min(m.target, s.bossesKilled || 0);
    if (m.stat === 'medkits') return Math.min(m.target, s.medkitsCollected || 0);
    if (m.stat === 'bestTime') return Math.min(m.target, Math.floor(s.bestTime || 0));
    if (m.stat === 'lore') return Math.min(m.target, (profile.lore || []).length);
    return Math.min(m.target, profile.missionBoard.progress[m.id] || 0);
  }

  function getExtendedMissions(cat = 'all') {
    ensureMissionBoard();
    return EXTENDED_MISSIONS
      .filter((m) => cat === 'all' || m.cat === cat)
      .map((m) => ({
        ...m,
        progress: getExtendedMissionProgress(m),
        claimed: !!profile.missionBoard.claimed[m.id],
      }));
  }

  function claimExtendedMission(id) {
    ensureMissionBoard();
    const m = EXTENDED_MISSIONS.find((x) => x.id === id);
    if (!m) return null;
    if (profile.missionBoard.claimed[id]) return null; // Prevent duplicate claims!
    const prog = getExtendedMissionProgress(m);
    if (prog < m.target) return null;
    profile.missionBoard.claimed[id] = true; // Set BEFORE granting reward (atomic guard)
    const lvlInfo = addXpAndCredits(m.xp, m.credits);
    return { mission: m, ...lvlInfo };
  }

  function updateMissionsAndAchievements({ time, kills, blackoutsCleared, bossesKilled, medkitsCollected }) {
    ensureDailyMissions();
    ensureMissionBoard();
    for (const m of profile.missions) {
      if (m.claimed) continue;
      if (m.stat === 'kills') m.progress = Math.min(m.target, m.progress + kills);
      else if (m.stat === 'breakers') m.progress = Math.min(m.target, m.progress + blackoutsCleared);
      else if (m.stat === 'bosses') m.progress = Math.min(m.target, m.progress + bossesKilled);
      else if (m.stat === 'medkits') m.progress = Math.min(m.target, m.progress + medkitsCollected);
      else if (m.stat === 'runs') m.progress = Math.min(m.target, m.progress + 1);
      else if (m.stat === 'bestTime') m.progress = Math.min(m.target, Math.max(m.progress, Math.floor(time)));
    }
    // Update weekly mission counters
    profile.missionBoard.progress.wk_1 = Math.min(300, (profile.missionBoard.progress.wk_1 || 0) + kills);
    profile.missionBoard.progress.wk_2 = Math.min(5, (profile.missionBoard.progress.wk_2 || 0) + blackoutsCleared);
    profile.missionBoard.progress.wk_3 = Math.min(3, (profile.missionBoard.progress.wk_3 || 0) + bossesKilled);
    const newlyUnlocked = checkAndEmitAchievements();
    saveProfile();
    return newlyUnlocked;
  }

  function claimMission(id) {
    ensureDailyMissions();
    const m = profile.missions.find((x) => x.id === id);
    if (!m || m.claimed || m.progress < m.target) return null;
    m.claimed = true;
    const lvlInfo = addXpAndCredits(m.xp, m.credits);
    return { mission: m, ...lvlInfo };
  }

  function buyLabPerk(perkId) {
    const perk = LAB_PERKS.find((p) => p.id === perkId);
    if (!perk) return { ok: false, msg: 'Perk not found' };
    const lv = profile.lab[perkId] || 0;
    if (lv >= perk.max) return { ok: false, msg: 'Already maxed!' };
    const cost = perk.baseCost + lv * perk.step;
    if (profile.credits < cost) return { ok: false, msg: `Need ${cost - profile.credits} more cr` };
    profile.credits -= cost;
    profile.lab[perkId] = lv + 1;
    saveProfile();
    checkAndEmitAchievements();
    return { ok: true, perk, level: lv + 1 };
  }

  function getLabCost(perk) {
    const lv = profile.lab[perk.id] || 0;
    return perk.baseCost + lv * perk.step;
  }

  function getLeaderboard() {
    if (!profile.history.length) return [];
    return [...profile.history]
      .sort((a, b) => b.time - a.time || b.kills - a.kills)
      .slice(0, 10)
      .map((h) => ({
        name: h.name,
        skin: h.skin,
        time: h.time,
        kills: h.kills,
        mode: h.mode || 'STANDARD',
        isMe: true,
      }));
  }

  function hasClaimableMissions() {
    ensureDailyMissions();
    return profile.missions.some((m) => !m.claimed && m.progress >= m.target);
  }

  // Public Supabase Leaderboard config (anon/publishable key only; RLS allows select & insert)
  const SUPABASE_URL = 'https://ukmzxtxaphzhgclrwifw.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_z0BoyA2dFAc-pDiCwftrIQ__bbIA1q_';
  const AUTH_KEY = 'k26_auth_v1';

  function loadAuth() {
    try {
      // Handle OAuth return fragment (#access_token=... or #error_description=...)
      if (window.location.hash && window.location.hash.includes('access_token=')) {
        const params = new URLSearchParams(window.location.hash.slice(1));
        const token = params.get('access_token');
        if (token) {
          const authObj = { mode: 'supabase', accessToken: token, email: 'Google User', userId: '' };
          localStorage.setItem(AUTH_KEY, JSON.stringify(authObj));
          history.replaceState(null, '', window.location.pathname + window.location.search);
          return authObj;
        }
      }
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  let authSession = loadAuth();

  function saveAuth(sess) {
    authSession = sess;
    try {
      if (sess) localStorage.setItem(AUTH_KEY, JSON.stringify(sess));
      else localStorage.removeItem(AUTH_KEY);
    } catch {}
  }

  function extractAuthError(data, fallback) {
    if (!data) return fallback;
    return data.msg || data.message || data.error_description || data.error || fallback;
  }

  async function authSignUp(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          apikey: SUPABASE_KEY,
        },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, msg: extractAuthError(data, 'Sign-up failed.') };
      if (data.access_token) {
        saveAuth({ mode: 'supabase', email: (data.user && data.user.email) || cleanEmail, userId: (data.user && data.user.id) || '', accessToken: data.access_token });
        return { ok: true, msg: 'Account created & signed in!' };
      }
      return { ok: true, pendingConfirm: true, msg: 'Account created! Check your email to confirm, then tap SIGN IN.' };
    } catch {
      return { ok: false, msg: 'Offline — check your internet connection.' };
    }
  }

  async function authSignIn(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          apikey: SUPABASE_KEY,
        },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, msg: extractAuthError(data, 'Invalid email or password.') };
      saveAuth({ mode: 'supabase', email: (data.user && data.user.email) || cleanEmail, userId: (data.user && data.user.id) || '', accessToken: data.access_token });
      return { ok: true, msg: 'Signed in!' };
    } catch {
      return { ok: false, msg: 'Offline — check your internet connection.' };
    }
  }

  function authOAuth(provider) {
    const isHttpsWeb = window.location.protocol === 'https:';
    const baseRedirect = isHttpsWeb ? `${window.location.origin}/` : 'https://k-26.onrender.com/';
    const redirect = encodeURIComponent(baseRedirect);
    window.location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${redirect}`;
  }

  function authGoogle() { authOAuth('google'); }

  async function authMagicLink(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    try {
      const isHttpsWeb = window.location.protocol === 'https:';
      const baseRedirect = isHttpsWeb ? `${window.location.origin}/` : 'https://k-26.onrender.com/';
      const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          apikey: SUPABASE_KEY,
        },
        body: JSON.stringify({
          email: cleanEmail,
          create_user: true,
          email_redirect_to: baseRedirect,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        return { ok: false, msg: extractAuthError(d, 'Could not send magic link.') };
      }
      return { ok: true, msg: 'Magic link sent! Check your email inbox.' };
    } catch {
      return { ok: false, msg: 'Offline — check your internet connection.' };
    }
  }

  function authGuest() {
    saveAuth({ mode: 'guest', email: 'Guest', userId: '', accessToken: '' });
    return { ok: true };
  }

  function resetAllLocalData() {
    saveAuth(null);
    profile = defaultProfile();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem('k26_tutorial_seen_v1');
    } catch {}
    return profile;
  }

  function authSignOut() {
    saveAuth(null);
  }

  async function submitGlobalScore({ name, skin, mode, time, kills, corruption, victory }) {
    // Sanity bounds matching server-side CHECK constraints to reject manipulated payloads
    const safeTime = Math.max(0, Math.min(7200, Math.floor(Number(time) || 0)));
    const maxPlausibleKills = safeTime * 5 + 30;
    const safeKills = Math.max(0, Math.min(maxPlausibleKills, Math.floor(Number(kills) || 0)));
    const safeCorr = Math.max(0, Math.min(100, Math.round(Number(corruption) || 0)));
    if (safeTime < 3 && safeKills === 0) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/k26_leaderboard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          callsign: String(name || 'GUARD-09').replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16) || 'GUARD-09',
          skin: String(skin || 'Night Guard').slice(0, 32),
          mode: String(mode || 'STANDARD').slice(0, 32),
          time_sec: safeTime,
          kills: safeKills,
          corruption: safeCorr,
          victory: !!victory,
        }),
      });
    } catch {
      // Offline or blocked — local Record Book still saves the run
    }
  }

  async function fetchGlobalLeaderboard(category = 'time') {
    try {
      const orderParam = category === 'kills'
        ? 'kills.desc,time_sec.desc'
        : 'time_sec.desc,kills.desc';
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/k26_leaderboard?select=callsign,skin,mode,time_sec,kills,corruption,victory,created_at&order=${orderParam}&limit=100`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (!res.ok) return null;
      const rows = await res.json();
      if (!Array.isArray(rows)) return null;
      const weekAgo = Date.now() - 7 * 86400000;
      const filtered = category === 'weekly'
        ? rows.filter((r) => !r.created_at || new Date(r.created_at).getTime() >= weekAgo)
        : rows;
      return filtered.map((r) => ({
        name: r.callsign,
        skin: r.skin,
        mode: r.mode,
        time: r.time_sec,
        kills: r.kills,
        victory: r.victory,
        isMe: r.callsign === profile.name,
      }));
    } catch {
      return null;
    }
  }

  function generateSyncCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function getSyncCode() {
    if (!profile.syncCode || profile.syncCode.length !== 6) {
      profile.syncCode = generateSyncCode();
      saveProfile();
    }
    return profile.syncCode;
  }

  async function uploadCloudSave() {
    const code = getSyncCode();
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/k26_cloud_saves?on_conflict=sync_code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          sync_code: code,
          profile,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) return { ok: false, msg: 'Cloud save unavailable right now.' };
      return { ok: true, code };
    } catch {
      return { ok: false, msg: 'Offline — connect to internet to sync.' };
    }
  }

  async function downloadCloudSave(rawCode) {
    const code = (rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) return { ok: false, msg: 'Enter a valid 6-character code.' };
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/k26_cloud_saves?sync_code=eq.${encodeURIComponent(code)}&select=profile,updated_at`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (!res.ok) return { ok: false, msg: 'Could not reach cloud save server.' };
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length || !rows[0].profile) {
        return { ok: false, msg: `No cloud save found for code ${code}.` };
      }
      const incoming = rows[0].profile;
      if (!incoming || typeof incoming !== 'object') {
        return { ok: false, msg: `Cloud save data for ${code} is invalid.` };
      }
      profile = normalizeProfile(incoming, code);
      saveProfile();
      return { ok: true, code, name: profile.name, level: profile.level, credits: profile.credits };
    } catch {
      return { ok: false, msg: 'Offline — connect to internet to load.' };
    }
  }

  function recordRun({ time, kills, level, corruption, victory, blackoutsCleared, bossesKilled = 0, medkitsCollected = 0, mode = 'STANDARD', creditsEarned, xpEarned }) {
    profile.stats.runs++;
    if (victory) profile.stats.victories++;
    profile.stats.bestTime = Math.max(profile.stats.bestTime, time);
    profile.stats.bestKills = Math.max(profile.stats.bestKills, kills);
    profile.stats.bestLevel = Math.max(profile.stats.bestLevel, level);
    profile.stats.blackoutsCleared += blackoutsCleared;
    profile.stats.bossesKilled = (profile.stats.bossesKilled || 0) + bossesKilled;
    profile.stats.medkitsCollected = (profile.stats.medkitsCollected || 0) + medkitsCollected;

    const skin = getSkin();
    profile.history.unshift({
      date: todayStr(),
      name: profile.name,
      skin: skin.name,
      rarity: skin.rarity,
      time,
      kills,
      level,
      corruption: Math.round(corruption),
      victory,
      mode,
    });
    if (profile.history.length > 15) profile.history.length = 15;

    // Submit score to live global Supabase leaderboard
    submitGlobalScore({
      name: profile.name,
      skin: skin.name,
      mode,
      time,
      kills,
      corruption,
      victory,
    });

    const lvlInfo = addXpAndCredits(xpEarned, creditsEarned);
    const unlockedAch = updateMissionsAndAchievements({ time, kills, blackoutsCleared, bossesKilled, medkitsCollected });
    return { ...lvlInfo, unlockedAch };
  }

  // Reusable mini-character sprite renderer (works both on shop cards and in-game!)
  function drawCharacter(ctx, x, y, r, angle, skin, time = 0, hurtFlash = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Optional back cape / halo
    if (skin.style === 'cape') {
      ctx.fillStyle = skin.trim;
      ctx.beginPath();
      ctx.moveTo(-4, -r * 0.85);
      ctx.lineTo(-r * 1.45, -r * 0.55);
      ctx.lineTo(-r * 1.45, r * 0.55);
      ctx.lineTo(-4, r * 0.85);
      ctx.closePath();
      ctx.fill();
    } else if (skin.style === 'halo') {
      ctx.strokeStyle = skin.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-2, 0, r + 5, -Math.PI * 0.9, Math.PI * 0.9);
      ctx.stroke();
    } else if (skin.style === 'horns') {
      ctx.fillStyle = skin.trim;
      ctx.beginPath();
      ctx.moveTo(0, -r + 2);
      ctx.lineTo(-8, -r - 7);
      ctx.lineTo(6, -r + 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, r - 2);
      ctx.lineTo(-8, r + 7);
      ctx.lineTo(6, r - 4);
      ctx.fill();
    }

    // Shoulders / armor trim
    ctx.fillStyle = hurtFlash ? '#ff6b81' : skin.trim;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Main body
    ctx.fillStyle = hurtFlash ? '#ff8fa0' : skin.body;
    ctx.beginPath();
    ctx.arc(1, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();

    // Visor / mask detail
    ctx.fillStyle = skin.visor;
    if (skin.style === 'visor' || skin.style === 'armor') {
      ctx.fillRect(r * 0.25, -r * 0.48, r * 0.42, r * 0.96);
    } else if (skin.style === 'mask' || skin.style === 'helmet') {
      ctx.beginPath();
      ctx.arc(r * 0.38, 0, r * 0.36, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.fill();
    } else {
      // Eyes / cap glow
      ctx.fillRect(r * 0.32, -4, 3, 3);
      ctx.fillRect(r * 0.32, 1, 3, 3);
    }

    // Flashlight barrel
    ctx.fillStyle = '#dce6ea';
    ctx.fillRect(r * 0.4, -4, 13, 8);
    ctx.fillStyle = skin.spark;
    ctx.fillRect(r * 0.4 + 11, -3, 3, 6);

    ctx.restore();
  }

  function drawSkinPreview(canvas, skin) {
    const c = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    c.clearRect(0, 0, w, h);

    // Subtle dark card glow
    const bg = c.createRadialGradient(w * 0.34, h * 0.5, 4, w * 0.34, h * 0.5, w * 0.65);
    bg.addColorStop(0, RARITIES[skin.rarity].color + '28');
    bg.addColorStop(1, 'rgba(6,10,14,0)');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Flashlight beam preview
    const cx = w * 0.32;
    const cy = h * 0.52;
    const beamGrad = c.createRadialGradient(cx + 14, cy, 4, cx + 14, cy, w * 0.64);
    beamGrad.addColorStop(0, skin.spark + 'cc');
    beamGrad.addColorStop(0.55, skin.beam);
    beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(cx + 14, cy);
    c.arc(cx + 14, cy, w * 0.64, -0.34, 0.34);
    c.closePath();
    c.fill();

    drawCharacter(c, cx, cy, 17, 0, skin, 0, false);
  }

  function unlockNextLore() {
    const remaining = LORE_NOTES.filter((n) => !profile.lore.includes(n.id));
    if (!remaining.length) return null;
    const note = remaining[0];
    profile.lore.push(note.id);
    addXpAndCredits(35, 12);
    checkAndEmitAchievements();
    return note;
  }

  function hasFreeCapsule() {
    return profile.lastFreeCapsuleDate !== todayStr();
  }

  function openSupplyCapsule() {
    const isFree = hasFreeCapsule();
    if (!isFree && profile.credits < 50) {
      return { ok: false, msg: 'Need 50 CR (or wait for tomorrow’s free drop).' };
    }
    if (isFree) {
      profile.lastFreeCapsuleDate = todayStr();
    } else {
      profile.credits -= 50;
    }

    const roll = Math.random();
    const eligibleSkins = SKINS.filter(
      (s) => !profile.ownedSkins.includes(s.id) && ['common', 'uncommon', 'rare'].includes(s.rarity)
    );
    if (roll < 0.2 && eligibleSkins.length) {
      const won = eligibleSkins[Math.floor(Math.random() * eligibleSkins.length)];
      profile.ownedSkins.push(won.id);
      saveProfile();
      return { ok: true, kind: 'skin', skin: won, free: isFree, label: `NEW SKIN: ${won.name} (${RARITIES[won.rarity].label})!` };
    }
    if (roll < 0.62) {
      const cr = [30, 45, 65, 90, 120][Math.floor(Math.random() * 5)];
      addXpAndCredits(0, cr);
      return { ok: true, kind: 'credits', amount: cr, free: isFree, label: `+${cr} CREDITS!` };
    }
    const xp = [75, 110, 150, 200][Math.floor(Math.random() * 4)];
    const lvlInfo = addXpAndCredits(xp, 0);
    return { ok: true, kind: 'xp', amount: xp, levelsGained: lvlInfo.levelsGained, free: isFree, label: `+${xp} ACCOUNT XP!` };
  }

  function addInventoryItem(itemId, qty = 1) {
    const def = INV_ITEMS[itemId];
    if (!def || qty <= 0) return false;
    if (!Array.isArray(profile.inventory) || profile.inventory.length !== INV_SIZE) {
      profile.inventory = defaultInventory();
    }
    let left = qty;
    for (const s of profile.inventory) {
      if (left <= 0) break;
      if (s && s.id === itemId && s.qty < def.stack) {
        const take = Math.min(left, def.stack - s.qty);
        s.qty += take;
        left -= take;
      }
    }
    for (let i = 0; i < INV_SIZE && left > 0; i++) {
      if (!profile.inventory[i]) {
        const take = Math.min(left, def.stack);
        profile.inventory[i] = { id: itemId, qty: take };
        left -= take;
      }
    }
    saveProfile();
    return left < qty;
  }

  function removeInventoryAt(idx, qty = 1) {
    const s = profile.inventory && profile.inventory[idx];
    if (!s) return null;
    const removed = { id: s.id, qty: Math.min(qty, s.qty) };
    s.qty -= removed.qty;
    if (s.qty <= 0) profile.inventory[idx] = null;
    saveProfile();
    return removed;
  }

  function swapInventorySlots(a, b) {
    if (a < 0 || b < 0 || a >= INV_SIZE || b >= INV_SIZE || a === b) return;
    const tmp = profile.inventory[a];
    profile.inventory[a] = profile.inventory[b];
    profile.inventory[b] = tmp;
    saveProfile();
  }

  function sortInventory() {
    const order = ['medical', 'utility', 'ammo', 'trap', 'key', 'quest', 'document', 'material'];
    const items = (profile.inventory || []).filter(Boolean).sort((a, b) => {
      const da = INV_ITEMS[a.id];
      const db = INV_ITEMS[b.id];
      const ca = order.indexOf(da.cat);
      const cb = order.indexOf(db.cat);
      if (ca !== cb) return ca - cb;
      return da.name.localeCompare(db.name);
    });
    profile.inventory = Array.from({ length: INV_SIZE }, (_, i) => items[i] || null);
    saveProfile();
  }

  function countInventoryItem(itemId) {
    return (profile.inventory || []).reduce((sum, s) => sum + (s && s.id === itemId ? s.qty : 0), 0);
  }

  function getRecipeStatus(recipeId) {
    const rec = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, msg: 'Recipe not found.' };
    if (profile.level < rec.unlockLv) {
      return { ok: false, locked: true, rec, msg: `Unlocks at Account LV ${rec.unlockLv}.` };
    }
    const missing = [];
    for (const [mat, need] of Object.entries(rec.cost)) {
      const have = countInventoryItem(mat);
      if (have < need) missing.push(`${need - have}× ${INV_ITEMS[mat].name}`);
    }
    if (missing.length) {
      return { ok: false, rec, msg: `Missing: ${missing.join(', ')}` };
    }
    const def = INV_ITEMS[rec.id];
    const hasRoom = (profile.inventory || []).some((s) => !s || (s.id === rec.id && s.qty < def.stack));
    if (!hasRoom) return { ok: false, rec, msg: 'Inventory full (12/12 slots)!' };
    return { ok: true, rec };
  }

  function craftItem(targetId) {
    const status = getRecipeStatus(targetId);
    if (!status.ok) return status;
    const rec = status.rec;
    const backup = profile.inventory.map((s) => (s ? { ...s } : null));
    for (const [mat, amt] of Object.entries(rec.cost)) {
      let need = amt;
      for (let i = 0; i < INV_SIZE && need > 0; i++) {
        const s = profile.inventory[i];
        if (s && s.id === mat) {
          const take = Math.min(need, s.qty);
          s.qty -= take;
          need -= take;
          if (s.qty <= 0) profile.inventory[i] = null;
        }
      }
      if (need > 0) {
        profile.inventory = backup;
        return { ok: false, msg: `Missing ${INV_ITEMS[mat].name}.` };
      }
    }
    const added = addInventoryItem(rec.id, 1);
    if (!added) {
      profile.inventory = backup;
      saveProfile();
      return { ok: false, msg: 'Inventory full (12/12 slots)!' };
    }
    saveProfile();
    return { ok: true, item: INV_ITEMS[rec.id], rec };
  }

  window.k26Meta = {
    RARITIES,
    SKINS,
    BOOSTS,
    INV_SIZE,
    INV_ITEMS,
    CRAFT_RECIPES,
    DAILY_REWARDS,
    LAB_PERKS,
    ACHIEVEMENTS,
    LORE_NOTES,
    getProfile: () => profile,
    getSkin,
    xpForNextLevel,
    setName,
    canClaimDaily,
    getNextDailyIndex,
    claimDaily,
    buyOrEquipSkin,
    setAvatar,
    getAvatarSkin,
    getAvatarPrice,
    buyOrEquipAvatar,
    buyBoost,
    consumeRunBoosts,
    getTotalBoostCount,
    addInventoryItem,
    removeInventoryAt,
    swapInventorySlots,
    sortInventory,
    countInventoryItem,
    getRecipeStatus,
    craftItem,
    buyLabPerk,
    getLabCost,
    ensureDailyMissions,
    claimMission,
    getExtendedMissions,
    claimExtendedMission,
    hasClaimableMissions,
    unlockNextLore,
    hasFreeCapsule,
    openSupplyCapsule,
    getLeaderboard,
    fetchGlobalLeaderboard,
    getSyncCode,
    uploadCloudSave,
    downloadCloudSave,
    getAuth: () => authSession,
    authSignUp,
    authSignIn,
    authGoogle,
    authOAuth,
    authMagicLink,
    authGuest,
    authSignOut,
    resetAllLocalData,
    recordRun,
    drawCharacter,
    drawSkinPreview,
  };
})();
