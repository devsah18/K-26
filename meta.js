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

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultProfile() {
    return {
      name: 'GUARD-09',
      credits: 25,
      xp: 0,
      level: 1,
      ownedSkins: ['night_guard'],
      equippedSkin: 'night_guard',
      dailyStreak: 0,
      lastDailyDate: '',
      stats: {
        runs: 0,
        victories: 0,
        bestTime: 0,
        bestKills: 0,
        bestLevel: 1,
        totalCredits: 25,
        blackoutsCleared: 0,
      },
      history: [],
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProfile();
      const parsed = JSON.parse(raw);
      return {
        ...defaultProfile(),
        ...parsed,
        stats: { ...defaultProfile().stats, ...(parsed.stats || {}) },
        ownedSkins: Array.isArray(parsed.ownedSkins) && parsed.ownedSkins.length ? parsed.ownedSkins : ['night_guard'],
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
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

  function addXpAndCredits(xpGain, creditGain) {
    profile.credits += creditGain;
    profile.stats.totalCredits += creditGain;
    profile.xp += xpGain;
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
    profile.name = clean || 'GUARD-09';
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
    return { ok: true, action: 'bought', skin };
  }

  function recordRun({ time, kills, level, corruption, victory, blackoutsCleared, creditsEarned, xpEarned }) {
    profile.stats.runs++;
    if (victory) profile.stats.victories++;
    profile.stats.bestTime = Math.max(profile.stats.bestTime, time);
    profile.stats.bestKills = Math.max(profile.stats.bestKills, kills);
    profile.stats.bestLevel = Math.max(profile.stats.bestLevel, level);
    profile.stats.blackoutsCleared += blackoutsCleared;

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
    });
    if (profile.history.length > 15) profile.history.length = 15;

    const lvlInfo = addXpAndCredits(xpEarned, creditsEarned);
    return lvlInfo;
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

  window.k26Meta = {
    RARITIES,
    SKINS,
    DAILY_REWARDS,
    getProfile: () => profile,
    getSkin,
    xpForNextLevel,
    setName,
    canClaimDaily,
    getNextDailyIndex,
    claimDaily,
    buyOrEquipSkin,
    recordRun,
    drawCharacter,
    drawSkinPreview,
  };
})();
