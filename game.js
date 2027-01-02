(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Offscreen lighting canvas
  const lightCanvas = document.createElement('canvas');
  const lctx = lightCanvas.getContext('2d');

  // DOM Elements
  const hud = document.getElementById('hud');
  const hpBar = document.getElementById('hpBar');
  const hpText = document.getElementById('hpText');
  const stamBar = document.getElementById('stamBar');
  const statusText = document.getElementById('statusText');
  const battBar = document.getElementById('battBar');
  const battText = document.getElementById('battText');
  const touchLightBtn = document.getElementById('touchLightBtn');
  const touchBeamTypeBtn = document.getElementById('touchBeamTypeBtn');

  const BEAM_TYPES = [
    { id: 'standard', label: 'STANDARD', rangeMult: 1.0,  widthMult: 1.0,  dpsMult: 1.0,  drain: 3.1 },
    { id: 'flood',    label: 'FLOOD',    rangeMult: 0.85, widthMult: 1.48, dpsMult: 0.9,  drain: 4.1 },
    { id: 'sniper',   label: 'SPOT',     rangeMult: 1.48, widthMult: 0.56, dpsMult: 1.38, drain: 3.7 },
  ];
  let beamTypeIdx = 0;
  let batteries = [];

  function toggleFlashlight() {
    if (!player) return;
    if (!player.lightOn && player.battery <= 2) {
      addFloatingText(player.x, player.y - 26, 'BATTERY DEAD!', '#ff475e');
      return;
    }
    player.lightOn = !player.lightOn;
    window.soundEngine.playClick();
    if (touchLightBtn) {
      touchLightBtn.textContent = player.lightOn ? 'LIGHT' : 'OFF';
      touchLightBtn.className = player.lightOn ? 'touch-btn sonar-btn ready' : 'touch-btn sonar-btn cooling';
    }
  }

  function cycleBeamType() {
    beamTypeIdx = (beamTypeIdx + 1) % BEAM_TYPES.length;
    window.soundEngine.playClick();
    if (player) addFloatingText(player.x, player.y - 28, `BEAM: ${BEAM_TYPES[beamTypeIdx].label}`, '#f7c86a');
  }

  if (touchLightBtn) {
    touchLightBtn.addEventListener('touchstart', (e) => { e.preventDefault(); if (gameState === 'playing') toggleFlashlight(); }, { passive: false });
    touchLightBtn.addEventListener('click', () => { if (gameState === 'playing') toggleFlashlight(); });
  }
  if (touchBeamTypeBtn) {
    touchBeamTypeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); if (gameState === 'playing') cycleBeamType(); }, { passive: false });
    touchBeamTypeBtn.addEventListener('click', () => { if (gameState === 'playing') cycleBeamType(); });
  }
  const damageFlash = document.getElementById('damageFlash');
  const lowHpVignette = document.getElementById('lowHpVignette');
  const respawnScreen = document.getElementById('respawnScreen');
  const respawnBtn = document.getElementById('respawnBtn');
  const giveUpBtn = document.getElementById('giveUpBtn');
  const touchSprintBtn = document.getElementById('touchSprintBtn');
  const touchCrouchBtn = document.getElementById('touchCrouchBtn');

  let touchSprint = false;
  let touchCrouch = false;
  let damageFlashAlpha = 0;
  let showAiDebug = false;

  if (touchSprintBtn) {
    touchSprintBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      touchSprint = !touchSprint;
      if (touchSprint) touchCrouch = false;
      touchSprintBtn.classList.toggle('active', touchSprint);
      if (touchCrouchBtn) touchCrouchBtn.classList.toggle('active', touchCrouch);
    });
  }
  if (touchCrouchBtn) {
    touchCrouchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      touchCrouch = !touchCrouch;
      if (touchCrouch) touchSprint = false;
      touchCrouchBtn.classList.toggle('active', touchCrouch);
      if (touchSprintBtn) touchSprintBtn.classList.toggle('active', touchSprint);
    });
  }

  function handlePlayerFatalHit() {
    if (!player.respawnUsed && !liveTutorial) {
      player.respawnUsed = true;
      player.hp = 0;
      gameState = 'respawn';
      resetSticks();
      touchControls.classList.add('hidden');
      respawnScreen.classList.remove('hidden');
      return;
    }
    endGame(false);
  }

  if (respawnBtn) {
    respawnBtn.addEventListener('click', () => {
      respawnScreen.classList.add('hidden');
      player.hp = Math.round(player.maxHp * 0.5);
      player.stamina = player.maxStamina;
      player.invuln = 2.6;
      player.hurtSlow = 0;
      globalStrobe = 0.85;
      cam.shake = 14;
      window.soundEngine.playBreakerRestore();
      // Shockwave pushes nearby enemies away cleanly
      for (const e of enemies) {
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 280) {
          moveWithCollisions(e, (dx / d) * 140, (dy / d) * 140, true);
          e.stun = Math.max(e.stun, 1.5);
        }
      }
      addFloatingText(player.x, player.y - 34, 'REVIVED · 50% HP!', '#7df5d2');
      if (touchActive) touchControls.classList.remove('hidden');
      gameState = 'playing';
    });
  }
  if (giveUpBtn) {
    giveUpBtn.addEventListener('click', () => {
      respawnScreen.classList.add('hidden');
      endGame(false);
    });
  }
  const xpBar = document.getElementById('xpBar');
  const levelText = document.getElementById('levelText');
  const clockText = document.getElementById('clockText');
  const shiftLabel = document.getElementById('shiftLabel');
  const alertBanner = document.getElementById('alertBanner');
  const bossBarWrap = document.getElementById('bossBarWrap');
  const bossNameText = document.getElementById('bossNameText');
  const bossPhaseBadge = document.getElementById('bossPhaseBadge');
  const bossHpBar = document.getElementById('bossHpBar');
  const bossWeakText = document.getElementById('bossWeakText');
  const bossIntroBanner = document.getElementById('bossIntroBanner');
  const bossIntroName = document.getElementById('bossIntroName');
  const bossIntroSub = document.getElementById('bossIntroSub');
  const killsText = document.getElementById('killsText');
  const corruptionText = document.getElementById('corruptionText');
  const sonarText = document.getElementById('sonarText');
  const powerText = document.getElementById('powerText');
  const gearStrip = document.getElementById('gearStrip');
  const corruptionVignette = document.getElementById('corruptionVignette');

  const titleScreen = document.getElementById('titleScreen');
  const levelUpScreen = document.getElementById('levelUpScreen');
  const upgradeCards = document.getElementById('upgradeCards');
  const endScreen = document.getElementById('endScreen');
  const endBadge = document.getElementById('endBadge');
  const endTitle = document.getElementById('endTitle');
  const endTime = document.getElementById('endTime');
  const endKills = document.getElementById('endKills');
  const endLevel = document.getElementById('endLevel');
  const endCorr = document.getElementById('endCorr');
  const endRewardRow = document.getElementById('endRewardRow');
  const endToMenuBtn = document.getElementById('endToMenuBtn');
  const endOpenLockerBtn = document.getElementById('endOpenLockerBtn');
  const endOpenRecordsBtn = document.getElementById('endOpenRecordsBtn');
  const shareResultBtn = document.getElementById('shareResultBtn');

  const muteBtn = document.getElementById('muteBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const bagBtn = document.getElementById('bagBtn');
  const inventoryScreen = document.getElementById('inventoryScreen');
  const closeInvBtn = document.getElementById('closeInvBtn');
  const invCapText = document.getElementById('invCapText');
  const invSortBtn = document.getElementById('invSortBtn');
  const invGrid = document.getElementById('invGrid');
  const invDetailIcon = document.getElementById('invDetailIcon');
  const invDetailName = document.getElementById('invDetailName');
  const invDetailCat = document.getElementById('invDetailCat');
  const invDetailDesc = document.getElementById('invDetailDesc');
  const invUseBtn = document.getElementById('invUseBtn');
  const invDropBtn = document.getElementById('invDropBtn');
  const invToast = document.getElementById('invToast');
  const craftRecipeGrid = document.getElementById('craftRecipeGrid');
  const craftProgWrap = document.getElementById('craftProgWrap');
  const craftProgFill = document.getElementById('craftProgFill');

  let selectedInvSlot = 0;
  let dragFromSlot = null;
  let isCrafting = false;
  let floorTraps = [];
  let floorDecoys = [];
  let floorItems = [];
  let footprints = [];
  let footprintTimer = 0;

  function renderInventory() {
    const inv = meta.getProfile().inventory || [];
    const used = inv.filter(Boolean).length;
    invCapText.textContent = `${used} / ${meta.INV_SIZE}`;
    invGrid.innerHTML = '';

    inv.forEach((slot, idx) => {
      const el = document.createElement('div');
      el.className = 'inv-slot' + (idx === selectedInvSlot ? ' selected' : '');
      el.draggable = !!slot;
      if (slot && meta.INV_ITEMS[slot.id]) {
        const def = meta.INV_ITEMS[slot.id];
        el.innerHTML = `<span class="inv-slot-icon">${def.icon}</span><span class="inv-slot-qty">×${slot.qty}</span>`;
      }
      el.addEventListener('click', () => {
        selectedInvSlot = idx;
        renderInventory();
      });
      el.addEventListener('dragstart', () => { dragFromSlot = idx; });
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drag-over'); });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        if (dragFromSlot !== null && dragFromSlot !== idx) {
          meta.swapInventorySlots(dragFromSlot, idx);
          selectedInvSlot = idx;
          dragFromSlot = null;
          renderInventory();
        }
      });
      invGrid.appendChild(el);
    });

    const sel = inv[selectedInvSlot];
    if (sel && meta.INV_ITEMS[sel.id]) {
      const def = meta.INV_ITEMS[sel.id];
      invDetailIcon.textContent = def.icon;
      invDetailName.textContent = `${def.name} (×${sel.qty})`;
      invDetailCat.textContent = def.cat.toUpperCase();
      invDetailDesc.textContent = def.desc;
      invUseBtn.disabled = false;
      invDropBtn.disabled = false;
    } else {
      invDetailIcon.textContent = '🎒';
      invDetailName.textContent = 'Empty Slot';
      invDetailCat.textContent = 'DRAG TO REORDER';
      invDetailDesc.textContent = 'Select any item in your pack to view details, use, or drop onto the floor.';
      invUseBtn.disabled = true;
      invDropBtn.disabled = true;
    }

    if (craftRecipeGrid) {
      craftRecipeGrid.innerHTML = '';
      meta.CRAFT_RECIPES.forEach((r) => {
        const st = meta.getRecipeStatus(r.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'inv-craft-btn';
        btn.style.opacity = st.ok ? '1' : '0.45';
        btn.title = `${r.name} — ${st.ok ? r.desc : st.msg}`;
        btn.textContent = st.locked ? '🔒' : r.icon;
        btn.addEventListener('click', () => startTimedCraft(r.id));
        craftRecipeGrid.appendChild(btn);
      });
    }
  }

  function startTimedCraft(recipeId) {
    if (isCrafting) {
      invToast.textContent = 'Workbench busy — finish current craft first.';
      return;
    }
    const st = meta.getRecipeStatus(recipeId);
    if (!st.ok) {
      invToast.textContent = st.msg;
      return;
    }
    isCrafting = true;
    invToast.textContent = `Crafting ${st.rec.name}...`;
    if (craftProgWrap) {
      craftProgWrap.classList.remove('hidden');
      craftProgFill.style.transition = 'none';
      craftProgFill.style.width = '0%';
      requestAnimationFrame(() => {
        craftProgFill.style.transition = `width ${st.rec.timeMs}ms linear`;
        craftProgFill.style.width = '100%';
      });
    }
    window.soundEngine.playClick();
    setTimeout(() => {
      const res = meta.craftItem(recipeId);
      isCrafting = false;
      if (craftProgWrap) craftProgWrap.classList.add('hidden');
      invToast.textContent = res.ok ? `Crafted 1× ${res.item.name}!` : res.msg;
      if (res.ok) window.soundEngine.playPickup(true);
      renderInventory();
    }, st.rec.timeMs);
  }

  function toggleInventory() {
    if (gameState === 'playing') {
      gameState = 'inventory';
      resetSticks();
      touchControls.classList.add('hidden');
      invToast.textContent = '';
      renderInventory();
      inventoryScreen.classList.remove('hidden');
    } else if (gameState === 'inventory') {
      gameState = 'playing';
      inventoryScreen.classList.add('hidden');
      if (touchActive) touchControls.classList.remove('hidden');
    }
  }

  if (bagBtn) bagBtn.addEventListener('click', toggleInventory);
  if (closeInvBtn) closeInvBtn.addEventListener('click', toggleInventory);
  if (invSortBtn) {
    invSortBtn.addEventListener('click', () => {
      meta.sortInventory();
      invToast.textContent = 'Inventory sorted.';
      window.soundEngine.playClick();
      renderInventory();
    });
  }
  if (invUseBtn) {
    invUseBtn.addEventListener('click', () => {
      const inv = meta.getProfile().inventory || [];
      const slot = inv[selectedInvSlot];
      if (!slot || !player) return;
      if (slot.id === 'medkit') {
        if (player.hp >= player.maxHp) { invToast.textContent = 'HP already full!'; return; }
        player.hp = Math.min(player.maxHp, player.hp + 30);
        window.soundEngine.playHeal();
        addFloatingText(player.x, player.y - 24, '+30 HP', '#5ef2a8');
      } else if (slot.id === 'battery') {
        player.battery = Math.min(100, player.battery + 45);
        window.soundEngine.playPickup(true);
        addFloatingText(player.x, player.y - 24, '+45% BATT', '#fde047');
      } else if (slot.id === 'trap') {
        floorTraps.push({ x: player.x, y: player.y, armed: true, life: 35 });
        window.soundEngine.playDoor();
        addFloatingText(player.x, player.y - 24, 'TRAP ARMED', '#ff8a3d');
      } else if (slot.id === 'decoy') {
        floorDecoys.push({ x: player.x, y: player.y, life: 6.5, ping: 0 });
        window.soundEngine.playSonar(false);
        addFloatingText(player.x, player.y - 24, 'DECOY ACTIVE!', '#7df5d2');
      } else if (slot.id === 'ammo') {
        const targets = enemies.slice(0, 3);
        targets.forEach((t) => {
          damageEnemy(t, 55 * getDamageMult(), '#6ef7ff');
          t.stun = Math.max(t.stun, 1.2);
          lightningArcs.push({ x1: player.x, y1: player.y, x2: t.x, y2: t.y, life: 0.2, color: '#6ef7ff' });
        });
        window.soundEngine.playTaser();
        addFloatingText(player.x, player.y - 24, 'TASER OVERCHARGE!', '#6ef7ff');
      } else if (slot.id === 'core') {
        runCredits += 25;
        runXp += 60;
        window.soundEngine.playLevelUp();
        addFloatingText(player.x, player.y - 24, '+25 CR · +60 XP', '#f7c86a');
      } else if (slot.id === 'document') {
        runCredits += 12;
        runXp += 35;
        window.soundEngine.playPickup(true);
        addFloatingText(player.x, player.y - 24, 'REPORT LOGGED +12 CR', '#f7c86a');
      } else {
        invToast.textContent = 'Used automatically at Supply Crates / Crafting.';
        return;
      }
      meta.removeInventoryAt(selectedInvSlot, 1);
      renderInventory();
    });
  }
  if (invDropBtn) {
    invDropBtn.addEventListener('click', () => {
      const rem = meta.removeInventoryAt(selectedInvSlot, 1);
      if (!rem || !player) return;
      floorItems.push({ x: player.x + 26, y: player.y, id: rem.id, phase: 0 });
      invToast.textContent = `Dropped ${meta.INV_ITEMS[rem.id].name} on floor.`;
      window.soundEngine.playClick();
      renderInventory();
    });
  }
  // Legacy quick-craft listener removed — handled by startTimedCraft() above
  const pauseScreen = document.getElementById('pauseScreen');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseMuteBtn = document.getElementById('pauseMuteBtn');
  const pauseVibeBtn = document.getElementById('pauseVibeBtn');
  const shakeToggle = document.getElementById('shakeToggle');
  const stickSizeSlider = document.getElementById('stickSizeSlider');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const pauseMenuBtn = document.getElementById('pauseMenuBtn');

  let vibeEnabled = true;
  let shakeEnabled = true;
  let dustMotes = [];

  function haptic(ms = 25) {
    if (vibeEnabled && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch {}
    }
  }

  function applyStickScale(val) {
    const s = Number(val) || 1;
    moveZone.style.transform = `scale(${s})`;
    aimZone.style.transform = `scale(${s})`;
    moveZone.style.transformOrigin = 'bottom left';
    aimZone.style.transformOrigin = 'bottom right';
  }

  if (pauseVibeBtn) {
    pauseVibeBtn.addEventListener('click', () => {
      vibeEnabled = !vibeEnabled;
      pauseVibeBtn.textContent = vibeEnabled ? '📳 VIBE ON' : '📴 VIBE OFF';
      if (vibeEnabled) haptic(35);
    });
  }
  if (shakeToggle) {
    shakeToggle.addEventListener('change', () => {
      shakeEnabled = shakeToggle.checked;
      if (!shakeEnabled) cam.shake = 0;
    });
  }
  if (stickSizeSlider) {
    stickSizeSlider.addEventListener('input', () => applyStickScale(stickSizeSlider.value));
  }

  // Meta UI elements
  const hudCallsign = document.getElementById('hudCallsign');
  const callsignInput = document.getElementById('callsignInput');
  const acctLevelText = document.getElementById('acctLevelText');
  const acctXpText = document.getElementById('acctXpText');
  const acctXpBar = document.getElementById('acctXpBar');
  const creditsText = document.getElementById('creditsText');
  const openDailyBtn = document.getElementById('openDailyBtn');
  const dailyDot = document.getElementById('dailyDot');
  const openLockerBtn = document.getElementById('openLockerBtn');
  const openRecordsBtn = document.getElementById('openRecordsBtn');
  const openMissionsBtn = document.getElementById('openMissionsBtn');
  const missionDot = document.getElementById('missionDot');
  const openLabBtn = document.getElementById('openLabBtn');

  const missionsScreen = document.getElementById('missionsScreen');
  const closeMissionsBtn = document.getElementById('closeMissionsBtn');
  const missionsList = document.getElementById('missionsList');
  const achCountText = document.getElementById('achCountText');
  const achievementsGrid = document.getElementById('achievementsGrid');

  const labScreen = document.getElementById('labScreen');
  const closeLabBtn = document.getElementById('closeLabBtn');
  const labCreditsText = document.getElementById('labCreditsText');
  const labGrid = document.getElementById('labGrid');
  const labToast = document.getElementById('labToast');

  const recTabHistory = document.getElementById('recTabHistory');
  const recTabBoard = document.getElementById('recTabBoard');
  const recTabLore = document.getElementById('recTabLore');
  const historyWrap = document.getElementById('historyWrap');
  const boardWrap = document.getElementById('boardWrap');
  const loreWrap = document.getElementById('loreWrap');
  const boardBody = document.getElementById('boardBody');
  const openCapsuleBtn = document.getElementById('openCapsuleBtn');
  const capsuleScreen = document.getElementById('capsuleScreen');
  const closeCapsuleBtn = document.getElementById('closeCapsuleBtn');
  const spinCapsuleBtn = document.getElementById('spinCapsuleBtn');
  const capsuleResultText = document.getElementById('capsuleResultText');
  const modePills = document.querySelectorAll('.mode-pill');
  const stdDiffRow = document.getElementById('stdDiffRow');
  const diffPills = document.querySelectorAll('.diff-pill');

  const lockerScreen = document.getElementById('lockerScreen');
  const closeLockerBtn = document.getElementById('closeLockerBtn');
  const lockerHeading = document.getElementById('lockerHeading');
  const lockTabSkins = document.getElementById('lockTabSkins');
  const lockTabBadges = document.getElementById('lockTabBadges');
  const openStoreBtn = document.getElementById('openStoreBtn');
  const storeScreen = document.getElementById('storeScreen');
  const closeStoreBtn = document.getElementById('closeStoreBtn');
  const storeCreditsText = document.getElementById('storeCreditsText');
  const storeGrid = document.getElementById('storeGrid');
  const storeToast = document.getElementById('storeToast');
  const lockerLevelText = document.getElementById('lockerLevelText');
  const lockerCreditsText = document.getElementById('lockerCreditsText');
  const rarityTabs = document.getElementById('rarityTabs');
  const skinsGrid = document.getElementById('skinsGrid');
  const lockerToast = document.getElementById('lockerToast');
  let lockerSection = 'skins'; // skins | badges
  let activeBoosts = {};

  const dailyScreen = document.getElementById('dailyScreen');
  const closeDailyBtn = document.getElementById('closeDailyBtn');
  const dailyGrid = document.getElementById('dailyGrid');
  const claimDailyBtn = document.getElementById('claimDailyBtn');

  const recordsScreen = document.getElementById('recordsScreen');
  const closeRecordsBtn = document.getElementById('closeRecordsBtn');
  const recCallsign = document.getElementById('recCallsign');
  const recordBests = document.getElementById('recordBests');
  const historyBody = document.getElementById('historyBody');

  // Cloud Save Sync UI
  const openSyncBtn = document.getElementById('openSyncBtn');
  const syncScreen = document.getElementById('syncScreen');
  const closeSyncBtn = document.getElementById('closeSyncBtn');
  const syncCodeDisplay = document.getElementById('syncCodeDisplay');
  const uploadSyncBtn = document.getElementById('uploadSyncBtn');
  const syncCodeInput = document.getElementById('syncCodeInput');
  const loadSyncBtn = document.getElementById('loadSyncBtn');
  const syncStatusText = document.getElementById('syncStatusText');
  const signOutBtn = document.getElementById('signOutBtn');

  // Account Management Modal UI
  const openAccountBtn = document.getElementById('openAccountBtn');
  const accountScreen = document.getElementById('accountScreen');
  const closeAccountBtn = document.getElementById('closeAccountBtn');
  const accountEmailText = document.getElementById('accountEmailText');
  const accountMetaText = document.getElementById('accountMetaText');
  const acctSwitchBtn = document.getElementById('acctSwitchBtn');
  const acctSignOutBtn = document.getElementById('acctSignOutBtn');
  const acctDeleteBtn = document.getElementById('acctDeleteBtn');
  const accountStatusText = document.getElementById('accountStatusText');

  function renderAccountModal() {
    const auth = meta.getAuth();
    const p = meta.getProfile();
    accountEmailText.textContent = auth ? (auth.mode === 'guest' ? 'Guest Mode (Local)' : auth.email || 'Signed In') : 'Not Signed In';
    accountMetaText.textContent = `Callsign: ${p.name} · ACCT LV ${p.level} · ${p.credits} CR`;
    accountStatusText.textContent = '';
  }

  if (openAccountBtn) {
    openAccountBtn.addEventListener('click', () => {
      window.soundEngine.init();
      renderAccountModal();
      accountScreen.classList.remove('hidden');
    });
    closeAccountBtn.addEventListener('click', () => accountScreen.classList.add('hidden'));
    acctSwitchBtn.addEventListener('click', () => {
      accountScreen.classList.add('hidden');
      authStatusText.textContent = '';
      authScreen.classList.remove('hidden');
    });
    acctSignOutBtn.addEventListener('click', () => {
      meta.authSignOut();
      accountScreen.classList.add('hidden');
      authStatusText.textContent = 'Signed out.';
      ensureAuthGate();
    });
    acctDeleteBtn.addEventListener('click', () => {
      if (!confirm('Delete all local K-26 progress (Credits, Skins, Tech Lab, Records) and sign out? This cannot be undone.')) return;
      meta.resetAllLocalData();
      syncProfileUI();
      accountScreen.classList.add('hidden');
      authStatusText.textContent = 'Local account data deleted.';
      ensureAuthGate();
    });
  }

  // Mandatory Sign-In Gate UI
  const authScreen = document.getElementById('authScreen');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authSignInBtn = document.getElementById('authSignInBtn');
  const authSignUpBtn = document.getElementById('authSignUpBtn');
  const authGoogleBtn = document.getElementById('authGoogleBtn');
  const authMagicBtn = document.getElementById('authMagicBtn');
  const authSyncInput = document.getElementById('authSyncInput');
  const authSyncBtn = document.getElementById('authSyncBtn');
  const authGuestBtn = document.getElementById('authGuestBtn');
  const authStatusText = document.getElementById('authStatusText');

  const meta = window.k26Meta;

  function ensureAuthGate() {
    if (!meta.getAuth()) {
      authScreen.classList.remove('hidden');
    } else {
      authScreen.classList.add('hidden');
    }
  }

  authSignInBtn.addEventListener('click', async () => {
    const email = authEmail.value.trim();
    const pass = authPassword.value;
    if (!email || pass.length < 6) {
      authStatusText.textContent = 'Enter a valid email and password (6+ chars).';
      return;
    }
    authStatusText.textContent = 'Signing in...';
    const res = await meta.authSignIn(email, pass);
    authStatusText.textContent = res.msg;
    if (res.ok) {
      window.soundEngine.init();
      window.soundEngine.playPickup(true);
      authScreen.classList.add('hidden');
    }
  });

  authSignUpBtn.addEventListener('click', async () => {
    const email = authEmail.value.trim();
    const pass = authPassword.value;
    if (!email || pass.length < 6) {
      authStatusText.textContent = 'Enter a valid email and password (6+ chars).';
      return;
    }
    authStatusText.textContent = 'Creating account...';
    const res = await meta.authSignUp(email, pass);
    authStatusText.textContent = res.msg;
    if (res.ok && !res.pendingConfirm) {
      window.soundEngine.init();
      window.soundEngine.playLevelUp();
      authScreen.classList.add('hidden');
    }
  });

  // Show any OAuth error returned in URL hash/query cleanly
  try {
    const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search || '');
    const oauthErr = hashParams.get('error_description') || searchParams.get('error_description') || hashParams.get('error') || searchParams.get('error');
    if (oauthErr) {
      authStatusText.textContent = oauthErr.replace(/\+/g, ' ');
      history.replaceState(null, '', window.location.pathname);
    }
  } catch {}

  authGoogleBtn.addEventListener('click', () => {
    authStatusText.textContent = 'Redirecting to Google...';
    meta.authOAuth('google');
  });
  authMagicBtn.addEventListener('click', async () => {
    const email = authEmail.value.trim();
    if (!email) {
      authStatusText.textContent = 'Enter your email address first.';
      return;
    }
    authStatusText.textContent = 'Sending magic link...';
    const res = await meta.authMagicLink(email);
    authStatusText.textContent = res.msg;
  });

  if (authSyncBtn) {
    authSyncBtn.addEventListener('click', async () => {
      authStatusText.textContent = 'Loading cloud profile...';
      const res = await meta.downloadCloudSave(authSyncInput.value);
      authStatusText.textContent = res.ok ? `Welcome back, ${res.name}!` : res.msg;
      if (res.ok) {
        window.soundEngine.init();
        window.soundEngine.playLevelUp();
        meta.authGuest();
        syncProfileUI();
        authScreen.classList.add('hidden');
      }
    });
  }

  authGuestBtn.addEventListener('click', () => {
    window.soundEngine.init();
    meta.authGuest();
    authScreen.classList.add('hidden');
  });

  if (signOutBtn) {
    signOutBtn.addEventListener('click', () => {
      meta.authSignOut();
      syncScreen.classList.add('hidden');
      authStatusText.textContent = '';
      ensureAuthGate();
    });
  }

  ensureAuthGate();

  if (openSyncBtn) {
    openSyncBtn.addEventListener('click', () => {
      window.soundEngine.init();
      syncCodeDisplay.textContent = meta.getSyncCode();
      syncStatusText.textContent = '';
      syncScreen.classList.remove('hidden');
    });
    closeSyncBtn.addEventListener('click', () => syncScreen.classList.add('hidden'));
    uploadSyncBtn.addEventListener('click', async () => {
      syncStatusText.textContent = 'Saving to cloud...';
      const res = await meta.uploadCloudSave();
      syncStatusText.textContent = res.ok ? `Saved! Use code ${res.code} on any device.` : res.msg;
      if (res.ok) window.soundEngine.playPickup(true);
    });
    loadSyncBtn.addEventListener('click', async () => {
      syncStatusText.textContent = 'Loading cloud save...';
      const res = await meta.downloadCloudSave(syncCodeInput.value);
      syncStatusText.textContent = res.ok ? `Loaded ${res.name} (LV ${res.level} · ${res.credits} CR)!` : res.msg;
      if (res.ok) {
        syncCodeDisplay.textContent = res.code;
        window.soundEngine.playLevelUp();
        syncProfileUI();
      }
    });
  }

  // Tutorial UI elements
  const tutorialScreen = document.getElementById('tutorialScreen');
  const openTutorialBtn = document.getElementById('openTutorialBtn');
  const closeTutorialBtn = document.getElementById('closeTutorialBtn');
  const tutStepNum = document.getElementById('tutStepNum');
  const tutTitle = document.getElementById('tutTitle');
  const tutCanvas = document.getElementById('tutCanvas');
  const tutCtx = tutCanvas.getContext('2d');
  const tutDesc = document.getElementById('tutDesc');
  const tutTip = document.getElementById('tutTip');
  const tutDots = document.getElementById('tutDots');
  const tutPrevBtn = document.getElementById('tutPrevBtn');
  const tutSkipBtn = document.getElementById('tutSkipBtn');
  const tutNextBtn = document.getElementById('tutNextBtn');

  const TUTORIAL_KEY = 'k26_tutorial_seen_v1';
  const TUTORIAL_STEPS = [
    {
      title: 'SURVIVE UNTIL DAWN',
      icon: '🕒',
      desc: 'You are trapped inside Sector 09—a dark, flooded quarantine ward. Stay alive for 10:00 until the power grid reboots.',
      tip: 'PC: WASD / Arrows to move  ·  Mobile: Left Thumbstick',
    },
    {
      title: 'LIGHT IS YOUR WEAPON',
      icon: '🔦',
      desc: 'Your flashlight cone doesn’t just reveal horrors—it burns and slows them down. Keep moving through the looping hallways!',
      tip: 'PC: Mouse to aim  ·  Mobile: Right Thumbstick',
    },
    {
      title: 'SONAR FINDS THE HIDDEN',
      icon: '📡',
      desc: 'Trigger Sonar to send a glowing pulse through walls and murky water. It tags nearby monsters so nothing ambushes you.',
      tip: 'PC: Press SPACE  ·  Mobile: Tap SONAR',
    },
    {
      title: 'BLACKOUTS & THE STALKER',
      icon: '⚡',
      desc: 'Every ~55 seconds the lights die and the unkillable Stalker hunts you. Seal doors to stall hordes and flip the lit Breaker Box to banish it.',
      tip: 'PC: Press E  ·  Mobile: Tap DOOR / BREAKER  (+15 HP & +25 CR!)',
    },
    {
      title: 'HEAL, MUTATE & UNLOCK SKINS',
      icon: '🧬',
      desc: 'Collect purple Ichor to level up. Security Gear keeps you safe; Mutations are stronger but raise Corruption. Grab green Medkits (+20 HP) and earn Credits + Account XP for 30 Skins!',
      tip: 'Check DAILY, LOCKER, and RECORDS on the menu anytime.',
    },
  ];
  let tutIndex = 0;
  let tutLaunchAfter = false;

  function renderTutorial() {
    const s = TUTORIAL_STEPS[tutIndex];
    tutStepNum.textContent = tutIndex + 1;
    tutTitle.textContent = s.title;
    tutDesc.textContent = s.desc;
    tutTip.textContent = s.tip;

    tutDots.innerHTML = '';
    TUTORIAL_STEPS.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = 'tut-dot' + (idx === tutIndex ? ' active' : '');
      dot.addEventListener('click', () => {
        tutIndex = idx;
        renderTutorial();
      });
      tutDots.appendChild(dot);
    });

    tutPrevBtn.style.visibility = tutIndex === 0 ? 'hidden' : 'visible';
    const isLast = tutIndex === TUTORIAL_STEPS.length - 1;
    tutNextBtn.textContent = isLast ? (tutLaunchAfter ? 'START SHIFT →' : 'GOT IT ✓') : 'NEXT →';
  }

  function openTutorial(launchAfter = false) {
    tutIndex = 0;
    tutLaunchAfter = launchAfter;
    renderTutorial();
    tutorialScreen.classList.remove('hidden');
  }

  function finishTutorial(startAfter = false) {
    try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
    tutorialScreen.classList.add('hidden');
    if (startAfter && tutLaunchAfter) {
      tutLaunchAfter = false;
      launchShift();
    } else {
      tutLaunchAfter = false;
    }
  }

  openTutorialBtn.addEventListener('click', () => {
    startLiveTutorial();
  });
  closeTutorialBtn.addEventListener('click', () => finishTutorial(false));
  tutSkipBtn.addEventListener('click', () => finishTutorial(true));
  tutPrevBtn.addEventListener('click', () => {
    if (tutIndex > 0) {
      tutIndex--;
      renderTutorial();
    }
  });
  tutNextBtn.addEventListener('click', () => {
    if (tutIndex < TUTORIAL_STEPS.length - 1) {
      tutIndex++;
      renderTutorial();
    } else {
      finishTutorial(true);
    }
  });

  let activeRarityFilter = 'all';
  let currentMode = 'STANDARD'; // STANDARD | HARDCORE | ENDLESS
  let stdDifficulty = 'MEDIUM'; // EASY | MEDIUM | HARD
  let runCredits = 0;
  let runKillCredits = 0;
  let runNormalKills = 0;
  let runXp = 0;
  let runBlackouts = 0;
  let runBosses = 0;
  let runMedkits = 0;
  let blackoutCount = 0;
  let nextBossAt = 150;
  let boss = null;
  let bossProjectiles = [];
  let bossHazards = [];
  let bossIntroTimer = 0;
  let lastDefeatedBy = '';
  let mimicBreaker = null;
  let supplyCrate = null;
  let lorePickup = null;
  let evoSolar = false;
  let evoStorm = false;
  let spores = [];
  let hitstopTimer = 0;
  let lastShareText = '';
  let rippleTimer = 0;
  let noiseRings = [];

  const startBtn = document.getElementById('startBtn');
  const continueBtn = document.getElementById('continueBtn');
  const survivalModeBtn = document.getElementById('survivalModeBtn');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const settingsScreen = document.getElementById('settingsScreen');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const settingsMuteBtn = document.getElementById('settingsMuteBtn');
  const settingsVibeBtn = document.getElementById('settingsVibeBtn');
  const settingsSyncBtn = document.getElementById('settingsSyncBtn');
  const openCreditsBtn = document.getElementById('openCreditsBtn');
  const creditsScreen = document.getElementById('creditsScreen');
  const closeCreditsBtn = document.getElementById('closeCreditsBtn');
  const restartBtn = document.getElementById('restartBtn');
  const modeSelectScreen = document.getElementById('modeSelectScreen');
  const closeModeSelectBtn = document.getElementById('closeModeSelectBtn');
  const confirmStartBtn = document.getElementById('confirmStartBtn');
  const mapSeedInput = document.getElementById('mapSeedInput');
  const locationRow = document.getElementById('locationRow');
  const locationDesc = document.getElementById('locationDesc');

  const LOCATIONS = {
    hospital: {
      id: 'hospital', name: 'ABANDONED HOSPITAL', short: 'HOSPITAL',
      desc: 'Quarantine Ward 09 · Flooded halls, gurneys & drywall shortcuts.',
      darkAlpha: 0.89, tint: '2, 5, 7', particleColor: 'rgba(180, 220, 225, 0.22)',
      wall: '#11171b', wallTop: '#243038', wallFace: '#0b1014', f1: '#11171b', f2: '#131a1f', water: 'rgba(30, 82, 95, 0.34)',
      accent: '#7df5d2', termLabel: 'OVERRIDE TERMINAL', propTheme: 'hospital',
    },
    lab: {
      id: 'lab', name: 'RESEARCH LABORATORY', short: 'RESEARCH LAB',
      desc: 'Bio-Containment Wing · Shattered cryo pods, power relays & cyan mist.',
      darkAlpha: 0.87, tint: '2, 8, 12', particleColor: 'rgba(110, 240, 255, 0.26)',
      wall: '#0d1a22', wallTop: '#1b3545', wallFace: '#081218', f1: '#0e1920', f2: '#112029', water: 'rgba(35, 165, 200, 0.32)',
      accent: '#38bdf8', termLabel: 'POWER RELAY', propTheme: 'lab',
    },
    bunker: {
      id: 'bunker', name: 'UNDERGROUND BUNKER', short: 'BUNKER',
      desc: 'Deep Blast Vault · Concrete corridors, valve puzzles & amber dust.',
      darkAlpha: 0.90, tint: '8, 6, 3', particleColor: 'rgba(247, 200, 106, 0.22)',
      wall: '#1c1814', wallTop: '#332c24', wallFace: '#120f0c', f1: '#181512', f2: '#1e1a16', water: 'rgba(90, 72, 34, 0.36)',
      accent: '#f7c86a', termLabel: 'PRESSURE VALVE', propTheme: 'bunker',
    },
    forest: {
      id: 'forest', name: 'FOREST RESEARCH FACILITY', short: 'FOREST LAB',
      desc: 'Overgrown Outpost · Moonlit emerald fog, signal pylons & spores.',
      darkAlpha: 0.84, tint: '3, 9, 5', particleColor: 'rgba(130, 255, 165, 0.32)',
      wall: '#111a13', wallTop: '#223826', wallFace: '#0b120c', f1: '#101a12', f2: '#142217', water: 'rgba(38, 120, 78, 0.34)',
      accent: '#4ade80', termLabel: 'SIGNAL PYLON', propTheme: 'forest',
    },
    tunnels: {
      id: 'tunnels', name: 'MAINTENANCE TUNNELS', short: 'TUNNELS',
      desc: 'Flooded Drainage Grid · Rusted grates, drainage valves & orange steam.',
      darkAlpha: 0.92, tint: '7, 4, 2', particleColor: 'rgba(255, 159, 67, 0.20)',
      wall: '#181210', wallTop: '#2d201c', wallFace: '#0f0b09', f1: '#14100e', f2: '#191411', water: 'rgba(42, 72, 82, 0.42)',
      accent: '#ff9f43', termLabel: 'DRAINAGE VALVE', propTheme: 'tunnels',
    },
    chamber: {
      id: 'chamber', name: 'EXPERIMENTAL CHAMBER', short: 'CHAMBER',
      desc: 'Anomaly Core Sector · Crimson sigils, containment pylons & relic vault.',
      darkAlpha: 0.91, tint: '10, 2, 6', particleColor: 'rgba(255, 65, 110, 0.28)',
      wall: '#1a0d14', wallTop: '#331726', wallFace: '#10080d', f1: '#140c10', f2: '#1a0f15', water: 'rgba(155, 28, 72, 0.36)',
      accent: '#ff3b6b', termLabel: 'CONTAINMENT PYLON', propTheme: 'chamber',
    },
  };
  let currentLocation = 'hospital';
  let envProps = [];
  let envTerminals = [];
  let secretWalls = [];
  let hiddenLoot = [];
  let spawnZones = [];
  let puzzleSolved = false;
  let hideLockers = [];
  let generators = [];
  let breakables = [];
  let cctvConsoles = [];
  let cctvTimer = 0;
  let thunderFlash = 0;
  let thunderTimer = 18;
  let atmoEventTimer = 34;
  let distortionTimer = 0;
  let lightDipTimer = 0;
  let psychSilhouette = null;
  let falseDart = null;
  let fogBanks = Array.from({ length: 5 }, (_, i) => ({
    x: (i / 5) * 1.2,
    y: 0.18 + ((i * 37) % 64) / 100,
    r: 0.24 + (i % 3) * 0.08,
    vx: 0.012 + (i % 2) * 0.008,
  }));
  let rainDrops = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random(),
    l: 12 + Math.random() * 14,
    v: 0.65 + Math.random() * 0.55,
  }));
  const openAvatarBtn = document.getElementById('openAvatarBtn');
  const topAvatarCanvas = document.getElementById('topAvatarCanvas');
  const avatarScreen = document.getElementById('avatarScreen');
  const closeAvatarBtn = document.getElementById('closeAvatarBtn');
  const avatarGrid = document.getElementById('avatarGrid');

  // Touch control elements
  const touchControls = document.getElementById('touchControls');
  const moveZone = document.getElementById('moveZone');
  const moveKnob = document.getElementById('moveKnob');
  const aimZone = document.getElementById('aimZone');
  const aimKnob = document.getElementById('aimKnob');
  const touchSonarBtn = document.getElementById('touchSonarBtn');
  const touchInteractBtn = document.getElementById('touchInteractBtn');
  const dismissRotateBtn = document.getElementById('dismissRotateBtn');
  const forceLandscapeBtn = document.getElementById('forceLandscapeBtn');
  const rotatePrompt = document.getElementById('rotatePrompt');

  function enterLandscapeFullscreen() {
    enableTouchMode();
    const el = document.documentElement;
    const lock = () => {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        screen.orientation.lock('landscape').catch(() => {});
      }
    };
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().then(lock).catch(lock);
    } else if (el.webkitRequestFullscreen && !document.webkitFullscreenElement) {
      try { el.webkitRequestFullscreen(); } catch {}
      lock();
    } else {
      lock();
    }
  }

  if (forceLandscapeBtn) {
    forceLandscapeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      enterLandscapeFullscreen();
    });
  }

  if (rotatePrompt) {
    rotatePrompt.addEventListener('click', (e) => {
      if (e.target === dismissRotateBtn) return;
      enterLandscapeFullscreen();
    });
  }

  if (dismissRotateBtn) {
    dismissRotateBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      document.body.classList.add('allow-portrait');
    });
  }

  function tryLockLandscape() {
    if (!touchActive && window.innerWidth > 900) return;
    enterLandscapeFullscreen();
  }

  const isTouchDevice =
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;
  let touchActive = isTouchDevice;
  if (touchActive) document.body.classList.add('is-touch');

  const moveStick = { id: null, dx: 0, dy: 0, active: false };
  const aimStick = { id: null, dx: 0, dy: 0, active: false, angle: 0, lastUsed: -10 };

  function resetSticks() {
    moveStick.id = null;
    moveStick.dx = 0;
    moveStick.dy = 0;
    moveStick.active = false;
    moveKnob.style.transform = 'translate3d(0, 0, 0)';
    aimStick.id = null;
    aimStick.dx = 0;
    aimStick.dy = 0;
    aimStick.active = false;
    aimKnob.style.transform = 'translate3d(0, 0, 0)';
  }

  function updateStickPosition(zone, knob, stick, touch, maxDist = 34) {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    stick.dx = dx / maxDist;
    stick.dy = dy / maxDist;
    knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    return dist;
  }

  function enableTouchMode() {
    if (!touchActive) {
      touchActive = true;
      document.body.classList.add('is-touch');
      if (gameState === 'playing') touchControls.classList.remove('hidden');
    }
  }

  window.addEventListener('touchstart', enableTouchMode, { passive: true, once: true });

  moveZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    enableTouchMode();
    if (moveStick.id !== null) return;
    const t = e.changedTouches[0];
    moveStick.id = t.identifier;
    moveStick.active = true;
    updateStickPosition(moveZone, moveKnob, moveStick, t);
  }, { passive: false });

  moveZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === moveStick.id) {
        updateStickPosition(moveZone, moveKnob, moveStick, t);
      }
    }
  }, { passive: false });

  const endMove = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === moveStick.id) {
        moveStick.id = null;
        moveStick.dx = 0;
        moveStick.dy = 0;
        moveStick.active = false;
        moveKnob.style.transform = 'translate3d(0, 0, 0)';
      }
    }
  };
  moveZone.addEventListener('touchend', endMove);
  moveZone.addEventListener('touchcancel', endMove);

  aimZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    enableTouchMode();
    if (aimStick.id !== null) return;
    const t = e.changedTouches[0];
    aimStick.id = t.identifier;
    aimStick.active = true;
    aimStick.lastUsed = elapsed;
    const dist = updateStickPosition(aimZone, aimKnob, aimStick, t);
    if (dist > 6) aimStick.angle = Math.atan2(aimStick.dy, aimStick.dx);
  }, { passive: false });

  aimZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === aimStick.id) {
        aimStick.lastUsed = elapsed;
        const dist = updateStickPosition(aimZone, aimKnob, aimStick, t);
        if (dist > 6) aimStick.angle = Math.atan2(aimStick.dy, aimStick.dx);
      }
    }
  }, { passive: false });

  const endAim = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === aimStick.id) {
        aimStick.id = null;
        aimStick.dx = 0;
        aimStick.dy = 0;
        aimStick.active = false;
        aimKnob.style.transform = 'translate3d(0, 0, 0)';
      }
    }
  };
  aimZone.addEventListener('touchend', endAim);
  aimZone.addEventListener('touchcancel', endAim);

  touchSonarBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === 'playing') triggerSonar(false);
  }, { passive: false });
  touchSonarBtn.addEventListener('click', () => {
    if (gameState === 'playing') triggerSonar(false);
  });

  touchInteractBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === 'playing') interact();
  }, { passive: false });
  touchInteractBtn.addEventListener('click', () => {
    if (gameState === 'playing') interact();
  });

  // Constants
  const TILE = 64;
  const MAP_W = 28;
  const MAP_H = 20;
  const WIN_TIME = 600; // 10:00 shift survival to dawn

  // Active procedurally generated map (fresh layout every shift!)
  let currentMap = [];
  let currentSeed = '';
  let mapRng = Math.random;
  let escapeExit = null;
  let reachableSet = new Set();

  function hashSeedStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getReachableTiles(grid, startX = 13, startY = 9) {
    const visited = new Set();
    const queue = [{ x: startX, y: startY }];
    visited.add(`${startX},${startY}`);
    while (queue.length) {
      const cur = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const key = `${nx},${ny}`;
        if (nx <= 0 || ny <= 0 || nx >= MAP_W - 1 || ny >= MAP_H - 1) continue;
        if (visited.has(key) || grid[ny][nx] === '#') continue;
        visited.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
    return visited;
  }

  function generateMap() {
    // Reproducible seed support (user input or generated short code)
    const rawSeed = mapSeedInput && mapSeedInput.value.trim()
      ? mapSeedInput.value.trim().toUpperCase().slice(0, 16)
      : `K26-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    currentSeed = rawSeed;
    mapRng = mulberry32(hashSeedStr(`${rawSeed}:${currentLocation}:${currentMode}:${stdDifficulty}`));

    // Difficulty-scaled layout parameters
    const isHardMap = currentMode === 'HARDCORE' || stdDifficulty === 'HARD';
    const isEasyMap = currentMode === 'STANDARD' && stdDifficulty === 'EASY';
    const roomCount = isHardMap ? 14 : isEasyMap ? 9 : 12;
    const waterMin = isHardMap ? 16 : isEasyMap ? 6 : 10;
    const waterMax = isHardMap ? 24 : isEasyMap ? 12 : 18;

    // Start filled with walls
    const grid = Array.from({ length: MAP_H }, () => Array(MAP_W).fill('#'));

    const carveRect = (x1, y1, w, h, ch = '.') => {
      for (let y = Math.max(1, y1); y < Math.min(MAP_H - 1, y1 + h); y++) {
        for (let x = Math.max(1, x1); x < Math.min(MAP_W - 1, x1 + w); x++) {
          grid[y][x] = ch;
        }
      }
    };

    const randInt = (min, max) => Math.floor(mapRng() * (max - min + 1)) + min;

    // 1. Carve central spawn atrium (slightly varied size each shift)
    const cx = randInt(11, 13);
    const cy = randInt(7, 8);
    carveRect(cx, cy, randInt(4, 6), randInt(4, 5), '.');

    // 2. Carve looping perimeter ring hallways (random inset) so kiting always flows
    const insetX = randInt(1, 2);
    const insetY = randInt(1, 2);
    carveRect(insetX, insetY, MAP_W - insetX * 2, 1, '.');
    carveRect(insetX, MAP_H - 1 - insetY, MAP_W - insetX * 2, 1, '.');
    carveRect(insetX, insetY, 1, MAP_H - insetY * 2, '.');
    carveRect(MAP_W - 1 - insetX, insetY, 1, MAP_H - insetY * 2, '.');

    // 3. Carve 2 random cross-corridors intersecting the facility
    const hRow = randInt(8, 11);
    const vCol = randInt(12, 15);
    carveRect(1, hRow, MAP_W - 2, 1, '.');
    carveRect(vCol, 1, 1, MAP_H - 2, '.');

    // 4. Carve varied rooms across quadrants & guarantee connections
    const roomCenters = [];
    for (let i = 0; i < roomCount; i++) {
      const rw = randInt(3, 5);
      const rh = randInt(3, 4);
      const rx = randInt(2, MAP_W - rw - 2);
      const ry = randInt(2, MAP_H - rh - 2);
      carveRect(rx, ry, rw, rh, '.');
      const rcx = Math.floor(rx + rw / 2);
      const rcy = Math.floor(ry + rh / 2);
      roomCenters.push({ x: rcx, y: rcy });

      // Always connect room to at least one central cross corridor (zero dead-end islands!)
      const doH = mapRng() < 0.72;
      const doV = mapRng() < 0.72 || !doH;
      if (doH) {
        const startX = Math.min(rcx, vCol);
        const endX = Math.max(rcx, vCol);
        for (let x = startX; x <= endX; x++) grid[rcy][x] = '.';
      }
      if (doV) {
        const startY = Math.min(rcy, hRow);
        const endY = Math.max(rcy, hRow);
        for (let y = startY; y <= endY; y++) grid[y][rcx] = '.';
      }
    }

    // Ensure center tile is always open for spawn
    carveRect(12, 8, 3, 3, '.');

    // 4b. BFS connectivity validator: connect any isolated floor tile back to spawn
    let reach = getReachableTiles(grid, 13, 9);
    for (let y = 2; y < MAP_H - 2; y++) {
      for (let x = 2; x < MAP_W - 2; x++) {
        if (grid[y][x] === '#' || reach.has(`${x},${y}`)) continue;
        // Carve L-corridor toward spawn center
        let tx = x;
        let ty = y;
        while (tx !== 13) { tx += tx < 13 ? 1 : -1; grid[ty][tx] = '.'; }
        while (ty !== 9) { ty += ty < 9 ? 1 : -1; grid[ty][tx] = '.'; }
        reach = getReachableTiles(grid, 13, 9);
      }
    }
    reachableSet = reach;

    // 5. Place flooded water puddles naturally
    for (let i = 0; i < randInt(waterMin, waterMax); i++) {
      const wx = randInt(2, MAP_W - 4);
      const wy = randInt(2, MAP_H - 4);
      if (grid[wy][wx] === '.') {
        grid[wy][wx] = 'W';
        if (mapRng() < 0.65 && grid[wy][wx + 1] === '.') grid[wy][wx + 1] = 'W';
        if (mapRng() < 0.5 && grid[wy + 1][wx] === '.') grid[wy + 1][wx] = 'W';
      }
    }

    // 6. Auto-place Doors in natural 1-tile choke points
    let doorCount = 0;
    const candidates = [];
    for (let y = 2; y < MAP_H - 2; y++) {
      for (let x = 2; x < MAP_W - 2; x++) {
        if (grid[y][x] !== '.') continue;
        const horizChoke = grid[y][x - 1] === '#' && grid[y][x + 1] === '#' && grid[y - 1][x] === '.' && grid[y + 1][x] === '.';
        const vertChoke = grid[y - 1][x] === '#' && grid[y + 1][x] === '#' && grid[y][x - 1] === '.' && grid[y][x + 1] === '.';
        if (horizChoke || vertChoke) candidates.push({ x, y });
      }
    }
    candidates.sort(() => mapRng() - 0.5);
    for (const c of candidates) {
      if (doorCount >= 10) break;
      const nearOther = grid[c.y - 1][c.x] === 'D' || grid[c.y + 1][c.x] === 'D' || grid[c.y][c.x - 1] === 'D' || grid[c.y][c.x + 1] === 'D';
      const nearCenter = Math.hypot(c.x - 13.5, c.y - 9.5) < 3.5;
      if (!nearOther && !nearCenter) {
        grid[c.y][c.x] = 'D';
        doorCount++;
      }
    }

    // 7. Place 3 well-spaced Breaker Boxes in separate quadrants
    const sectors = [
      { x0: 2, x1: 11, y0: 2, y1: 8 },
      { x0: 16, x1: MAP_W - 3, y0: 2, y1: 8 },
      { x0: 2, x1: 11, y0: 11, y1: MAP_H - 3 },
      { x0: 16, x1: MAP_W - 3, y0: 11, y1: MAP_H - 3 },
    ].sort(() => mapRng() - 0.5).slice(0, 3);

    for (const sec of sectors) {
      let placed = false;
      for (let tries = 0; tries < 40; tries++) {
        const bx = randInt(sec.x0, sec.x1);
        const by = randInt(sec.y0, sec.y1);
        if (grid[by][bx] === '.') {
          grid[by][bx] = 'B';
          placed = true;
          break;
        }
      }
      if (!placed) {
        const fallbackX = Math.floor((sec.x0 + sec.x1) / 2);
        const fallbackY = Math.floor((sec.y0 + sec.y1) / 2);
        grid[fallbackY][fallbackX] = 'B';
      }
    }

    // 8. Scatter 6 emergency wall sconces across open rooms
    let lightCount = 0;
    for (let tries = 0; tries < 100 && lightCount < 6; tries++) {
      const lx = randInt(2, MAP_W - 3);
      const ly = randInt(2, MAP_H - 3);
      if (grid[ly][lx] === '.') {
        grid[ly][lx] = 'L';
        lightCount++;
      }
    }

    return grid.map((row) => row.join(''));
  }

  // Upgrade Catalog
  const UPGRADES = [
    {
      id: 'beam', name: 'Halogen Lens', tag: 'SECURITY GEAR', icon: '🔦', mutation: false,
      desc: '+22% flashlight burn DPS, wider beam cone & longer range.',
      max: 6,
    },
    {
      id: 'sonar', name: 'Active Sonar Array', tag: 'SECURITY GEAR', icon: '📡', mutation: false,
      desc: 'Faster sonar cooldown, bigger ring & pings briefly slow monsters.',
      max: 5,
    },
    {
      id: 'taser', name: 'Arc Taser', tag: 'SECURITY GEAR', icon: '⚡', mutation: false,
      desc: 'Auto-zaps the nearest visible horror with crackling chain lightning.',
      max: 5,
    },
    {
      id: 'strobe', name: 'Strobe Camera', tag: 'SECURITY GEAR', icon: '📷', mutation: false,
      desc: 'Periodic blinding flash in front of you that stuns and burns crowds.',
      max: 5,
    },
    {
      id: 'beacon', name: 'Warning Beacon', tag: 'SECURITY GEAR', icon: '🚨', mutation: false,
      desc: 'Drops a rotating emergency light turret that burns circling hordes.',
      max: 4,
    },
    {
      id: 'salt', name: 'Salt Circle Ward', tag: 'SECURITY GEAR', icon: '⭕', mutation: false,
      desc: 'Consecrated ring around your boots slows & scorches anything close.',
      max: 5,
    },
    {
      id: 'extinguisher', name: 'Cryo Extinguisher', tag: 'SECURITY GEAR', icon: '🧯', mutation: false,
      desc: 'Periodic frost blast pushes back and chills nearby enemies.',
      max: 4,
    },
    {
      id: 'medstim', name: 'Emergency Med-Stim', tag: 'SECURITY GEAR', icon: '🩹', mutation: false,
      desc: '+15 Max HP and +0.8 HP/s regen (2x faster near lit sconces or beacons).',
      max: 4,
    },
    // Cursed Mutations
    {
      id: 'ichorleech', name: 'Ichor Leech', tag: 'CURSED MUTATION', icon: '🫀', mutation: true,
      desc: 'Kills have a chance to siphon +2 HP straight back into your veins.',
      risk: '+14% Corruption · Faster, bolder hordes',
      max: 4,
    },
    {
      id: 'eye', name: 'Third Eye Beam', tag: 'CURSED MUTATION', icon: '👁️', mutation: true,
      desc: 'A floating eye locks onto the nearest threat and sears it with violet light.',
      risk: '+18% Corruption · Faster, bolder hordes',
      max: 5,
    },
    {
      id: 'lungs', name: 'Sonar-Lungs', tag: 'CURSED MUTATION', icon: '🫁', mutation: true,
      desc: 'Your sonar becomes a piercing shriek that damages enemies through walls.',
      risk: '+20% Corruption · Screen & audio distortion',
      max: 4,
    },
    {
      id: 'spikes', name: 'Ribcage Halo', tag: 'CURSED MUTATION', icon: '🦴', mutation: true,
      desc: 'Bone spikes orbit your body, impaling horrors that rush through the dark.',
      risk: '+16% Corruption · Heavier blackout pressure',
      max: 5,
    },
    {
      id: 'bloodrush', name: 'Ichor Overdrive', tag: 'CURSED MUTATION', icon: '🩸', mutation: true,
      desc: '+18% move speed, +25% all damage, and stronger ichor magnet pull.',
      risk: '+15% Corruption · Slightly less max HP stability',
      max: 4,
    },
  ];

  // State
  let width = 1280;
  let height = 720;
  let gameState = 'title'; // title | playing | levelup | gameover | victory
  let lastTime = 0;
  let lastDt = 0.016;
  let cachedBeamPts = null;

  let walls = [];
  let waters = [];
  let doors = [];
  let breakers = [];
  let sconces = [];

  let player;
  let enemies = [];
  let stalker = null;
  let ichorDrops = [];
  let medkits = [];
  let particles = [];
  let decals = [];
  let floatingTexts = [];
  let sonarWaves = [];
  let beacons = [];
  let lightningArcs = [];
  let strobeFlashes = [];

  let keys = {};
  let mouse = { x: 640, y: 360, worldX: 640, worldY: 360 };
  let cam = { x: 0, y: 0, shake: 0 };

  let elapsed = 0;
  let kills = 0;
  let spawnTimer = 0;
  let medkitSpawnTimer = 18;
  let healAccum = 0;
  let nextBlackoutAt = 55;
  let isBlackout = false;
  let blackoutTimer = 0;
  let activeBreakerIdx = -1;
  let flickerTimer = 0;
  let flickerMult = 1;
  let globalStrobe = 0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    lightCanvas.width = width;
    lightCanvas.height = height;
  }
  window.addEventListener('resize', resize);
  resize();

  // Build static world data from a freshly generated map
  function buildMap() {
    currentMap = generateMap();
    walls = [];
    waters = [];
    doors = [];
    breakers = [];
    sconces = [];

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const ch = currentMap[y][x];
        const wx = x * TILE;
        const wy = y * TILE;
        if (ch === '#') {
          walls.push({ x, y, wx, wy });
        } else if (ch === 'W') {
          waters.push({ wx, wy, phase: mapRng() * Math.PI * 2 });
        } else if (ch === 'D') {
          doors.push({ x, y, wx, wy, closed: false, locked: false, hp: 100 });
        } else if (ch === 'B') {
          breakers.push({ x, y, wx: wx + TILE / 2, wy: wy + TILE / 2, active: false });
        } else if (ch === 'L') {
          sconces.push({ wx: wx + TILE / 2, wy: wy + TILE / 2, phase: mapRng() * Math.PI * 2 });
        }
      }
    }
    // Lock 1-3 doors based on difficulty (always solvable via guaranteed reachable keycard)
    const lockCount = (currentMode === 'HARDCORE' || stdDifficulty === 'HARD') ? 3 : (stdDifficulty === 'EASY' ? 1 : 2);
    const doorPool = doors.slice().sort(() => mapRng() - 0.5);
    for (let i = 0; i < Math.min(lockCount, doorPool.length); i++) {
      doorPool[i].closed = true;
      doorPool[i].locked = true;
    }
    populateEnvironment();
  }

  function populateEnvironment() {
    envProps = [];
    envTerminals = [];
    secretWalls = [];
    hiddenLoot = [];
    spawnZones = [];
    puzzleSolved = false;
    hideLockers = [];
    generators = [];
    breakables = [];
    cctvConsoles = [];
    cctvTimer = 0;

    const openTiles = [];
    for (let y = 2; y < MAP_H - 2; y++) {
      for (let x = 2; x < MAP_W - 2; x++) {
        if (currentMap[y][x] === '.' && reachableSet.has(`${x},${y}`) && Math.hypot(x - 13.5, y - 9.5) > 3.2) {
          openTiles.push({ x, y, wx: x * TILE + TILE / 2, wy: y * TILE + TILE / 2 });
        }
      }
    }
    const shuffled = openTiles.slice().sort(() => mapRng() - 0.5);

    // Guaranteed reachable Escape Route Exit (unlocks when both puzzle terminals are active)
    const farExit = shuffled.slice().sort((a, b) => Math.hypot(b.x - 13.5, b.y - 9.5) - Math.hypot(a.x - 13.5, a.y - 9.5))[0];
    escapeExit = farExit ? { x: farExit.wx, y: farExit.wy, unlocked: false } : null;

    // Guaranteed accessible Keycard pickup near spawn so locked doors never soft-lock progression
    const keyTile = openTiles.find((t) => Math.hypot(t.x - 13.5, t.y - 9.5) >= 3.5 && Math.hypot(t.x - 13.5, t.y - 9.5) <= 6.5);
    if (keyTile) {
      floorItems.push({ id: 'keycard', x: keyTile.wx, y: keyTile.wy, phase: 0 });
    }

    // 1. Environmental storytelling props (14 lightweight floor props)
    for (let i = 0; i < Math.min(14, shuffled.length); i++) {
      const t = shuffled[i];
      envProps.push({ x: t.wx + (Math.random() - 0.5) * 14, y: t.wy + (Math.random() - 0.5) * 14, variant: i % 3, rot: (Math.random() - 0.5) * 0.5 });
    }

    // 2. Enemy spawn zones (3 pulsing hazard nests across quadrants)
    const zonePool = shuffled.filter((t) => Math.hypot(t.x - 13.5, t.y - 9.5) > 6.5);
    for (let i = 0; i < 3 && i < zonePool.length; i++) {
      spawnZones.push({ x: zonePool[i].wx, y: zonePool[i].wy, r: 34 });
    }

    // 3. Environmental puzzle: 2 interactive terminals that unlock the vault cache
    const termPool = shuffled.filter((t) => Math.hypot(t.x - 13.5, t.y - 9.5) > 5);
    const chosenTerms = [];
    for (const t of termPool) {
      if (chosenTerms.length >= 2) break;
      if (chosenTerms.every((c) => Math.hypot(c.wx - t.wx, c.wy - t.wy) > 320)) {
        chosenTerms.push(t);
        envTerminals.push({ x: t.wx, y: t.wy, active: false, idx: chosenTerms.length });
      }
    }

    // 4. Hidden loot caches (1 unlocked right away, 1 locked by the 2-terminal puzzle)
    const lootPool = termPool.filter((t) => chosenTerms.every((c) => Math.hypot(c.wx - t.wx, c.wy - t.wy) > 150));
    if (lootPool[0]) {
      hiddenLoot.push({ x: lootPool[0].wx, y: lootPool[0].wy, locked: false, opened: false, isVault: false });
    }
    if (lootPool[1]) {
      hiddenLoot.push({ x: lootPool[1].wx, y: lootPool[1].wy, locked: envTerminals.length >= 2, opened: false, isVault: true });
    }

    // 5. Secret breachable passages (2 interior cracked walls separating open tiles)
    const wallCandidates = [];
    for (let y = 2; y < MAP_H - 2; y++) {
      for (let x = 2; x < MAP_W - 2; x++) {
        if (currentMap[y][x] !== '#') continue;
        const hOpen = currentMap[y][x - 1] !== '#' && currentMap[y][x + 1] !== '#';
        const vOpen = currentMap[y - 1][x] !== '#' && currentMap[y + 1][x] !== '#';
        if ((hOpen || vOpen) && Math.hypot(x - 13.5, y - 9.5) > 3.5) {
          wallCandidates.push({ x, y, wx: x * TILE + TILE / 2, wy: y * TILE + TILE / 2 });
        }
      }
    }
    wallCandidates.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(2, wallCandidates.length); i++) {
      secretWalls.push({ ...wallCandidates[i], breached: false });
    }

    // 6. Hiding Lockers & Cupboards (4 spread across the facility)
    const lockerPool = shuffled.filter((t) => Math.hypot(t.x - 13.5, t.y - 9.5) > 3.8);
    for (let i = 0; i < 4 && i < lockerPool.length; i++) {
      hideLockers.push({ x: lockerPool[i].wx, y: lockerPool[i].wy, r: 16 });
    }

    // 7. Backup Generator (1 interactive power unit that recharges battery & calms corruption)
    const genTile = shuffled[4] || shuffled[0];
    if (genTile) {
      generators.push({ x: genTile.wx, y: genTile.wy, cooldown: 0, runningTimer: 0 });
    }

    // 8. Breakable Crates / Glass Cases (6 smashable objects with loot!)
    const breakStart = Math.min(6, Math.max(0, shuffled.length - 6));
    for (let i = breakStart; i < Math.min(breakStart + 6, shuffled.length); i++) {
      const bt = shuffled[i];
      breakables.push({ x: bt.wx, y: bt.wy, hp: 30, broken: false, hitFlash: 0 });
    }

    // 9. Interactive CCTV / Security Computers (2 per map, reveal enemies & objectives for 8s)
    const cctvPool = shuffled.slice(12);
    for (let i = 0; i < 2 && i < cctvPool.length; i++) {
      cctvConsoles.push({ x: cctvPool[i].wx, y: cctvPool[i].wy, cooldown: 0 });
    }
  }

  function isSolidTile(tx, ty, forEnemy = false) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    if (currentMap[ty][tx] === '#') return true;
    if (forEnemy) {
      for (const d of doors) {
        if (d.x === tx && d.y === ty && d.closed) return true;
      }
    }
    return false;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.ceil(dist / 16);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      if (isSolidTile(Math.floor(px / TILE), Math.floor(py / TILE), false)) {
        return false;
      }
    }
    return true;
  }

  function findOpenSpawnNear(cx, cy, minDist, maxDist) {
    for (let i = 0; i < 40; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (!isSolidTile(tx, ty, false)) {
        return { x, y };
      }
    }
    return { x: TILE * 3.5, y: TILE * 6.5 };
  }

  function resetGame() {
    buildMap();
    activeBoosts = meta.consumeRunBoosts();
    const lab = meta.getProfile().lab || {};
    const bonusHp = (lab.hp || 0) * 12 + (activeBoosts.hp40 ? 40 : 0);
    const bonusSpeedMult = 1 + (lab.speed || 0) * 0.04;
    player = {
      x: 13.5 * TILE,
      y: 9.5 * TILE,
      r: 14,
      angle: 0,
      hp: 100 + bonusHp,
      maxHp: 100 + bonusHp,
      stamina: 100,
      maxStamina: 100,
      exhausted: false,
      crouching: false,
      sprinting: false,
      hurtSlow: 0,
      respawnUsed: false,
      lightOn: true,
      battery: 100,
      xp: 0,
      xpNext: 22,
      level: 1,
      speed: Math.round(205 * bonusSpeedMult),
      corruption: 0,
      invuln: 0,
      sonarCd: 0,
      taserCd: 0,
      strobeCd: 0,
      beaconCd: 0,
      extCd: 0,
      eyeCd: 0,
      spikeAngle: 0,
      gear: { beam: 1 },
    };

    enemies = [];
    stalker = null;
    boss = null;
    bossProjectiles = [];
    bossHazards = [];
    bossIntroTimer = 0;
    lastDefeatedBy = '';
    psychSilhouette = null;
    falseDart = null;
    lightDipTimer = 0;
    thunderFlash = 0;
    distortionTimer = 0;
    if (bossIntroBanner) bossIntroBanner.classList.add('hidden');
    mimicBreaker = null;
    noiseRings = [];
    hitstopTimer = 0;
    const cpos = findOpenSpawnNear(player.x, player.y, 380, 720);
    supplyCrate = { x: cpos.x, y: cpos.y, opened: false, phase: 0 };
    const remainingLore = meta.LORE_NOTES.filter((n) => !(meta.getProfile().lore || []).includes(n.id));
    if (remainingLore.length) {
      const lpos = findOpenSpawnNear(player.x, player.y, 260, 620);
      lorePickup = { x: lpos.x, y: lpos.y, collected: false };
    } else {
      lorePickup = null;
    }
    evoSolar = false;
    evoStorm = false;
    if (currentMode === 'BOSS_RUSH') {
      player.gear.beam = 3;
      player.gear.taser = 2;
      player.gear.beacon = 1;
      nextBossAt = 4;
    } else {
      nextBossAt = 150;
    }
    if (currentMode === 'BLACKOUT') {
      isBlackout = true;
      blackoutTimer = 9999;
      const sp = findOpenSpawnNear(player.x, player.y, 380, 560);
      stalker = { x: sp.x, y: sp.y, r: 22, speed: 158, sonarTimer: 2.5 };
    }
    spores = Array.from({ length: 28 }, () => ({
      x: Math.random() * MAP_W * TILE,
      y: Math.random() * MAP_H * TILE,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18,
      r: 1.5 + Math.random() * 2,
    }));
    dustMotes = Array.from({ length: 34 }, () => ({
      x: Math.random() * MAP_W * TILE,
      y: Math.random() * MAP_H * TILE,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      r: 1 + Math.random() * 1.4,
      a: 0.25 + Math.random() * 0.45,
    }));
    ichorDrops = [];
    medkits = [];
    batteries = [];
    floorTraps = [];
    floorDecoys = [];
    floorItems = [];
    footprints = [];
    footprintTimer = 0;
    particles = [];
    decals = [];
    floatingTexts = [];
    sonarWaves = [];
    beacons = [];
    lightningArcs = [];
    strobeFlashes = [];

    elapsed = 0;
    kills = 0;
    runCredits = 0;
    runKillCredits = 0;
    runNormalKills = 0;
    runXp = 0;
    runBlackouts = 0;
    runBosses = 0;
    runMedkits = 0;
    blackoutCount = 0;
    nextBossAt = 150;
    rippleTimer = 0;
    spawnTimer = 0.6;
    medkitSpawnTimer = 18;
    healAccum = 0;
    nextBlackoutAt = 55;
    isBlackout = false;
    blackoutTimer = 0;
    activeBreakerIdx = -1;
    flickerTimer = 0;
    flickerMult = 1;
    globalStrobe = 0;

    cam.x = player.x - width / 2;
    cam.y = player.y - height / 2;
    cam.shake = 0;

    // Seed a few initial horrors in the dark + 2 medkits in the ward
    for (let i = 0; i < 6; i++) {
      spawnEnemy();
    }
    for (let i = 0; i < (activeBoosts.medpack ? 5 : 2); i++) {
      const mpos = findOpenSpawnNear(player.x, player.y, 140, 520);
      medkits.push({ x: mpos.x, y: mpos.y, r: 10, phase: Math.random() * Math.PI * 2 });
    }
    for (let i = 0; i < 3; i++) {
      const bpos = findOpenSpawnNear(player.x, player.y, 200, 620);
      batteries.push({ x: bpos.x, y: bpos.y, r: 9, phase: Math.random() * Math.PI * 2 });
    }
    const boostNames = Object.keys(activeBoosts);
    if (boostNames.length) {
      addFloatingText(player.x, player.y - 42, `${boostNames.length} BOOST${boostNames.length > 1 ? 'S' : ''} ACTIVE!`, '#f7c86a');
    }

    updateGearStrip();
    // Weapon Evolutions / Synergies!
    if (!evoSolar && (player.gear.beam || 0) >= 4 && (player.gear.beacon || 0) >= 2) {
      evoSolar = true;
      window.soundEngine.playLevelUp();
      globalStrobe = 0.7;
      addFloatingText(player.x, player.y - 46, 'EVOLVED: ☀️ SOLAR ARRAY!', '#ffe066');
    }
    if (!evoStorm && (player.gear.taser || 0) >= 3 && (player.gear.sonar || 0) >= 2) {
      evoStorm = true;
      window.soundEngine.playLevelUp();
      globalStrobe = 0.6;
      addFloatingText(player.x, player.y - 46, 'EVOLVED: ⛈️ STORM COIL!', '#6ef7ff');
    }
    updateHUD();
  }

  const tutLiveBanner = document.getElementById('tutLiveBanner');
  const tutLiveStep = document.getElementById('tutLiveStep');
  const tutLivePrompt = document.getElementById('tutLivePrompt');
  const tutLiveHint = document.getElementById('tutLiveHint');
  const tutLiveFill = document.getElementById('tutLiveFill');
  const tutLiveSkipBtn = document.getElementById('tutLiveSkipBtn');

  let liveTutorial = false;
  let liveTutStage = 0; // 0: move, 1: burn dummy, 2: sonar, 3: breaker, 4: pickup
  let liveTutMoved = 0;
  let liveTutSonarUsed = false;
  let liveTutBreakerDone = false;
  let liveTutPicked = 0;

  function updateLiveTutBanner() {
    if (!liveTutorial) {
      tutLiveBanner.classList.add('hidden');
      return;
    }
    tutLiveBanner.classList.remove('hidden');
    tutLiveStep.textContent = `TRAINING ${Math.min(5, liveTutStage + 1)} / 5`;
    if (liveTutStage === 0) {
      tutLivePrompt.textContent = 'MOVE AROUND';
      tutLiveHint.textContent = touchActive ? 'Drag LEFT THUMBSTICK' : 'Press WASD / Arrow Keys';
      tutLiveFill.style.width = Math.min(100, (liveTutMoved / 120) * 100) + '%';
    } else if (liveTutStage === 1) {
      tutLivePrompt.textContent = 'BURN THE HORROR';
      tutLiveHint.textContent = touchActive ? 'Aim RIGHT THUMBSTICK at the target' : 'Aim MOUSE Flashlight at the target';
      const e = enemies[0];
      const pct = e ? Math.max(0, (1 - e.hp / e.maxHp) * 100) : 100;
      tutLiveFill.style.width = pct + '%';
    } else if (liveTutStage === 2) {
      tutLivePrompt.textContent = 'SEND SONAR PING';
      tutLiveHint.textContent = touchActive ? 'Tap SONAR button' : 'Press SPACEBAR';
      tutLiveFill.style.width = liveTutSonarUsed ? '100%' : '10%';
    } else if (liveTutStage === 3) {
      tutLivePrompt.textContent = 'FLIP THE BREAKER';
      tutLiveHint.textContent = touchActive ? 'Walk to yellow box & tap BREAKER' : 'Walk to yellow box & press E';
      tutLiveFill.style.width = liveTutBreakerDone ? '100%' : '20%';
    } else {
      tutLivePrompt.textContent = 'GRAB ICHOR & MEDKIT';
      tutLiveHint.textContent = 'Walk over the glowing pickups';
      tutLiveFill.style.width = Math.min(100, (liveTutPicked / 2) * 100) + '%';
    }
  }

  function advanceLiveTut(stage) {
    liveTutStage = stage;
    window.soundEngine.playPickup(true);
    if (stage === 1) {
      enemies = [{
        id: nextEnemyId++,
        type: 'crawler',
        x: player.x + 150,
        y: player.y,
        hp: 45,
        maxHp: 45,
        speed: 0,
        r: 16,
        dmg: 0,
        xp: 0,
        color: '#89a894',
        burnTimer: 0,
        sonarTimer: 6,
        stun: 0,
        slow: 0,
        hitFlash: 0,
      }];
      addFloatingText(player.x + 150, player.y - 26, 'SHINE LIGHT HERE', '#ffe066');
    } else if (stage === 2) {
      addFloatingText(player.x, player.y - 30, 'GOOD! NOW PRESS SONAR', '#7df5d2');
    } else if (stage === 3) {
      isBlackout = true;
      blackoutTimer = 99;
      activeBreakerIdx = 0;
      const b = breakers[0];
      b.x = Math.floor((player.x + 130) / TILE);
      b.y = Math.floor(player.y / TILE);
      b.wx = b.x * TILE + TILE / 2;
      b.wy = b.y * TILE + TILE / 2;
      if (isSolidTile(b.x, b.y, false)) {
        b.x = Math.floor(player.x / TILE);
        b.y = Math.floor(player.y / TILE) - 1;
        b.wx = b.x * TILE + TILE / 2;
        b.wy = b.y * TILE + TILE / 2;
      }
      breakers.forEach((br, idx) => (br.active = idx === 0));
      addFloatingText(b.wx, b.wy - 28, 'HIT BREAKER [E]', '#f7c86a');
    } else if (stage === 4) {
      isBlackout = false;
      breakers.forEach((br) => (br.active = false));
      activeBreakerIdx = -1;
      ichorDrops.push({ x: player.x + 70, y: player.y - 20, val: 5, r: 7, phase: 0 });
      medkits.push({ x: player.x + 70, y: player.y + 30, r: 10, phase: 0 });
      player.hp = Math.max(60, player.hp - 25);
      addFloatingText(player.x + 70, player.y - 42, 'COLLECT BOTH', '#5ef2a8');
    } else if (stage >= 5) {
      liveTutorial = false;
      tutLiveBanner.classList.add('hidden');
      try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
      addFloatingText(player.x, player.y - 34, 'TRAINING COMPLETE!', '#7df5d2');
      window.soundEngine.playLevelUp();
      setTimeout(() => launchShift(), 700);
      return;
    }
    updateLiveTutBanner();
  }

  function startLiveTutorial() {
    window.soundEngine.init();
    tryLockLandscape();
    resetGame();
    resetSticks();
    liveTutorial = true;
    liveTutStage = 0;
    liveTutMoved = 0;
    liveTutSonarUsed = false;
    liveTutBreakerDone = false;
    liveTutPicked = 0;
    enemies = [];
    ichorDrops = [];
    medkits = [];
    titleScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    levelUpScreen.classList.add('hidden');
    tutorialScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    if (touchActive) touchControls.classList.remove('hidden');
    gameState = 'playing';
    updateLiveTutBanner();
  }

  tutLiveSkipBtn.addEventListener('click', () => {
    liveTutorial = false;
    tutLiveBanner.classList.add('hidden');
    try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
    launchShift();
  });

  function launchShift() {
    liveTutorial = false;
    tutLiveBanner.classList.add('hidden');
    window.soundEngine.init();
    tryLockLandscape();
    resetGame();
    resetSticks();
    titleScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    levelUpScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    if (touchActive) touchControls.classList.remove('hidden');
    gameState = 'playing';
    triggerSonar(true);
  }

  function startGame() {
    window.soundEngine.init();
    let seen = false;
    try { seen = localStorage.getItem(TUTORIAL_KEY) === '1'; } catch {}
    if (!seen && gameState === 'title') {
      startLiveTutorial();
      return;
    }
    launchShift();
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === 'escape' && (gameState === 'playing' || gameState === 'paused' || gameState === 'inventory')) {
      e.preventDefault();
      if (gameState === 'inventory') toggleInventory();
      else togglePause();
      return;
    }
    if (k === 'i' && (gameState === 'playing' || gameState === 'inventory')) {
      e.preventDefault();
      toggleInventory();
      return;
    }
    if (gameState !== 'playing') return;
    if (k === ' ') {
      e.preventDefault();
      triggerSonar(false);
    } else if (k === 'e') {
      interact();
    } else if (k === 'r') {
      tempLockNearestDoor();
    } else if (k === 'f') {
      toggleFlashlight();
    } else if (k === 't') {
      cycleBeamType();
    } else if (k === 'f3') {
      e.preventDefault();
      showAiDebug = !showAiDebug;
      addFloatingText(player.x, player.y - 32, showAiDebug ? 'AI DEBUG: ON' : 'AI DEBUG: OFF', '#7df5d2');
    } else if (k === 'f4') {
      e.preventDefault();
      showPerfHud = !showPerfHud;
      if (togglePerfBtn) togglePerfBtn.textContent = showPerfHud ? '📊 PERF HUD: ON' : '📊 PERF HUD: OFF';
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  // Wire cinematic hover & click SFX across all main menu items
  document.querySelectorAll('.cinema-item, .cinema-pill').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      window.soundEngine.init();
      window.soundEngine.playHover();
    });
    el.addEventListener('click', () => {
      window.soundEngine.init();
      window.soundEngine.playClick();
    });
  });

  // Main menu: CONTINUE (launches immediately in last/selected mode)
  if (continueBtn) {
    continueBtn.addEventListener('click', () => {
      window.soundEngine.init();
      startGame();
    });
  }

  // Main menu: SURVIVAL MODE (launches directly into ENDLESS biome)
  if (survivalModeBtn) {
    survivalModeBtn.addEventListener('click', () => {
      window.soundEngine.init();
      currentMode = 'ENDLESS';
      modePills.forEach((p) => p.classList.toggle('active', p.dataset.mode === 'ENDLESS'));
      stdDiffRow.classList.add('hidden');
      startGame();
    });
  }

  // Main menu: SETTINGS modal
  if (openSettingsBtn) {
    openSettingsBtn.addEventListener('click', () => {
      window.soundEngine.init();
      if (settingsMuteBtn) settingsMuteBtn.textContent = window.soundEngine.muted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
      if (settingsVibeBtn) settingsVibeBtn.textContent = vibeEnabled ? '📳 VIBRATION: ON' : '📴 VIBRATION: OFF';
      settingsScreen.classList.remove('hidden');
    });
    closeSettingsBtn.addEventListener('click', () => settingsScreen.classList.add('hidden'));
    settingsMuteBtn.addEventListener('click', () => {
      window.soundEngine.toggleMute();
      syncMuteUI();
      settingsMuteBtn.textContent = window.soundEngine.muted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
    });
    settingsVibeBtn.addEventListener('click', () => {
      vibeEnabled = !vibeEnabled;
      if (pauseVibeBtn) pauseVibeBtn.textContent = vibeEnabled ? '📳 VIBE ON' : '📴 VIBE OFF';
      settingsVibeBtn.textContent = vibeEnabled ? '📳 VIBRATION: ON' : '📴 VIBRATION: OFF';
      if (vibeEnabled) haptic(35);
    });
    settingsSyncBtn.addEventListener('click', () => {
      settingsScreen.classList.add('hidden');
      syncCodeDisplay.textContent = meta.getSyncCode();
      syncStatusText.textContent = '';
      syncScreen.classList.remove('hidden');
    });
  }

  // Mobile controls config & layout presets (outer scope so update/render can read mobileCfg)
  let mobileCfg = { aimSens: 1.0, layout: 'default' };
  try {
    const savedMc = JSON.parse(localStorage.getItem('k26_mobile_cfg') || 'null');
    if (savedMc && typeof savedMc === 'object') {
      if (typeof savedMc.aimSens === 'number') mobileCfg.aimSens = Math.max(0.5, Math.min(2.0, savedMc.aimSens));
      if (['default', 'compact', 'lefty'].includes(savedMc.layout)) mobileCfg.layout = savedMc.layout;
    }
  } catch {}
  function applyMobileCfg() {
    if (!touchControls) return;
    touchControls.classList.remove('layout-compact', 'layout-lefty');
    if (mobileCfg.layout === 'compact') touchControls.classList.add('layout-compact');
    if (mobileCfg.layout === 'lefty') touchControls.classList.add('layout-lefty');
  }
  applyMobileCfg();

  const touchBagBtn = document.getElementById('touchBagBtn');
  if (touchBagBtn && bagBtn) {
    touchBagBtn.addEventListener('touchstart', (e) => { e.preventDefault(); bagBtn.click(); }, { passive: false });
    touchBagBtn.addEventListener('click', () => bagBtn.click());
  }
  const aimSensSlider = document.getElementById('aimSensSlider');
  if (aimSensSlider) {
    aimSensSlider.value = Math.round(mobileCfg.aimSens * 100);
    aimSensSlider.addEventListener('input', () => {
      mobileCfg.aimSens = Math.max(0.5, Math.min(2.0, Number(aimSensSlider.value) / 100));
      try { localStorage.setItem('k26_mobile_cfg', JSON.stringify(mobileCfg)); } catch {}
    });
  }
  const touchLayoutSelect = document.getElementById('touchLayoutSelect');
  if (touchLayoutSelect) {
    touchLayoutSelect.value = mobileCfg.layout;
    touchLayoutSelect.addEventListener('change', () => {
      mobileCfg.layout = touchLayoutSelect.value;
      applyMobileCfg();
      try { localStorage.setItem('k26_mobile_cfg', JSON.stringify(mobileCfg)); } catch {}
    });
  }

  // Graphics quality presets & adaptive performance config (outer scope so update/render/pool can read gfx)
  const GFX_PRESETS = {
    low:    { rays: 18, maxParticles: 60,  maxTexts: 16, fogCount: 0, rainCount: 0,  dprCap: 1.0  },
    medium: { rays: 28, maxParticles: 120, maxTexts: 24, fogCount: 3, rainCount: 45, dprCap: 1.25 },
    high:   { rays: 42, maxParticles: 220, maxTexts: 36, fogCount: 5, rainCount: 90, dprCap: 2.0  },
  };
  let gfxSetting = 'auto';
  try {
    const savedGfx = localStorage.getItem('k26_gfx_cfg');
    if (savedGfx && ['auto', 'low', 'medium', 'high'].includes(savedGfx)) gfxSetting = savedGfx;
  } catch {}
  function resolveGfxPreset() {
    if (gfxSetting !== 'auto') return GFX_PRESETS[gfxSetting] || GFX_PRESETS.medium;
    const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse && (lowMem || lowCores)) return GFX_PRESETS.low;
    if (isCoarse || lowMem || lowCores) return GFX_PRESETS.medium;
    return GFX_PRESETS.high;
  }
  let gfx = resolveGfxPreset();
  let showPerfHud = false;
  let perfFps = 60;
  let perfFrameMs = 16.6;
  let perfFrames = 0;
  let perfAccum = 0;

  const gfxPresetSelect = document.getElementById('gfxPresetSelect');
  const togglePerfBtn = document.getElementById('togglePerfBtn');
  if (gfxPresetSelect) {
    gfxPresetSelect.value = gfxSetting;
    gfxPresetSelect.addEventListener('change', () => {
      gfxSetting = gfxPresetSelect.value;
      gfx = resolveGfxPreset();
      try { localStorage.setItem('k26_gfx_cfg', gfxSetting); } catch {}
    });
  }
  if (togglePerfBtn) {
    togglePerfBtn.addEventListener('click', () => {
      showPerfHud = !showPerfHud;
      togglePerfBtn.textContent = showPerfHud ? '📊 PERF HUD: ON' : '📊 PERF HUD: OFF';
    });
  }

  // Separate audio bus volume sliders
  [['volMaster', 'master'], ['volMusic', 'music'], ['volSfx', 'sfx'], ['volAmbient', 'ambient']].forEach(([elId, bus]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (window.soundEngine.volumes && typeof window.soundEngine.volumes[bus] === 'number') {
      el.value = Math.round(window.soundEngine.volumes[bus] * 100);
    }
    el.addEventListener('input', () => {
      window.soundEngine.init();
      if (window.soundEngine.setVolume) window.soundEngine.setVolume(bus, Number(el.value) / 100);
    });
  });

  // Main menu: CREDITS modal
  if (openCreditsBtn) {
    openCreditsBtn.addEventListener('click', () => {
      window.soundEngine.init();
      creditsScreen.classList.remove('hidden');
    });
    closeCreditsBtn.addEventListener('click', () => creditsScreen.classList.add('hidden'));
  }

  // Main screen NEW GAME opens the clean Mode & Difficulty selector modal
  startBtn.addEventListener('click', () => {
    window.soundEngine.init();
    modeSelectScreen.classList.remove('hidden');
  });
  if (locationRow) {
    locationRow.querySelectorAll('.loc-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const locId = btn.dataset.loc;
        if (!LOCATIONS[locId]) return;
        currentLocation = locId;
        locationRow.querySelectorAll('.loc-pill').forEach((b) => b.classList.toggle('active', b === btn));
        if (locationDesc) locationDesc.textContent = LOCATIONS[locId].desc;
        if (window.soundEngine.playClick) window.soundEngine.playClick();
      });
    });
  }
  if (closeModeSelectBtn) {
    closeModeSelectBtn.addEventListener('click', () => modeSelectScreen.classList.add('hidden'));
  }
  if (confirmStartBtn) {
    confirmStartBtn.addEventListener('click', () => {
      modeSelectScreen.classList.add('hidden');
      startGame();
    });
  }
  restartBtn.addEventListener('click', startGame);

  function renderTopAvatar() {
    if (!topAvatarCanvas) return;
    const avSkin = meta.getAvatarSkin();
    meta.drawSkinPreview(topAvatarCanvas, avSkin);
    if (openAvatarBtn) {
      openAvatarBtn.style.borderColor = meta.RARITIES[avSkin.rarity].color;
    }
  }

  function renderAvatarPicker() {
    const p = meta.getProfile();
    const ownedAvs = Array.isArray(p.ownedAvatars) ? p.ownedAvatars : ['night_guard'];
    const activeId = meta.getAvatarSkin().id;
    const avatarToast = document.getElementById('avatarToast');
    avatarGrid.innerHTML = '';
    meta.SKINS.forEach((skin) => {
      const rInfo = meta.RARITIES[skin.rarity];
      const owned = ownedAvs.includes(skin.id);
      const equipped = skin.id === activeId;
      const unlocked = p.level >= rInfo.unlockLv || owned;
      const price = meta.getAvatarPrice(skin);

      const card = document.createElement('div');
      card.className = 'avatar-card' + (equipped ? ' equipped' : '') + (!unlocked ? ' locked' : '');
      card.style.setProperty('--rarity-color', rInfo.color);

      const cv = document.createElement('canvas');
      cv.width = 96;
      cv.height = 96;
      meta.drawSkinPreview(cv, skin);

      const nm = document.createElement('div');
      nm.className = 'avatar-name';
      nm.textContent = skin.name;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.width = '100%';
      if (equipped) {
        btn.className = 'skin-action-btn equipped';
        btn.textContent = 'EQUIPPED';
      } else if (owned) {
        btn.className = 'skin-action-btn equip';
        btn.textContent = 'EQUIP';
      } else if (!unlocked) {
        btn.className = 'skin-action-btn locked';
        btn.textContent = `LV ${rInfo.unlockLv}`;
      } else {
        btn.className = 'skin-action-btn buy';
        btn.textContent = `${price} CR`;
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (equipped) return;
        const res = meta.buyOrEquipAvatar(skin.id);
        if (avatarToast) {
          avatarToast.textContent = res.ok
            ? (res.action === 'bought' ? `Bought & equipped ${res.skin.name} badge!` : `Equipped ${res.skin.name} badge`)
            : res.msg;
        }
        if (res.ok) window.soundEngine.playPickup(res.action === 'bought');
        syncProfileUI();
        renderAvatarPicker();
      });

      card.appendChild(cv);
      card.appendChild(nm);
      card.appendChild(btn);
      avatarGrid.appendChild(card);
    });
  }

  if (openAvatarBtn) {
    openAvatarBtn.addEventListener('click', () => {
      window.soundEngine.init();
      renderAvatarPicker();
      avatarScreen.classList.remove('hidden');
    });
    closeAvatarBtn.addEventListener('click', () => avatarScreen.classList.add('hidden'));
  }

  function getModeLabel() {
    if (currentMode === 'STANDARD') return `STD · ${stdDifficulty}`;
    if (currentMode === 'BOSS_RUSH') return 'BOSS RUSH';
    return currentMode;
  }

  function getDiffMultipliers() {
    if (currentMode === 'BLACKOUT') return { hp: 1.25, spd: 1.15, dmg: 1.25, reward: 2.0, spawn: 0.9 };
    if (currentMode === 'BOSS_RUSH') return { hp: 1.15, spd: 1.1, dmg: 1.1, reward: 1.6, spawn: 1.4 };
    if (currentMode === 'HARDCORE') return { hp: 1.3, spd: 1.18, dmg: 1.25, reward: 1.5, spawn: 0.85 };
    if (currentMode === 'ENDLESS') return { hp: 1.05, spd: 1.05, dmg: 1.0, reward: 1.2, spawn: 0.92 };
    if (stdDifficulty === 'EASY') return { hp: 0.72, spd: 0.85, dmg: 0.7, reward: 0.8, spawn: 1.25 };
    if (stdDifficulty === 'HARD') return { hp: 1.25, spd: 1.12, dmg: 1.2, reward: 1.25, spawn: 0.85 };
    return { hp: 1.0, spd: 1.0, dmg: 1.0, reward: 1.0, spawn: 1.0 };
  }

  // Mode selector pills
  modePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      currentMode = pill.dataset.mode || 'STANDARD';
      modePills.forEach((p) => p.classList.toggle('active', p === pill));
      stdDiffRow.classList.toggle('hidden', currentMode !== 'STANDARD');
    });
  });

  // Standard difficulty pills (Easy / Medium / Hard)
  diffPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      stdDifficulty = pill.dataset.diff || 'MEDIUM';
      diffPills.forEach((p) => p.classList.toggle('active', p === pill));
    });
  });

  // Meta UI helpers
  function syncProfileUI() {
    const p = meta.getProfile();
    const need = meta.xpForNextLevel(p.level);
    callsignInput.value = p.name;
    hudCallsign.textContent = p.name;
    acctLevelText.textContent = p.level;
    acctXpText.textContent = `${p.xp} / ${need} XP`;
    acctXpBar.style.width = Math.min(100, (p.xp / need) * 100) + '%';
    creditsText.textContent = p.credits;
    lockerLevelText.textContent = p.level;
    lockerCreditsText.textContent = p.credits;
    labCreditsText.textContent = p.credits;
    recCallsign.textContent = p.name;
    renderTopAvatar();
    dailyDot.classList.toggle('hidden', !meta.canClaimDaily());
    missionDot.classList.toggle('hidden', !meta.hasClaimableMissions());
  }

  function renderMissions() {
    const p = meta.getProfile();
    const missions = meta.ensureDailyMissions();
    missionsList.innerHTML = '';
    missions.forEach((m) => {
      const done = m.progress >= m.target;
      const row = document.createElement('div');
      row.className = 'mission-row' + (done && !m.claimed ? ' done' : '');
      const pct = Math.min(100, (m.progress / m.target) * 100);
      row.innerHTML = `
        <div class="mission-info">
          <div class="mission-title">${m.title} <span style="color:#f7c86a;font-size:11px;">+${m.credits} CR · +${m.xp} XP</span></div>
          <div class="mission-desc">${m.desc} (${Math.min(m.target, m.progress)} / ${m.target})</div>
          <div class="mission-prog"><div style="width:${pct}%"></div></div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-action-btn ' + (m.claimed ? 'equipped' : done ? 'buy' : 'locked');
      btn.style.marginTop = '0';
      btn.style.minWidth = '86px';
      btn.textContent = m.claimed ? 'CLAIMED' : done ? 'CLAIM' : 'IN PROG';
      btn.disabled = !done || m.claimed;
      btn.addEventListener('click', () => {
        const res = meta.claimMission(m.id);
        if (!res) return;
        window.soundEngine.playLevelUp();
        syncProfileUI();
        renderMissions();
      });
      row.appendChild(btn);
      missionsList.appendChild(row);
    });

    achCountText.textContent = `${p.achievements.length} / ${meta.ACHIEVEMENTS.length}`;
    achievementsGrid.innerHTML = '';
    meta.ACHIEVEMENTS.forEach((a) => {
      const unlocked = p.achievements.includes(a.id);
      const card = document.createElement('div');
      card.className = 'ach-card' + (unlocked ? ' unlocked' : '');
      card.innerHTML = `
        <div class="ach-name">${unlocked ? '🏆 ' : '🔒 '}${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
        <div class="ach-reward">+${a.credits} CR · +${a.xp} XP</div>
      `;
      achievementsGrid.appendChild(card);
    });
    renderStoryAndTapes();
    renderExtendedMissions();
  }

  let activeMissionCat = 'all';
  const extMissionsList = document.getElementById('extMissionsList');
  const missionCatTabs = document.getElementById('missionCatTabs');
  if (missionCatTabs) {
    missionCatTabs.querySelectorAll('[data-mcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMissionCat = btn.dataset.mcat || 'all';
        missionCatTabs.querySelectorAll('[data-mcat]').forEach((b) => b.classList.toggle('active', b === btn));
        renderExtendedMissions();
      });
    });
  }

  function renderExtendedMissions() {
    if (!extMissionsList || !meta.getExtendedMissions) return;
    const list = meta.getExtendedMissions(activeMissionCat);
    extMissionsList.innerHTML = '';
    list.forEach((m) => {
      const done = m.progress >= m.target;
      const pct = Math.min(100, (m.progress / m.target) * 100);
      const isHidden = m.secret && !done && m.progress === 0;
      const row = document.createElement('div');
      row.className = 'mission-row' + (done && !m.claimed ? ' done' : '');
      row.innerHTML = `
        <div class="mission-info">
          <div class="mission-title">${m.title}<span class="diff-badge ${m.diff}">${m.diff}</span> <span style="color:#f7c86a;font-size:11px;">+${m.credits} CR · +${m.xp} XP</span></div>
          <div class="mission-desc">${isHidden ? 'Redacted directive. Continue exploring Sector 09.' : `${m.desc} — <strong>${m.obj}</strong> (${Math.min(m.target, m.progress)} / ${m.target})`}</div>
          <div class="mission-prog"><div style="width:${pct}%"></div></div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-action-btn ' + (m.claimed ? 'equipped' : done ? 'buy' : 'locked');
      btn.style.marginTop = '0';
      btn.style.minWidth = '86px';
      btn.textContent = m.claimed ? 'CLAIMED' : done ? 'CLAIM' : m.cat.toUpperCase();
      btn.disabled = !done || m.claimed;
      btn.addEventListener('click', () => {
        const res = meta.claimExtendedMission(m.id);
        if (!res) return;
        window.soundEngine.playLevelUp();
        syncProfileUI();
        renderExtendedMissions();
      });
      row.appendChild(btn);
      extMissionsList.appendChild(row);
    });
  }

  const STORY_CHAPTERS = [
    {
      ch: 'CH. 01', loc: 'hospital', title: 'THE DEAD FREQUENCY', char: 'Dr. Helena Voss',
      main: 'Answer the 114.2 MHz distress signal inside Ward 09.',
      side: 'Find 1 Lore Note & breach a drywall shortcut.',
      clue: 'Gurneys point inward—not toward the exit.',
      twist: false,
    },
    {
      ch: 'CH. 02', loc: 'lab', title: 'SHATTERED GLASS', char: 'Unit-04 ("Echo")',
      main: 'Restore 2 Power Relays to unlock the Bio-Vault.',
      side: 'Activate a CCTV Console to track Ward subjects.',
      clue: 'One cryo pod is labeled with your exact badge prefix.',
      twist: false,
    },
    {
      ch: 'CH. 03', loc: 'bunker', title: 'SEALED ORDER', char: 'Foreman K. Mercer',
      main: 'Turn 2 Pressure Valves & find a Keycard.',
      side: 'Barricade a door ([R]) during a blackout.',
      clue: 'Blast locks were welded shut from the inside.',
      twist: false,
    },
    {
      ch: 'CH. 04', loc: 'forest', title: 'OUTPOST ECHO', char: 'The Signal',
      main: 'Power 2 Signal Pylons to trace the beacon source.',
      side: 'Collect 2 hidden items from breakable crates.',
      clue: 'The distress broadcast loops every 10 minutes.',
      twist: false,
    },
    {
      ch: 'CH. 05', loc: 'tunnels', title: 'BELOW THE DRAIN', char: 'Drowned Matron',
      main: 'Open 2 Drainage Valves & survive the ambush.',
      side: 'Hide in a locker while the Stalker hunts.',
      clue: 'The ichor didn’t leak in—it was pumped down.',
      twist: false,
    },
    {
      ch: 'CH. 06', loc: 'chamber', title: 'SUBJECT K-26', char: 'UNKNOWN (YOUR VOICE)',
      main: 'Trigger 2 Containment Pylons & extract alive.',
      side: 'Defeat the Sector Zero Warden with its weakness.',
      clue: 'TWIST: The distress voice matches your own recording.',
      twist: true,
    },
  ];

  const AUDIO_TAPES = [
    { id: 'tape_01', reqLore: 0, title: 'TAPE-01 · 114.2 MHz', who: 'Dr. Voss', text: '"If anyone hears this… keep your light steady. It hates the halogen."' },
    { id: 'tape_02', reqLore: 1, title: 'TAPE-02 · CRYO LOG', who: 'Unit-04', text: '"We sealed Sector 09 at 02:14. Not to keep them in. To keep the shift going."' },
    { id: 'tape_03', reqLore: 2, title: 'TAPE-03 · BOILER 4', who: 'Mercer', text: '"My torch ran dry. Don’t trust the bright breaker boxes. Some of them breathe."' },
    { id: 'tape_04', reqLore: 4, title: 'TAPE-04 · RELAY LOOP', who: 'System', text: '"Warning: broadcast origin is local. Sector 09 has been calling itself for 412 days."' },
    { id: 'tape_05', reqLore: 6, title: 'TAPE-05 · CCTV #09', who: 'Dr. Voss', text: '"Look at the badge number on the tape. K-26 isn’t the facility. It’s the volunteer."' },
    { id: 'tape_06', reqLore: 8, title: 'TAPE-06 · FINAL ECHO', who: 'YOU', text: '"If you survive the Chamber, send the signal again. Someone has to keep the lockbox shut."' },
  ];

  function renderStoryAndTapes() {
    const storyList = document.getElementById('storyChaptersList');
    const tapesList = document.getElementById('audioTapesList');
    const loreCount = ((meta.getProfile().lore) || []).length;

    if (storyList) {
      storyList.innerHTML = '';
      STORY_CHAPTERS.forEach((sc) => {
        const card = document.createElement('div');
        card.className = 'story-card' + (sc.twist ? ' twist' : '');
        card.innerHTML = `
          <div class="story-card-body">
            <div class="story-card-title">${sc.ch} · ${sc.title}</div>
            <div class="story-card-meta">LOCATION: ${(LOCATIONS[sc.loc] || LOCATIONS.hospital).short} · CONTACT: ${sc.char}</div>
            <div class="story-card-desc"><strong>Main:</strong> ${sc.main}<br/><strong>Side:</strong> ${sc.side}<br/><em>Clue: ${sc.clue}</em></div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'skin-action-btn buy';
        btn.style.marginTop = '0';
        btn.style.minWidth = '82px';
        btn.textContent = 'PLAY →';
        btn.addEventListener('click', () => {
          currentLocation = sc.loc;
          if (locationRow) {
            locationRow.querySelectorAll('.loc-pill').forEach((b) => b.classList.toggle('active', b.dataset.loc === sc.loc));
          }
          if (locationDesc && LOCATIONS[sc.loc]) locationDesc.textContent = LOCATIONS[sc.loc].desc;
          missionsScreen.classList.add('hidden');
          window.soundEngine.init();
          startGame();
        });
        card.appendChild(btn);
        storyList.appendChild(card);
      });
    }

    if (tapesList) {
      tapesList.innerHTML = '';
      AUDIO_TAPES.forEach((tp) => {
        const unlocked = loreCount >= tp.reqLore;
        const card = document.createElement('div');
        card.className = 'story-card' + (tp.id === 'tape_06' ? ' twist' : '');
        card.innerHTML = `
          <div class="story-card-body">
            <div class="story-card-title">${unlocked ? '📼 ' : '🔒 '}${tp.title}</div>
            <div class="story-card-meta">${unlocked ? `VOICE: ${tp.who}` : `LOCKED · FIND ${tp.reqLore} LORE NOTES`}</div>
            <div class="story-card-desc">${unlocked ? tp.text : 'Signal encrypted. Explore Sector 09 and recover hidden documents.'}</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'skin-action-btn ' + (unlocked ? 'buy' : 'locked');
        btn.style.marginTop = '0';
        btn.style.minWidth = '74px';
        btn.textContent = unlocked ? '▶ PLAY' : 'LOCKED';
        btn.disabled = !unlocked;
        btn.addEventListener('click', () => {
          window.soundEngine.init();
          if (window.soundEngine.playAudioTape) window.soundEngine.playAudioTape();
        });
        card.appendChild(btn);
        tapesList.appendChild(card);
      });
    }
  }

  const tabContractsBtn = document.getElementById('tabContractsBtn');
  const tabStoryBtn = document.getElementById('tabStoryBtn');
  const tabTapesBtn = document.getElementById('tabTapesBtn');
  const contractsSection = document.getElementById('contractsSection');
  const storySection = document.getElementById('storySection');
  const tapesSection = document.getElementById('tapesSection');
  function setMissionTab(tab) {
    if (tabContractsBtn) tabContractsBtn.classList.toggle('active', tab === 'contracts');
    if (tabStoryBtn) tabStoryBtn.classList.toggle('active', tab === 'story');
    if (tabTapesBtn) tabTapesBtn.classList.toggle('active', tab === 'tapes');
    if (contractsSection) contractsSection.classList.toggle('hidden', tab !== 'contracts');
    if (storySection) storySection.classList.toggle('hidden', tab !== 'story');
    if (tapesSection) tapesSection.classList.toggle('hidden', tab !== 'tapes');
    if (tab !== 'contracts') renderStoryAndTapes();
  }
  if (tabContractsBtn) tabContractsBtn.addEventListener('click', () => setMissionTab('contracts'));
  if (tabStoryBtn) tabStoryBtn.addEventListener('click', () => setMissionTab('story'));
  if (tabTapesBtn) tabTapesBtn.addEventListener('click', () => setMissionTab('tapes'));

  function renderLab() {
    const p = meta.getProfile();
    labCreditsText.textContent = p.credits;
    labGrid.innerHTML = '';
    meta.LAB_PERKS.forEach((perk) => {
      const lv = p.lab[perk.id] || 0;
      const maxed = lv >= perk.max;
      const cost = meta.getLabCost(perk);
      const card = document.createElement('div');
      card.className = 'lab-card';
      card.innerHTML = `
        <div class="lab-top"><span>${perk.icon} ${perk.name}</span><span style="color:#f7c86a;">LV ${lv}/${perk.max}</span></div>
        <div class="lab-desc">${perk.desc}</div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-action-btn ' + (maxed ? 'equipped' : 'buy');
      btn.textContent = maxed ? 'MAXED' : `UPGRADE · ${cost} CR`;
      btn.disabled = maxed;
      btn.addEventListener('click', () => {
        const res = meta.buyLabPerk(perk.id);
        labToast.textContent = res.ok ? `Upgraded ${res.perk.name} to LV ${res.level}!` : res.msg;
        if (res.ok) window.soundEngine.playPickup(true);
        syncProfileUI();
        renderLab();
      });
      card.appendChild(btn);
      labGrid.appendChild(card);
    });
  }

  let activeBoardCat = 'time';
  let boardPage = 1;
  let cachedBoardRows = [];
  const BOARD_PAGE_SIZE = 10;
  const boardCatTabs = document.getElementById('boardCatTabs');
  const boardMyRank = document.getElementById('boardMyRank');
  const boardPrevBtn = document.getElementById('boardPrevBtn');
  const boardNextBtn = document.getElementById('boardNextBtn');
  const boardPageText = document.getElementById('boardPageText');

  if (boardCatTabs) {
    boardCatTabs.querySelectorAll('[data-bcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBoardCat = btn.dataset.bcat || 'time';
        boardPage = 1;
        boardCatTabs.querySelectorAll('[data-bcat]').forEach((b) => b.classList.toggle('active', b === btn));
        renderLeaderboard();
      });
    });
  }
  if (boardPrevBtn) boardPrevBtn.addEventListener('click', () => { if (boardPage > 1) { boardPage--; drawBoardPage(); } });
  if (boardNextBtn) boardNextBtn.addEventListener('click', () => {
    const totalPages = Math.max(1, Math.ceil(cachedBoardRows.length / BOARD_PAGE_SIZE));
    if (boardPage < totalPages) { boardPage++; drawBoardPage(); }
  });

  function drawBoardPage() {
    boardBody.innerHTML = '';
    const totalPages = Math.max(1, Math.ceil(cachedBoardRows.length / BOARD_PAGE_SIZE));
    if (boardPage > totalPages) boardPage = totalPages;
    if (boardPageText) boardPageText.textContent = `PAGE ${boardPage} / ${totalPages}`;
    if (boardPrevBtn) boardPrevBtn.disabled = boardPage <= 1;
    if (boardNextBtn) boardNextBtn.disabled = boardPage >= totalPages;

    const myIdx = cachedBoardRows.findIndex((r) => r.isMe);
    if (boardMyRank) {
      boardMyRank.textContent = myIdx >= 0
        ? `YOUR RANK (${activeBoardCat.toUpperCase()}): #${myIdx + 1} OF ${cachedBoardRows.length}`
        : `YOUR RANK (${activeBoardCat.toUpperCase()}): UNRANKED`;
    }

    if (!cachedBoardRows.length) {
      boardBody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#7c918e;padding:18px;">No records in this category yet. Finish a shift to rank!</td></tr>';
      return;
    }

    const start = (boardPage - 1) * BOARD_PAGE_SIZE;
    cachedBoardRows.slice(start, start + BOARD_PAGE_SIZE).forEach((r, i) => {
      const rank = start + i + 1;
      const tr = document.createElement('tr');
      if (r.isMe) tr.className = 'me-row';
      const cells = [
        `#${rank}`,
        String(r.name || 'UNKNOWN'),
        String(r.skin || 'Night Guard'),
        String(r.mode || 'STANDARD'),
        activeBoardCat === 'level' ? `LV ${r.level || 1}` : activeBoardCat === 'bosses' ? `${r.bosses || 0} BOSS` : formatClock(Number(r.time) || 0),
        String(Math.max(0, Math.floor(Number(r.kills) || 0))),
      ];
      cells.forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      boardBody.appendChild(tr);
    });
  }

  async function renderLeaderboard() {
    boardBody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#7df5d2;padding:18px;">Loading live global rankings...</td></tr>';
    if (activeBoardCat === 'bosses' || activeBoardCat === 'level') {
      const p = meta.getProfile();
      cachedBoardRows = [{
        name: p.name,
        skin: meta.getSkin().name,
        mode: activeBoardCat === 'bosses' ? 'BOSSES' : `ACCT XP`,
        time: p.stats.bestTime || 0,
        kills: p.stats.totalKills || 0,
        bosses: p.stats.bossesKilled || 0,
        level: p.level || 1,
        isMe: true,
      }];
      drawBoardPage();
      return;
    }
    const globalRows = await meta.fetchGlobalLeaderboard(activeBoardCat);
    cachedBoardRows = globalRows !== null ? globalRows : meta.getLeaderboard();
    drawBoardPage();
  }

  openMissionsBtn.addEventListener('click', () => {
    window.soundEngine.init();
    renderMissions();
    missionsScreen.classList.remove('hidden');
  });
  closeMissionsBtn.addEventListener('click', () => missionsScreen.classList.add('hidden'));

  openLabBtn.addEventListener('click', () => {
    window.soundEngine.init();
    labToast.textContent = '';
    renderLab();
    labScreen.classList.remove('hidden');
  });
  closeLabBtn.addEventListener('click', () => labScreen.classList.add('hidden'));

  function renderLore() {
    const p = meta.getProfile();
    recTabLore.textContent = `LORE (${(p.lore || []).length}/10)`;
    loreWrap.innerHTML = '';
    meta.LORE_NOTES.forEach((n) => {
      const unlocked = (p.lore || []).includes(n.id);
      const div = document.createElement('div');
      div.style.cssText = 'border:1px solid rgba(125,245,210,0.2);padding:9px 11px;margin-bottom:7px;background:rgba(10,16,22,0.88);' + (unlocked ? '' : 'opacity:0.5;');
      div.innerHTML = `<div style="font-size:11px;font-weight:800;color:${unlocked ? '#f7c86a' : '#7c918e'};">${unlocked ? '📄 ' + n.title : '🔒 LOCKED SECTOR LOG'}</div><div style="font-size:11px;color:#cfe0de;margin-top:3px;">${unlocked ? n.text : 'Find glowing amber reports inside Sector 09.'}</div>`;
      loreWrap.appendChild(div);
    });
  }

  recTabHistory.addEventListener('click', () => {
    recTabHistory.classList.add('active');
    recTabBoard.classList.remove('active');
    recTabLore.classList.remove('active');
    historyWrap.classList.remove('hidden');
    boardWrap.classList.add('hidden');
    loreWrap.classList.add('hidden');
  });
  recTabBoard.addEventListener('click', () => {
    recTabBoard.classList.add('active');
    recTabHistory.classList.remove('active');
    recTabLore.classList.remove('active');
    boardWrap.classList.remove('hidden');
    historyWrap.classList.add('hidden');
    loreWrap.classList.add('hidden');
    renderLeaderboard();
  });
  recTabLore.addEventListener('click', () => {
    recTabLore.classList.add('active');
    recTabHistory.classList.remove('active');
    recTabBoard.classList.remove('active');
    loreWrap.classList.remove('hidden');
    historyWrap.classList.add('hidden');
    boardWrap.classList.add('hidden');
    renderLore();
  });

  if (openCapsuleBtn) {
    const syncCapsuleBtn = () => {
      spinCapsuleBtn.textContent = meta.hasFreeCapsule() ? 'OPEN FREE DAILY DROP' : 'OPEN DROP (50 CR)';
    };
    openCapsuleBtn.addEventListener('click', () => {
      window.soundEngine.init();
      capsuleResultText.textContent = '';
      syncCapsuleBtn();
      capsuleScreen.classList.remove('hidden');
    });
    closeCapsuleBtn.addEventListener('click', () => capsuleScreen.classList.add('hidden'));
    spinCapsuleBtn.addEventListener('click', () => {
      const res = meta.openSupplyCapsule();
      capsuleResultText.textContent = res.ok ? res.label : res.msg;
      if (res.ok) {
        window.soundEngine.playLevelUp();
        syncProfileUI();
      }
      syncCapsuleBtn();
    });
  }

  callsignInput.addEventListener('input', () => {
    const clean = meta.setName(callsignInput.value);
    hudCallsign.textContent = clean;
    recCallsign.textContent = clean;
  });

  function renderStore() {
    const p = meta.getProfile();
    storeCreditsText.textContent = p.credits;
    storeGrid.innerHTML = '';
    meta.BOOSTS.forEach((b) => {
      const qty = (p.boosts && p.boosts[b.id]) || 0;
      const card = document.createElement('div');
      card.className = 'skin-card' + (qty > 0 ? ' equipped' : '');
      card.style.setProperty('--rarity-color', qty > 0 ? '#7df5d2' : '#f7c86a');
      card.innerHTML = `
        <div style="font-size:34px;text-align:center;padding:8px 0;">${b.icon}</div>
        <div class="skin-rarity">1-SHIFT BOOST · OWNED: ${qty}</div>
        <div class="skin-name">${b.name}</div>
        <div style="font-size:11px;color:#a9bdb9;line-height:1.35;flex:1;">${b.desc}</div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-action-btn buy';
      btn.textContent = `BUY · ${b.price} CR`;
      btn.addEventListener('click', () => {
        const res = meta.buyBoost(b.id);
        storeToast.textContent = res.ok ? `Bought ${res.boost.name} (x${res.count} ready for next shift)!` : res.msg;
        if (res.ok) window.soundEngine.playPickup(true);
        syncProfileUI();
        renderStore();
      });
      card.appendChild(btn);
      storeGrid.appendChild(card);
    });
  }

  if (openStoreBtn) {
    openStoreBtn.addEventListener('click', () => {
      window.soundEngine.init();
      storeToast.textContent = '';
      renderStore();
      storeScreen.classList.remove('hidden');
    });
    closeStoreBtn.addEventListener('click', () => storeScreen.classList.add('hidden'));
  }

  function renderLocker() {
    const p = meta.getProfile();
    const ownedAvs = Array.isArray(p.ownedAvatars) ? p.ownedAvatars : ['night_guard'];
    lockerLevelText.textContent = p.level;
    lockerCreditsText.textContent = p.credits;

    if (lockTabSkins) {
      lockTabSkins.textContent = `SKINS (${p.ownedSkins.length}/${meta.SKINS.length})`;
      lockTabBadges.textContent = `BADGES (${ownedAvs.length}/${meta.SKINS.length})`;
      lockTabSkins.classList.toggle('active', lockerSection === 'skins');
      lockTabBadges.classList.toggle('active', lockerSection === 'badges');
    }

    const isBadges = lockerSection === 'badges';
    lockerHeading.textContent = isBadges
      ? `BADGES · ${ownedAvs.length} / ${meta.SKINS.length}`
      : `SKINS · ${p.ownedSkins.length} / ${meta.SKINS.length}`;

    rarityTabs.innerHTML = '';
    const tabs = [
      { id: 'all', label: 'ALL (30)', color: '#7df5d2' },
      ...Object.entries(meta.RARITIES).map(([id, r]) => ({
        id,
        label: `${r.label} · LV ${r.unlockLv}`,
        color: r.color,
      })),
    ];
    tabs.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rarity-tab' + (activeRarityFilter === t.id ? ' active' : '');
      btn.style.setProperty('--tab-color', t.color);
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        activeRarityFilter = t.id;
        renderLocker();
      });
      rarityTabs.appendChild(btn);
    });

    skinsGrid.innerHTML = '';
    const list = activeRarityFilter === 'all'
      ? meta.SKINS
      : meta.SKINS.filter((s) => s.rarity === activeRarityFilter);

    list.forEach((skin) => {
      const rInfo = meta.RARITIES[skin.rarity];
      const owned = isBadges ? ownedAvs.includes(skin.id) : p.ownedSkins.includes(skin.id);
      const equipped = isBadges ? meta.getAvatarSkin().id === skin.id : p.equippedSkin === skin.id;
      const unlocked = p.level >= rInfo.unlockLv || owned;
      const price = isBadges ? meta.getAvatarPrice(skin) : skin.price;

      const card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' equipped' : '') + (!unlocked ? ' locked' : '');
      card.style.setProperty('--rarity-color', rInfo.color);

      const preview = document.createElement('canvas');
      preview.className = 'skin-preview';
      preview.width = 180;
      preview.height = 84;
      meta.drawSkinPreview(preview, skin);

      const rar = document.createElement('div');
      rar.className = 'skin-rarity';
      rar.textContent = `${rInfo.label} · LV ${rInfo.unlockLv}`;

      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) {
        btn.className = 'skin-action-btn equipped';
        btn.textContent = 'EQUIPPED';
      } else if (owned) {
        btn.className = 'skin-action-btn equip';
        btn.textContent = 'EQUIP';
      } else if (!unlocked) {
        btn.className = 'skin-action-btn locked';
        btn.textContent = `LOCKED (LV ${rInfo.unlockLv})`;
      } else {
        btn.className = 'skin-action-btn buy';
        btn.textContent = `BUY · ${price} CR`;
      }

      btn.addEventListener('click', () => {
        if (equipped) return;
        const res = isBadges ? meta.buyOrEquipAvatar(skin.id) : meta.buyOrEquipSkin(skin.id);
        lockerToast.textContent = res.ok
          ? (res.action === 'bought' ? `Unlocked & equipped ${res.skin.name}!` : `Equipped ${res.skin.name}`)
          : res.msg;
        if (res.ok) window.soundEngine.playPickup(res.action === 'bought');
        syncProfileUI();
        renderLocker();
      });

      card.appendChild(preview);
      card.appendChild(rar);
      card.appendChild(name);
      card.appendChild(btn);
      skinsGrid.appendChild(card);
    });
  }

  if (lockTabSkins) {
    lockTabSkins.addEventListener('click', () => { lockerSection = 'skins'; renderLocker(); });
    lockTabBadges.addEventListener('click', () => { lockerSection = 'badges'; renderLocker(); });
  }

  function renderDaily() {
    const canClaim = meta.canClaimDaily();
    const activeIdx = meta.getNextDailyIndex();
    const p = meta.getProfile();
    dailyGrid.innerHTML = '';

    meta.DAILY_REWARDS.forEach((d, idx) => {
      const card = document.createElement('div');
      const isClaimed = idx < activeIdx || (!canClaim && idx === activeIdx && p.dailyStreak > 0);
      const isToday = canClaim && idx === activeIdx;
      card.className = 'daily-card' + (isClaimed ? ' claimed' : '') + (isToday ? ' today' : '');
      card.innerHTML = `
        <div class="daily-day">DAY ${d.day}</div>
        <div class="daily-cr">+${d.credits} CR</div>
        <div class="daily-xp">+${d.xp} XP</div>
      `;
      dailyGrid.appendChild(card);
    });

    claimDailyBtn.disabled = !canClaim;
    claimDailyBtn.textContent = canClaim ? "CLAIM TODAY'S REWARD" : 'CLAIMED FOR TODAY';
    claimDailyBtn.style.opacity = canClaim ? '1' : '0.55';
  }

  function renderRecords() {
    const p = meta.getProfile();
    recCallsign.textContent = p.name;
    recordBests.innerHTML = `
      <div><span>BEST TIME</span><strong>${formatClock(p.stats.bestTime)}</strong></div>
      <div><span>MOST KILLS</span><strong>${p.stats.bestKills}</strong></div>
      <div><span>TOTAL RUNS</span><strong>${p.stats.runs}</strong></div>
      <div><span>VICTORIES</span><strong>${p.stats.victories}</strong></div>
    `;
    historyBody.innerHTML = '';
    if (!p.history.length) {
      historyBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#7c918e;padding:18px;">No shifts logged yet. Clock in to start your record book!</td></tr>';
      return;
    }
    p.history.forEach((h) => {
      const tr = document.createElement('tr');
      const rColor = (meta.RARITIES[h.rarity] || { color: '#ccc' }).color;
      const tdDate = document.createElement('td'); tdDate.textContent = String(h.date || '');
      const tdName = document.createElement('td'); tdName.textContent = String(h.name || '');
      const tdSkin = document.createElement('td'); tdSkin.textContent = String(h.skin || ''); tdSkin.style.color = rColor; tdSkin.style.fontWeight = '700';
      const tdMode = document.createElement('td'); tdMode.textContent = String(h.mode || 'STANDARD');
      const tdTime = document.createElement('td'); tdTime.textContent = formatClock(Number(h.time) || 0);
      const tdKills = document.createElement('td'); tdKills.textContent = String(Math.max(0, Math.floor(Number(h.kills) || 0)));
      const tdRes = document.createElement('td'); tdRes.className = h.victory ? 'win-tag' : 'loss-tag'; tdRes.textContent = h.victory ? 'DAWN' : 'LOST';
      tr.append(tdDate, tdName, tdSkin, tdMode, tdTime, tdKills, tdRes);
      historyBody.appendChild(tr);
    });
  }

  openLockerBtn.addEventListener('click', () => {
    window.soundEngine.init();
    lockerToast.textContent = '';
    renderLocker();
    lockerScreen.classList.remove('hidden');
  });
  closeLockerBtn.addEventListener('click', () => lockerScreen.classList.add('hidden'));

  openDailyBtn.addEventListener('click', () => {
    window.soundEngine.init();
    renderDaily();
    dailyScreen.classList.remove('hidden');
  });
  closeDailyBtn.addEventListener('click', () => dailyScreen.classList.add('hidden'));

  claimDailyBtn.addEventListener('click', () => {
    const res = meta.claimDaily();
    if (!res) return;
    window.soundEngine.playLevelUp();
    syncProfileUI();
    renderDaily();
    claimDailyBtn.textContent = `CLAIMED +${res.reward.credits} CR · +${res.reward.xp} XP`;
  });

  openRecordsBtn.addEventListener('click', () => {
    window.soundEngine.init();
    renderRecords();
    recordsScreen.classList.remove('hidden');
  });
  closeRecordsBtn.addEventListener('click', () => recordsScreen.classList.add('hidden'));

  endToMenuBtn.addEventListener('click', () => {
    endScreen.classList.add('hidden');
    syncProfileUI();
    titleScreen.classList.remove('hidden');
    gameState = 'title';
  });
  endOpenLockerBtn.addEventListener('click', () => {
    lockerToast.textContent = '';
    renderLocker();
    lockerScreen.classList.remove('hidden');
  });
  function syncMuteUI() {
    const m = window.soundEngine.muted;
    muteBtn.textContent = m ? '🔇' : '🔊';
    pauseMuteBtn.textContent = m ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      resetSticks();
      touchControls.classList.add('hidden');
      pauseScreen.classList.remove('hidden');
    } else if (gameState === 'paused') {
      gameState = 'playing';
      pauseScreen.classList.add('hidden');
      if (touchActive) touchControls.classList.remove('hidden');
    }
  }

  muteBtn.addEventListener('click', () => {
    window.soundEngine.init();
    window.soundEngine.toggleMute();
    syncMuteUI();
  });
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  pauseMuteBtn.addEventListener('click', () => {
    window.soundEngine.init();
    window.soundEngine.toggleMute();
    syncMuteUI();
  });
  pauseRestartBtn.addEventListener('click', () => {
    pauseScreen.classList.add('hidden');
    launchShift();
  });
  pauseMenuBtn.addEventListener('click', () => {
    pauseScreen.classList.add('hidden');
    hud.classList.add('hidden');
    touchControls.classList.add('hidden');
    syncProfileUI();
    titleScreen.classList.remove('hidden');
    gameState = 'title';
  });

  shareResultBtn.addEventListener('click', () => {
    if (!lastShareText) return;
    if (navigator.share) {
      navigator.share({ title: 'K-26 Shift Report', text: lastShareText }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastShareText).then(() => {
        shareResultBtn.textContent = '✓ COPIED!';
        setTimeout(() => { shareResultBtn.textContent = '📤 SHARE'; }, 1600);
      }).catch(() => {});
    }
  });

  endOpenRecordsBtn.addEventListener('click', () => {
    renderRecords();
    recordsScreen.classList.remove('hidden');
  });

  syncProfileUI();

  // Mechanics
  function getSonarCooldown() {
    const lv = player.gear.sonar || 0;
    const labSonar = (meta.getProfile().lab || {}).sonar || 0;
    const base = Math.max(1.2, 4.2 - lv * 0.5 - labSonar * 0.25);
    return activeBoosts.sonar35 ? base * 0.65 : base;
  }

  function getDamageMult() {
    const br = player.gear.bloodrush || 0;
    const labBeam = (meta.getProfile().lab || {}).beam || 0;
    return (1 + br * 0.25 + labBeam * 0.08) * (activeBoosts.beam30 ? 1.3 : 1);
  }

  function spawnBoss() {
    const bosses = [
      {
        name: 'THE WELDER',
        subtitle: 'FURNACE EXECUTIONER',
        color: '#ff8a3d',
        hp: 620,
        speed: 68,
        dmg: 22,
        r: 25,
        kind: 'welder',
        weakTags: ['spot', 'strobe', 'trap'],
        weakLabel: 'SPOT BEAM · STROBE · SHOCK TRAP',
      },
      {
        name: 'DROWNED MATRON',
        subtitle: 'FLOODED WARD MATRIARCH',
        color: '#38bdf8',
        hp: 880,
        speed: 60,
        dmg: 24,
        r: 27,
        kind: 'matron',
        weakTags: ['taser', 'sonar'],
        weakLabel: 'ARC TASER · SONAR PING',
      },
      {
        name: 'SECTOR ZERO WARDEN',
        subtitle: 'CONTAINMENT OVERSEER',
        color: '#ff2e63',
        hp: 1240,
        speed: 80,
        dmg: 28,
        r: 29,
        kind: 'warden',
        weakTags: ['breaker', 'trap', 'solar'],
        weakLabel: 'BREAKER SURGE · TRAP · SOLAR ARRAY',
      },
    ];
    const idx = runBosses % bosses.length;
    const base = bosses[idx];
    const scale = (currentMode === 'HARDCORE' ? 1.35 : 1) * (1 + Math.floor(runBosses / 3) * 0.45);
    const pos = findOpenSpawnNear(player.x, player.y, 340, 520);
    boss = {
      ...base,
      x: pos.x,
      y: pos.y,
      hp: Math.round(base.hp * scale),
      maxHp: Math.round(base.hp * scale),
      phase: 1,
      attackCd: 2.0,
      hazardCd: 3.4,
      chargeTimer: 0,
      chargeVx: 0,
      chargeVy: 0,
      chargeWindup: 0,
      hitFlash: 0,
      weakFlash: 0,
      weaknessFound: false,
      vulnerableTimer: 0,
      sonarTimer: 3.5,
      burnTimer: 0,
      stun: 0,
    };
    bossHazards = [];
    bossIntroTimer = 2.6;
    if (bossIntroBanner && bossIntroName && bossIntroSub) {
      bossIntroName.textContent = boss.name;
      bossIntroSub.textContent = boss.subtitle;
      bossIntroBanner.classList.remove('hidden');
      // Restart animation cleanly
      bossIntroBanner.style.animation = 'none';
      void bossIntroBanner.offsetWidth;
      bossIntroBanner.style.animation = '';
    }
    if (window.soundEngine.playBossIntro) window.soundEngine.playBossIntro();
    else window.soundEngine.playBreakerTrip();
    hitstopTimer = 0.14;
    haptic([80, 40, 110]);
    cam.shake = 16;
    addFloatingText(player.x, player.y - 46, `⚠ ${boss.name} APPROACHES`, boss.color);
  }

  function damageBoss(amount, sourceTag = 'beam', color = '#ffffff') {
    if (!boss || boss.hp <= 0) return;
    const isWeak = boss.weakTags.includes(sourceTag) || boss.vulnerableTimer > 0;
    let finalDmg = amount;
    if (isWeak) {
      finalDmg = amount * 2.2;
      boss.weakFlash = 0.18;
      if (!boss.weaknessFound) {
        boss.weaknessFound = true;
        addFloatingText(boss.x, boss.y - 44, `WEAKNESS DISCOVERED!`, '#7df5d2');
        haptic([40, 25, 40]);
      }
      if (Math.random() < 0.25 && window.soundEngine.playBossWeakHit) {
        window.soundEngine.playBossWeakHit();
      }
      if (sourceTag === 'breaker' || sourceTag === 'trap') {
        boss.vulnerableTimer = Math.max(boss.vulnerableTimer, 4.0);
        boss.stun = Math.max(boss.stun, 1.35);
      }
    } else {
      // Raw un-countered DPS is slightly mitigated to reward strategy
      finalDmg = amount * 0.78;
    }
    boss.hp -= finalDmg;
    boss.hitFlash = 0.08;
    if (Math.random() < 0.35) {
      spawnParticle(boss.x, boss.y, isWeak ? '#7df5d2' : color, 2.5, 90, 0.26);
    }
  }

  function castLightPolygon(ox, oy, angle, halfAng, range, rays = 36) {
    const pts = [];
    for (let i = 0; i <= rays; i++) {
      const a = angle - halfAng + (i / rays) * (halfAng * 2);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      let hitD = range;
      for (let d = 12; d <= range; d += 12) {
        const tx = Math.floor((ox + ca * d) / TILE);
        const ty = Math.floor((oy + sa * d) / TILE);
        if (isSolidTile(tx, ty, false)) {
          hitD = d;
          break;
        }
      }
      pts.push({ x: ox + ca * hitD, y: oy + sa * hitD });
    }
    return pts;
  }

  function triggerSonar(free = false) {
    if (!free && player.sonarCd > 0) return;
    const lv = player.gear.sonar || 0;
    const lungLv = player.gear.lungs || 0;
    const maxR = 460 + lv * 85 + lungLv * 65;
    sonarWaves.push({
      x: player.x,
      y: player.y,
      r: 12,
      maxR,
      speed: 520 + lv * 60,
      isMutation: lungLv > 0,
      hitIds: new Set(),
      damage: lungLv > 0 ? (18 + lungLv * 14) * getDamageMult() : 0,
      slowTime: lv > 0 ? 0.9 + lv * 0.25 : 0,
    });
    if (!free) player.sonarCd = getSonarCooldown();
    window.soundEngine.playSonar(lungLv > 0);
    haptic(20);
    cam.shake = Math.max(cam.shake, lungLv > 0 ? 7 : 2.5);
    if (liveTutorial && liveTutStage === 2) {
      liveTutSonarUsed = true;
      advanceLiveTut(3);
    }
  }

  function tempLockNearestDoor() {
    let bestDoor = null;
    let bestDist = 82;
    for (const d of doors) {
      const dist = Math.hypot(player.x - (d.wx + TILE / 2), player.y - (d.wy + TILE / 2));
      if (dist < bestDist) {
        bestDist = dist;
        bestDoor = d;
      }
    }
    if (!bestDoor || bestDoor.locked) return;
    bestDoor.closed = true;
    bestDoor.tempLockTimer = 10;
    window.soundEngine.playDoor();
    haptic(25);
    addFloatingText(bestDoor.wx + TILE / 2, bestDoor.wy + 10, 'DOOR BARRICADED (10s)', '#f7c86a');
  }

  function smashBreakable(br) {
    if (!br || br.broken) return;
    br.broken = true;
    window.soundEngine.playDoor();
    cam.shake = Math.max(cam.shake, 5);
    haptic(30);
    for (let k = 0; k < 8; k++) spawnParticle(br.x, br.y, '#d4a373', 3, 130, 0.35);
    noiseRings.push({ x: br.x, y: br.y, r: 10, maxR: 220, life: 0.8 });
    for (const e of enemies) {
      if (Math.hypot(e.x - br.x, e.y - br.y) < 280) e.sonarTimer = Math.max(e.sonarTimer, 1.5);
    }
    const roll = Math.random();
    if (roll < 0.35) {
      meta.addInventoryItem('scrap', 1);
      addFloatingText(br.x, br.y - 16, '+1 SCRAP', '#7df5d2');
    } else if (roll < 0.62) {
      batteries.push({ x: br.x, y: br.y, r: 9, phase: 0 });
      addFloatingText(br.x, br.y - 16, 'BATTERY FOUND!', '#38bdf8');
    } else if (roll < 0.82) {
      runCredits += 6;
      addFloatingText(br.x, br.y - 16, '+6 CR', '#f7c86a');
    } else {
      medkits.push({ x: br.x, y: br.y, r: 10, phase: 0 });
      addFloatingText(br.x, br.y - 16, 'MEDKIT FOUND!', '#4ade80');
    }
  }

  function interact() {
    // Exit locker if currently hiding
    if (player && player.hiding) {
      player.hiding = false;
      window.soundEngine.playDoor();
      addFloatingText(player.x, player.y - 24, 'EXITED LOCKER', '#7df5d2');
      return;
    }
    // Check active breaker first during blackout (skip permanent BLACKOUT mode)
    if (currentMode !== 'BLACKOUT' && isBlackout && activeBreakerIdx >= 0) {
      const b = breakers[activeBreakerIdx];
      if (Math.hypot(player.x - b.wx, player.y - b.wy) < 88) {
        restorePower(true);
        return;
      }
    }
    // Check Hiding Lockers & Cupboards
    for (const lk of hideLockers) {
      if (Math.hypot(player.x - lk.x, player.y - lk.y) < 68) {
        player.hiding = true;
        player.x = lk.x;
        player.y = lk.y;
        player.lightOn = false;
        window.soundEngine.playDoor();
        haptic(20);
        addFloatingText(lk.x, lk.y - 26, 'HIDDEN · PRESS [E] TO EXIT', '#7df5d2');
        return;
      }
    }
    // Check Backup Generator
    for (const gen of generators) {
      if (Math.hypot(player.x - gen.x, player.y - gen.y) < 82) {
        if (gen.cooldown > 0) {
          addFloatingText(gen.x, gen.y - 24, `GENERATOR COOLING (${Math.ceil(gen.cooldown)}s)`, '#f7c86a');
          return;
        }
        gen.cooldown = 28;
        gen.runningTimer = 4.0;
        player.battery = Math.min(100, player.battery + 45);
        player.corruption = Math.max(0, player.corruption - 15);
        globalStrobe = 0.7;
        cam.shake = Math.max(cam.shake, 8);
        window.soundEngine.playBreakerRestore();
        haptic([35, 25, 35]);
        noiseRings.push({ x: gen.x, y: gen.y, r: 14, maxR: 340, life: 1.0 });
        for (const e of enemies) {
          if (Math.hypot(e.x - gen.x, e.y - gen.y) < 420) e.sonarTimer = Math.max(e.sonarTimer, 2.5);
        }
        addFloatingText(gen.x, gen.y - 26, 'GENERATOR ONLINE · +45% BAT · -15% CORR', '#f7c86a');
        return;
      }
    }
    // Check CCTV / Security Computers
    for (const cc of cctvConsoles) {
      if (Math.hypot(player.x - cc.x, player.y - cc.y) < 78) {
        if (cc.cooldown > 0) {
          addFloatingText(cc.x, cc.y - 24, `CCTV REBOOTING (${Math.ceil(cc.cooldown)}s)`, '#38bdf8');
          return;
        }
        cc.cooldown = 22;
        cctvTimer = 8.0;
        window.soundEngine.playSonar(false);
        haptic(25);
        for (const e of enemies) e.sonarTimer = Math.max(e.sonarTimer, 8.0);
        if (stalker) stalker.sonarTimer = Math.max(stalker.sonarTimer, 8.0);
        if (boss) boss.sonarTimer = Math.max(boss.sonarTimer, 8.0);
        addFloatingText(cc.x, cc.y - 26, 'CCTV ONLINE · ALL HOSTILES TRACKED (8s)', '#38bdf8');
        return;
      }
    }
    // Check Breakable Crates
    for (const br of breakables) {
      if (!br.broken && Math.hypot(player.x - br.x, player.y - br.y) < 72) {
        smashBreakable(br);
        return;
      }
    }
    // Check Secret Passage Breach
    for (const sw of secretWalls) {
      if (!sw.breached && Math.hypot(player.x - sw.wx, player.y - sw.wy) < 82) {
        sw.breached = true;
        currentMap[sw.y][sw.x] = '.';
        window.soundEngine.playDoor();
        cam.shake = Math.max(cam.shake, 9);
        runCredits += 8;
        runXp += 20;
        for (let k = 0; k < 10; k++) spawnParticle(sw.wx, sw.wy, LOCATIONS[currentLocation].accent, 3, 140, 0.45);
        addFloatingText(sw.wx, sw.wy - 22, 'SECRET PASSAGE BREACHED! +8 CR', LOCATIONS[currentLocation].accent);
        return;
      }
    }
    // Check Environmental Puzzle Terminals
    const loc = LOCATIONS[currentLocation] || LOCATIONS.hospital;
    for (const tm of envTerminals) {
      if (!tm.active && Math.hypot(player.x - tm.x, player.y - tm.y) < 82) {
        tm.active = true;
        window.soundEngine.playPickup(true);
        cam.shake = Math.max(cam.shake, 5);
        const done = envTerminals.filter((t) => t.active).length;
        addFloatingText(tm.x, tm.y - 24, `${loc.termLabel} (${done}/${envTerminals.length})`, loc.accent);
        if (done === envTerminals.length && !puzzleSolved) {
          puzzleSolved = true;
          hiddenLoot.forEach((hl) => { if (hl.isVault) hl.locked = false; });
          if (escapeExit) escapeExit.unlocked = true;
          window.soundEngine.playLevelUp();
          globalStrobe = 0.55;
          addFloatingText(player.x, player.y - 42, 'VAULT & ESCAPE ROUTE UNLOCKED!', '#f7c86a');
        }
        return;
      }
    }
    // Check Escape Route Exit (victory extraction once unlocked!)
    if (escapeExit && Math.hypot(player.x - escapeExit.x, player.y - escapeExit.y) < 82) {
      if (!escapeExit.unlocked) {
        addFloatingText(escapeExit.x, escapeExit.y - 24, `ESCAPE LOCKED · ACTIVATE ${loc.termLabel}S`, '#ff9f43');
        if (window.soundEngine.playHover) window.soundEngine.playHover();
        return;
      }
      runCredits += 40;
      runXp += 100;
      window.soundEngine.playLevelUp();
      addFloatingText(escapeExit.x, escapeExit.y - 24, 'EXTRACTED! +40 CR', '#7df5d2');
      endGame(true);
      return;
    }
    // Check Hidden Loot Caches
    for (const hl of hiddenLoot) {
      if (!hl.opened && Math.hypot(player.x - hl.x, player.y - hl.y) < 78) {
        if (hl.locked) {
          addFloatingText(hl.x, hl.y - 22, `LOCKED · ACTIVATE ${loc.termLabel}S`, '#ff9f43');
          if (window.soundEngine.playHover) window.soundEngine.playHover();
          return;
        }
        hl.opened = true;
        const cr = hl.isVault ? (currentLocation === 'chamber' ? 35 : 25) : 12;
        runCredits += cr;
        runXp += hl.isVault ? 60 : 30;
        window.soundEngine.playLevelUp();
        cam.shake = Math.max(cam.shake, 7);
        medkits.push({ x: hl.x + 14, y: hl.y, r: 10, phase: 0 });
        batteries.push({ x: hl.x - 14, y: hl.y + 8, r: 9, phase: 1 });
        if (hl.isVault && currentLocation === 'chamber') meta.addInventoryItem('keycard', 1);
        meta.addInventoryItem('scrap', hl.isVault ? 2 : 1);
        addFloatingText(hl.x, hl.y - 24, `${hl.isVault ? 'VAULT OPENED' : 'HIDDEN CACHE'} · +${cr} CR`, '#7df5d2');
        return;
      }
    }
    // Check secret Supply Crate
    if (supplyCrate && !supplyCrate.opened && Math.hypot(player.x - supplyCrate.x, player.y - supplyCrate.y) < 76) {
      supplyCrate.opened = true;
      runCredits += 15;
      runXp += 45;
      window.soundEngine.playLevelUp();
      cam.shake = 7;
      medkits.push({ x: supplyCrate.x + 18, y: supplyCrate.y, r: 10, phase: 0 });
      for (let i = 0; i < 4; i++) {
        ichorDrops.push({ x: supplyCrate.x + (Math.random() - 0.5) * 44, y: supplyCrate.y + (Math.random() - 0.5) * 44, val: 12, r: 7, phase: i });
      }
      // Use Sector Keycard automatically if carried for a silent unlock!
      const invArr = meta.getProfile().inventory || [];
      const keyIdx = invArr.findIndex((s) => s && s.id === 'keycard');
      if (keyIdx >= 0) {
        meta.removeInventoryAt(keyIdx, 1);
        addFloatingText(supplyCrate.x, supplyCrate.y - 24, 'KEYCARD USED · SILENT +15 CR!', '#7df5d2');
      } else {
        addFloatingText(supplyCrate.x, supplyCrate.y - 24, 'SUPPLY CRATE · +15 CR & MEDKIT!', '#7df5d2');
        // Mini-ambush ripple attracts nearby horrors
        noiseRings.push({ x: supplyCrate.x, y: supplyCrate.y, r: 12, maxR: 220, life: 0.9 });
        for (const e of enemies) {
          if (Math.hypot(e.x - supplyCrate.x, e.y - supplyCrate.y) < 360) e.sonarTimer = Math.max(e.sonarTimer, 1.8);
        }
      }
      return;
    }
    // Check nearest door
    let bestDoor = null;
    let bestDist = 78;
    for (const d of doors) {
      const cx = d.wx + TILE / 2;
      const cy = d.wy + TILE / 2;
      const dist = Math.hypot(player.x - cx, player.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestDoor = d;
      }
    }
    if (bestDoor) {
      if (bestDoor.locked) {
        const invArr = meta.getProfile().inventory || [];
        const keyIdx = invArr.findIndex((s) => s && s.id === 'keycard');
        if (keyIdx >= 0) {
          meta.removeInventoryAt(keyIdx, 1);
          bestDoor.locked = false;
          bestDoor.closed = false;
          window.soundEngine.playPickup(true);
          addFloatingText(bestDoor.wx + TILE / 2, bestDoor.wy + 12, 'DOOR UNLOCKED WITH KEYCARD', '#7df5d2');
        } else {
          if (window.soundEngine.playHover) window.soundEngine.playHover();
          addFloatingText(bestDoor.wx + TILE / 2, bestDoor.wy + 12, 'LOCKED · FIND KEYCARD', '#ff475e');
        }
        return;
      }
      bestDoor.closed = !bestDoor.closed;
      bestDoor.hp = 100;
      window.soundEngine.playDoor();
      addFloatingText(bestDoor.wx + TILE / 2, bestDoor.wy + 12, bestDoor.closed ? 'DOOR SEALED' : 'DOOR OPEN', '#7df5d2');
      cam.shake = Math.max(cam.shake, 3);
    }
  }

  function tripBlackout() {
    isBlackout = true;
    blackoutCount++;
    blackoutTimer = currentMode === 'HARDCORE' ? 28 : 25;
    // Relocate the active Breaker Box to a fresh random open spot away from the player
    activeBreakerIdx = Math.floor(Math.random() * breakers.length);
    const bpos = findOpenSpawnNear(player.x, player.y, 280, 720);
    breakers.forEach((b, i) => {
      b.active = i === activeBreakerIdx;
      if (b.active) {
        b.x = Math.floor(bpos.x / TILE);
        b.y = Math.floor(bpos.y / TILE);
        b.wx = b.x * TILE + TILE / 2;
        b.wy = b.y * TILE + TILE / 2;
      }
    });
    // 55% chance after the first blackout to spawn a fake Mimic Breaker!
    if (blackoutCount >= 2 && Math.random() < 0.55) {
      const mpos = findOpenSpawnNear(player.x, player.y, 220, 560);
      mimicBreaker = { x: mpos.x, y: mpos.y, pulse: 0 };
    } else {
      mimicBreaker = null;
    }
    window.soundEngine.playBreakerTrip();
    haptic([60, 40, 80]);
    cam.shake = 12;

    // Spawn unkillable Stalker
    const sp = findOpenSpawnNear(player.x, player.y, 380, 560);
    const modeBoost = currentMode === 'HARDCORE' ? 28 : 0;
    stalker = {
      x: sp.x,
      y: sp.y,
      r: 22,
      speed: 148 + modeBoost + Math.min(45, elapsed * 0.08 + player.corruption * 0.35),
      sonarTimer: 2.2,
    };
    addFloatingText(player.x, player.y - 36, 'POWER FAILURE', '#ff475e');
  }

  function restorePower(fromBreaker = false) {
    isBlackout = false;
    mimicBreaker = null;
    breakers.forEach((b) => (b.active = false));
    activeBreakerIdx = -1;
    nextBlackoutAt = elapsed + Math.max(48, 68 - player.corruption * 0.12);
    window.soundEngine.playBreakerRestore();
    globalStrobe = 0.85;
    cam.shake = 14;

    if (fromBreaker) {
      if (liveTutorial && liveTutStage === 3) {
        liveTutBreakerDone = true;
        advanceLiveTut(4);
        return;
      }
      runCredits += 10;
      runXp += 50;
      runBlackouts++;
      const healed = Math.min(15, player.maxHp - player.hp);
      player.hp = Math.min(player.maxHp, player.hp + 15);
      window.soundEngine.playHeal();
      addFloatingText(player.x, player.y - 40, healed > 0 ? `+${Math.ceil(healed)} HP · +10 CR` : 'GRID RESTORED · +10 CR', '#7df5d2');
    } else {
      addFloatingText(player.x, player.y - 40, 'GRID RESTORED', '#f7c86a');
    }

    // Blast all nearby enemies & banish Stalker
    stalker = null;
    for (const e of enemies) {
      const dist = Math.hypot(e.x - player.x, e.y - player.y);
      if (dist < 420) {
        damageEnemy(e, 75 * getDamageMult(), '#f7c86a');
        e.stun = 2.0;
      }
    }
    // Breaker power surge also exposes/stuns any nearby boss (huge for Sector Zero Warden!)
    if (boss && Math.hypot(boss.x - player.x, boss.y - player.y) < 580) {
      damageBoss(165 * getDamageMult(), 'breaker', '#f7c86a');
      addFloatingText(boss.x, boss.y - 36, 'ARMOR SHATTERED!', '#f7c86a');
    }
  }

  let nextEnemyId = 1;
  function spawnEnemy() {
    const pos = findOpenSpawnNear(player.x, player.y, 330, 620);
    const t = elapsed;
    const roll = Math.random();
    let type = 'crawler';
    if (t > 80 && roll > 0.91) type = 'mimic';
    else if (t > 65 && roll > 0.84) type = 'hunter';
    else if (t > 55 && roll > 0.77) type = 'watcher';
    else if (t > 30 && roll > 0.70) type = 'runner';
    else if (t > 60 && roll > 0.63) type = 'dasher';
    else if (t > 45 && roll > 0.56) type = 'spitter';
    else if (t > 35 && roll > 0.49) type = 'leech';
    else if (t > 18 && roll > 0.38) type = 'mannequin';

    const dm = getDiffMultipliers();
    const diffScale = (1 + t / 210 + player.corruption * 0.008) * dm.hp;
    const stats = {
      crawler:   { hp: 36, speed: 92,  r: 12, dmg: 10, xp: 6,  color: '#89a894' },
      mannequin: { hp: 82, speed: 70,  r: 15, dmg: 16, xp: 11, color: '#c8bfb0' },
      leech:     { hp: 48, speed: 126, r: 11, dmg: 13, xp: 9,  color: '#b05dff' },
      spitter:   { hp: 58, speed: 64,  r: 13, dmg: 12, xp: 11, color: '#5eff8a' },
      dasher:    { hp: 62, speed: 118, r: 12, dmg: 15, xp: 12, color: '#38bdf8' },
      runner:    { hp: 26, speed: 168, r: 10, dmg: 9,  xp: 10, color: '#fb7185' },
      watcher:   { hp: 54, speed: 58,  r: 14, dmg: 8,  xp: 13, color: '#facc15' },
      hunter:    { hp: 74, speed: 106, r: 14, dmg: 15, xp: 14, color: '#f97316' },
      mimic:     { hp: 66, speed: 94,  r: 13, dmg: 14, xp: 14, color: '#e879f9' },
    }[type];

    enemies.push({
      id: nextEnemyId++,
      type,
      x: pos.x,
      y: pos.y,
      hp: Math.round(stats.hp * diffScale),
      maxHp: Math.round(stats.hp * diffScale),
      speed: stats.speed * dm.spd * (1 + Math.min(0.45, t / 650)),
      r: stats.r,
      dmg: Math.max(4, Math.round(stats.dmg * dm.dmg)),
      xp: stats.xp,
      color: stats.color,
      burnTimer: 0,
      sonarTimer: 0,
      stun: 0,
      slow: 0,
      hitFlash: 0,
      // 8-state dynamic AI fields
      aiState: 'patrol',
      homeX: pos.x,
      homeY: pos.y,
      patrolX: pos.x + (Math.random() - 0.5) * 160,
      patrolY: pos.y + (Math.random() - 0.5) * 160,
      lastSeenX: null,
      lastSeenY: null,
      memoryTimer: 0,
      idleTimer: 0,
      searchTimer: 0,
    });
  }

  function damageEnemy(e, amount, color = '#fff') {
    if (e.hp <= 0) return;
    e.hp -= amount;
    e.hitFlash = 0.1;
    if (Math.random() < 0.35) {
      spawnParticle(e.x, e.y, color, 2, 70, 0.25);
    }
    if (e.hp <= 0) {
      kills++;
      const isTough = e.type === 'mannequin' || e.type === 'leech';
      if (isTough) {
        runKillCredits += 1;
        runXp += 5;
      } else {
        runNormalKills++;
        if (runNormalKills % 4 === 0) runKillCredits += 1;
        runXp += 2;
      }
      window.soundEngine.playKill();
      decals.push({ x: e.x, y: e.y, r: e.r * (0.9 + Math.random() * 0.6), alpha: 0.48 });
      if (decals.length > 90) decals.shift();
      for (let i = 0; i < 8; i++) {
        spawnParticle(e.x, e.y, '#8a4fff', 3, 120, 0.45);
      }
      ichorDrops.push({
        x: e.x,
        y: e.y,
        val: e.xp,
        r: e.xp >= 10 ? 7 : 5,
        phase: Math.random() * Math.PI * 2,
      });

      // Rare medkit & battery cell drop (higher chance from tougher horrors)
      const medChance = e.type === 'mannequin' ? 0.13 : e.type === 'leech' ? 0.11 : 0.025;
      if (medkits.length < 4 && Math.random() < medChance) {
        medkits.push({ x: e.x, y: e.y, r: 10, phase: Math.random() * Math.PI * 2 });
      }
      if (batteries.length < 5 && Math.random() < (e.type === 'crawler' ? 0.04 : 0.12)) {
        batteries.push({ x: e.x + 12, y: e.y, r: 9, phase: Math.random() * Math.PI * 2 });
      }
      if (Math.random() < 0.18) {
        meta.addInventoryItem('scrap', 1);
      }
      if (e.type === 'mannequin' && Math.random() < 0.12) {
        meta.addInventoryItem('ammo', 1);
      }

      // Cursed Mutation: Ichor Leech lifesteal on kill
      if (player.gear.ichorleech && player.hp < player.maxHp) {
        const leechLv = player.gear.ichorleech;
        const chance = 0.18 + (leechLv - 1) * 0.1;
        if (Math.random() < chance) {
          player.hp = Math.min(player.maxHp, player.hp + 2);
          spawnParticle(player.x, player.y, '#ff5d8f', 3, 55, 0.35);
        }
      }
    }
  }

  function spawnParticle(x, y, color, size, speed, life) {
    if (particles.length >= gfx.maxParticles) {
      // Reuse oldest slot (object pool recycling, avoids GC spikes)
      const p = particles.shift();
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.color = color; p.size = size; p.life = life; p.maxLife = life;
      particles.push(p);
      return;
    }
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, size, life, maxLife: life });
  }

  function addFloatingText(x, y, text, color) {
    if (floatingTexts.length >= gfx.maxTexts) floatingTexts.shift();
    floatingTexts.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  function openLevelUp() {
    gameState = 'levelup';
    resetSticks();
    touchControls.classList.add('hidden');
    window.soundEngine.playLevelUp();

    const pool = UPGRADES.filter((u) => (player.gear[u.id] || 0) < u.max);
    const shuffled = pool.sort(() => Math.random() - 0.5);
    // Try to include at least 1 mutation if available
    const picks = [];
    const mut = shuffled.find((u) => u.mutation);
    if (mut) picks.push(mut);
    for (const u of shuffled) {
      if (picks.length >= 3) break;
      if (!picks.includes(u)) picks.push(u);
    }

    upgradeCards.innerHTML = '';
    picks.forEach((u) => {
      const curr = player.gear[u.id] || 0;
      const card = document.createElement('div');
      card.className = 'upgrade-card' + (u.mutation ? ' mutation' : '');
      card.innerHTML = `
        <div class="card-tag">${u.tag}</div>
        <div class="card-icon">${u.icon}</div>
        <div class="card-name">${u.name}</div>
        <div class="card-level">LV ${curr} → LV ${curr + 1}</div>
        <div class="card-desc">${u.desc}</div>
        ${u.risk ? `<div class="card-risk">${u.risk}</div>` : ''}
      `;
      card.addEventListener('click', () => {
        applyUpgrade(u);
        levelUpScreen.classList.add('hidden');
        if (touchActive) touchControls.classList.remove('hidden');
        gameState = 'playing';
      });
      upgradeCards.appendChild(card);
    });

    levelUpScreen.classList.remove('hidden');
  }

  function applyUpgrade(u) {
    player.gear[u.id] = (player.gear[u.id] || 0) + 1;
    if (u.mutation) {
      const add = u.id === 'lungs' ? 20 : u.id === 'eye' ? 18 : u.id === 'spikes' ? 16 : u.id === 'ichorleech' ? 14 : 15;
      player.corruption = Math.min(100, player.corruption + add);
      if (u.id === 'bloodrush') {
        player.maxHp = Math.max(70, player.maxHp - 6);
        player.hp = Math.min(player.hp, player.maxHp);
      }
    } else {
      if (u.id === 'medstim') {
        player.maxHp += 15;
        player.hp = Math.min(player.maxHp, player.hp + 15);
      } else {
        // Slight heal on security upgrade
        player.hp = Math.min(player.maxHp, player.hp + 12);
      }
    }
    updateGearStrip();
    // Weapon Evolutions / Synergies!
    if (!evoSolar && (player.gear.beam || 0) >= 4 && (player.gear.beacon || 0) >= 2) {
      evoSolar = true;
      window.soundEngine.playLevelUp();
      globalStrobe = 0.7;
      addFloatingText(player.x, player.y - 46, 'EVOLVED: ☀️ SOLAR ARRAY!', '#ffe066');
    }
    if (!evoStorm && (player.gear.taser || 0) >= 3 && (player.gear.sonar || 0) >= 2) {
      evoStorm = true;
      window.soundEngine.playLevelUp();
      globalStrobe = 0.6;
      addFloatingText(player.x, player.y - 46, 'EVOLVED: ⛈️ STORM COIL!', '#6ef7ff');
    }
    updateHUD();
  }

  function updateGearStrip() {
    gearStrip.innerHTML = '';
    for (const [id, lv] of Object.entries(player.gear)) {
      const meta = UPGRADES.find((u) => u.id === id);
      if (!meta) continue;
      const pill = document.createElement('div');
      pill.className = 'gear-pill' + (meta.mutation ? ' mutation' : '');
      pill.innerHTML = `<span>${meta.icon}</span><span>${meta.name}</span><span class="lvl">LV${lv}</span>`;
      gearStrip.appendChild(pill);
    }
  }

  function endGame(victory) {
    if (gameState === 'gameover' || gameState === 'victory') return;
    gameState = victory ? 'victory' : 'gameover';
    resetSticks();
    touchControls.classList.add('hidden');
    hud.classList.add('hidden');

    const mins = Math.floor(elapsed / 60);
    const labHazard = (meta.getProfile().lab || {}).hazard || 0;
    const modeMult = getDiffMultipliers().reward;
    const hazardMult = 1 + labHazard * 0.08;
    const timeCredits = mins * 4;
    const victoryCredits = victory ? 60 : 0;
    const breakerCredits = runCredits;
    const bossCredits = runBosses * 20;
    const rawCredits = runKillCredits + timeCredits + breakerCredits + bossCredits + victoryCredits;
    const totalCredits = Math.round(rawCredits * modeMult * hazardMult) * (activeBoosts.cr2x ? 2 : 1);
    const totalXp = Math.round((runXp + mins * 35 + runBosses * 90 + (victory ? 250 : 0)) * modeMult) * (activeBoosts.xp2x ? 2 : 1);
    const lvlInfo = meta.recordRun({
      time: elapsed,
      kills,
      level: player.level,
      corruption: player.corruption,
      victory,
      blackoutsCleared: runBlackouts,
      bossesKilled: runBosses,
      medkitsCollected: runMedkits,
      mode: getModeLabel(),
      creditsEarned: totalCredits,
      xpEarned: totalXp,
    });
    syncProfileUI();

    endRewardRow.innerHTML = `
      <span class="reward-chip" title="Kills +${runKillCredits} · Time +${timeCredits} · Breakers +${breakerCredits} · Bosses +${bossCredits} · Dawn +${victoryCredits}">● +${totalCredits + lvlInfo.bonusCredits} CR</span>
      <span class="reward-chip xp">+${totalXp} ACCT XP</span>
      ${lvlInfo.levelsGained > 0 ? `<span class="reward-chip lvlup">LEVEL UP! LV ${meta.getProfile().level} (+${lvlInfo.bonusCredits} CR)</span>` : ''}
      ${lvlInfo.unlockedAch && lvlInfo.unlockedAch.length ? `<span class="reward-chip xp">🏆 ${lvlInfo.unlockedAch.length} ACHIEVEMENT${lvlInfo.unlockedAch.length > 1 ? 'S' : ''}!</span>` : ''}
    `;

    const sk = meta.getSkin();
    lastShareText = `K-26 Shift Report (${getModeLabel()})\nUnit: ${meta.getProfile().name} | Skin: ${sk.name}\nTime: ${formatClock(elapsed)} | Kills: ${kills} | Corruption: ${Math.round(player.corruption)}%\nResult: ${victory ? 'SURVIVED TO DAWN' : 'LOST IN THE DARK'}\nPlay: https://k-26.onrender.com/`;

    const loreTotal = (meta.getProfile().lore || []).length;
    const hasCore = (meta.getProfile().inventory || []).some((s) => s && s.id === 'core');
    if (victory) {
      if (currentLocation === 'chamber' || loreTotal >= 6) {
        endBadge.textContent = 'ENDING C · TRUE SIGNAL: SUBJECT K-26';
        endTitle.textContent = 'YOU SENT THE DISTRESS SIGNAL';
      } else if (hasCore) {
        endBadge.textContent = 'ENDING B · SILENT EXTRACTION';
        endTitle.textContent = 'RELIC SECURED · LOCKBOX INTACT';
      } else {
        endBadge.textContent = 'ENDING A · THE LOCKBOX SEALED';
        endTitle.textContent = 'YOU SURVIVED THE WARD';
      }
    } else {
      endBadge.textContent = 'SHIFT TERMINATED';
      endTitle.textContent = lastDefeatedBy
        ? `FALLEN TO ${lastDefeatedBy}`
        : 'LOST IN THE DARK';
    }
    endTitle.style.color = victory ? '#7df5d2' : '#ff475e';
    endTime.textContent = formatClock(elapsed);
    endKills.textContent = kills;
    endLevel.textContent = player.level;
    endCorr.textContent = Math.round(player.corruption) + '%';
    endScreen.classList.remove('hidden');
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  // Movement collision against walls (circles vs tile AABBs)
  function moveWithCollisions(ent, dx, dy, forEnemy = false) {
    ent.x += dx;
    resolveTileCollision(ent, forEnemy);
    ent.y += dy;
    resolveTileCollision(ent, forEnemy);
  }

  function resolveTileCollision(ent, forEnemy) {
    const minX = Math.floor((ent.x - ent.r) / TILE);
    const maxX = Math.floor((ent.x + ent.r) / TILE);
    const minY = Math.floor((ent.y - ent.r) / TILE);
    const maxY = Math.floor((ent.y + ent.r) / TILE);
    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (!isSolidTile(tx, ty, forEnemy)) continue;
        const rx = tx * TILE;
        const ry = ty * TILE;
        const closestX = Math.max(rx, Math.min(ent.x, rx + TILE));
        const closestY = Math.max(ry, Math.min(ent.y, ry + TILE));
        const vx = ent.x - closestX;
        const vy = ent.y - closestY;
        const d2 = vx * vx + vy * vy;
        if (d2 < ent.r * ent.r) {
          const d = Math.sqrt(d2) || 0.001;
          const overlap = ent.r - d;
          ent.x += (vx / d) * overlap;
          ent.y += (vy / d) * overlap;
        }
      }
    }
  }

  // Main Update
  function update(dt) {
    if (gameState !== 'playing') return;
    if (hitstopTimer > 0) {
      hitstopTimer -= dt;
      return;
    }

    elapsed += dt;
    if (!liveTutorial && currentMode !== 'ENDLESS' && elapsed >= WIN_TIME) {
      endGame(true);
      return;
    }

    // Boss Horror spawn schedule (02:30 normally, rapid back-to-back in BOSS RUSH!)
    if (!liveTutorial && !boss && elapsed >= nextBossAt) {
      nextBossAt += currentMode === 'BOSS_RUSH' ? 6 : 150;
      spawnBoss();
    }

    // Blackout scheduling (permanent in BLACKOUT mode)
    if (!liveTutorial && currentMode !== 'BLACKOUT') {
      if (!isBlackout && elapsed >= nextBlackoutAt) {
        tripBlackout();
      } else if (isBlackout) {
        blackoutTimer -= dt;
        if (blackoutTimer <= 0) {
          restorePower(false);
        }
      }
    }

    // Security Gear: Emergency Med-Stim passive regen (2x faster near lit sconces or beacons)
    if (player.gear.medstim && player.hp < player.maxHp) {
      let inSafeLight = false;
      if (!isBlackout) {
        for (const s of sconces) {
          if (Math.hypot(player.x - s.wx, player.y - s.wy) < 105) {
            inSafeLight = true;
            break;
          }
        }
        if (!inSafeLight) {
          for (const b of beacons) {
            if (Math.hypot(player.x - b.x, player.y - b.y) < b.range * 0.9) {
              inSafeLight = true;
              break;
            }
          }
        }
      }
      const regenRate = player.gear.medstim * 0.8 * (inSafeLight ? 2 : 1);
      healAccum += regenRate * dt;
      if (healAccum >= 1) {
        const gain = Math.floor(healAccum);
        healAccum -= gain;
        player.hp = Math.min(player.maxHp, player.hp + gain);
        if (Math.random() < 0.35) spawnParticle(player.x, player.y, '#5ef2a8', 2.5, 40, 0.4);
      }
    }

    // Subtle flashlight flicker + real low-battery flicker!
    flickerTimer -= dt;
    if (flickerTimer <= 0) {
      flickerTimer = 0.07 + Math.random() * 0.2;
      if (!player.lightOn || player.battery <= 0) {
        flickerMult = 0;
      } else if (player.battery <= 25) {
        flickerMult = Math.random() < 0.38 ? 0.25 : 0.85;
      } else if (isBlackout) {
        flickerMult = Math.random() < 0.22 ? 0.55 : 0.92;
      } else {
        flickerMult = Math.random() < 0.08 ? 0.72 : 1;
      }
    }
    if (globalStrobe > 0) globalStrobe = Math.max(0, globalStrobe - dt * 1.4);
    if (thunderFlash > 0) thunderFlash = Math.max(0, thunderFlash - dt * 2.2);
    if (distortionTimer > 0) distortionTimer = Math.max(0, distortionTimer - dt);
    if (lightDipTimer > 0) {
      lightDipTimer = Math.max(0, lightDipTimer - dt);
      if (lightDipTimer === 0 && player && player.battery > 0) player.lightOn = true;
    }
    if (psychSilhouette) {
      psychSilhouette.life -= dt;
      // Vanishes if player gets close or looks straight at it
      const sdx = psychSilhouette.x - player.x;
      const sdy = psychSilhouette.y - player.y;
      if (psychSilhouette.life <= 0 || Math.hypot(sdx, sdy) < 135) psychSilhouette = null;
    }
    if (falseDart) {
      falseDart.life -= dt;
      falseDart.x += falseDart.vx * dt;
      falseDart.y += falseDart.vy * dt;
      if (falseDart.life <= 0) falseDart = null;
    }

    // Rain & Thunder weather + random atmospheric dread events
    const hasRain = currentLocation === 'forest' || currentLocation === 'hospital' || currentLocation === 'tunnels';
    if (hasRain && !liveTutorial) {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        thunderTimer = currentLocation === 'forest' ? 16 + Math.random() * 14 : 26 + Math.random() * 20;
        thunderFlash = 0.55;
        if (window.soundEngine.playThunder) window.soundEngine.playThunder();
        cam.shake = Math.max(cam.shake, 3.2);
      }
    }
    if (!liveTutorial && player && !player.hiding) {
      atmoEventTimer -= dt;
      if (atmoEventTimer <= 0) {
        // Slightly more frequent when corruption is high or during blackout, never spammy
        const tensionMult = (isBlackout || player.corruption > 60) ? 0.78 : 1.0;
        atmoEventTimer = (34 + Math.random() * 28) * tensionMult;
        triggerPsychEvent();
      }
    }
    if (cctvTimer > 0) cctvTimer = Math.max(0, cctvTimer - dt);
    for (const d of doors) {
      if (d.tempLockTimer > 0) d.tempLockTimer = Math.max(0, d.tempLockTimer - dt);
    }
    for (const g of generators) {
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);
      if (g.runningTimer > 0) g.runningTimer = Math.max(0, g.runningTimer - dt);
    }
    for (const cc of cctvConsoles) {
      if (cc.cooldown > 0) cc.cooldown = Math.max(0, cc.cooldown - dt);
    }
    for (const br of breakables) {
      if (br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt);
    }
    // If player is hiding in a locker, keep them invisible to AI & allow moving out on input
    if (player.hiding) {
      const movePressed = keys['w'] || keys['a'] || keys['s'] || keys['d'] || keys['arrowup'] || keys['arrowdown'] || keys['arrowleft'] || keys['arrowright'] || (moveStick.active && Math.hypot(moveStick.dx, moveStick.dy) > 0.35);
      if (movePressed) {
        player.hiding = false;
        window.soundEngine.playDoor();
        addFloatingText(player.x, player.y - 24, 'EXITED LOCKER', '#7df5d2');
      } else {
        player.stamina = Math.min(player.maxStamina, player.stamina + 24 * dt);
        player.battery = Math.min(100, player.battery + 8 * dt);
      }
    }

    // Battery drain when ON, slow emergency recharge when OFF
    const bt = BEAM_TYPES[beamTypeIdx];
    if (!liveTutorial) {
      if (player.lightOn && player.battery > 0) {
        player.battery = Math.max(0, player.battery - bt.drain * dt);
        if (player.battery <= 0) {
          player.lightOn = false;
          addFloatingText(player.x, player.y - 26, 'BATTERY DEPLETED!', '#ff475e');
        }
      } else if (!player.lightOn) {
        player.battery = Math.min(100, player.battery + 6.5 * dt);
      }
    } else {
      player.battery = 100;
      player.lightOn = true;
    }

    // Sound ambient + dynamic chase/boss music + restrained positional cues
    window.soundEngine.updateAmbient(isBlackout, player.corruption);
    if (window.soundEngine.updateDynamicMusic) {
      let nearest = 9999;
      let nearestPan = 0;
      for (const e of enemies) {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d < nearest) {
          nearest = d;
          nearestPan = Math.max(-1, Math.min(1, (e.x - player.x) / 360));
        }
      }
      if (stalker) {
        const sd = Math.hypot(stalker.x - player.x, stalker.y - player.y);
        if (sd < nearest) {
          nearest = sd;
          nearestPan = Math.max(-1, Math.min(1, (stalker.x - player.x) / 360));
        }
      }
      const chaseInt = Math.max(0, Math.min(1, 1 - nearest / 420));
      window.soundEngine.updateDynamicMusic({
        isBlackout,
        chaseIntensity: chaseInt,
        hasBoss: !!boss,
        bossPhase: boss ? boss.phase : 1,
      });
      if (!liveTutorial) {
        if (nearest < 280 && Math.random() < dt * 0.28 && window.soundEngine.playMonsterBreath) {
          window.soundEngine.playMonsterBreath(nearestPan, chaseInt);
        } else if (Math.random() < dt * 0.08 && window.soundEngine.playFootstep) {
          window.soundEngine.playFootstep((Math.random() - 0.5) * 1.6, 0.4);
        } else if (Math.random() < dt * 0.035 && window.soundEngine.playWhisper) {
          window.soundEngine.playWhisper((Math.random() - 0.5) * 1.6);
        } else if (Math.random() < dt * 0.045 && window.soundEngine.playMetalImpact) {
          window.soundEngine.playMetalImpact((Math.random() - 0.5) * 1.4);
        }
      }
    }

    // Player movement (keyboard + mobile virtual stick)
    let ix = 0;
    let iy = 0;
    if (keys['w'] || keys['arrowup']) iy -= 1;
    if (keys['s'] || keys['arrowdown']) iy += 1;
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;
    if (moveStick.active && (Math.abs(moveStick.dx) > 0.08 || Math.abs(moveStick.dy) > 0.08)) {
      ix = moveStick.dx;
      iy = moveStick.dy;
    } else if (ix || iy) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
    }
    const isMoving = Math.hypot(ix, iy) > 0.08;
    const wantCrouch = !!(keys['c'] || keys['control'] || touchCrouch);
    const wantSprint = !!(keys['shift'] || touchSprint) && !wantCrouch;
    player.crouching = wantCrouch;
    if (wantSprint && isMoving && !player.exhausted && player.stamina > 0) {
      player.sprinting = true;
      player.stamina = Math.max(0, player.stamina - 28 * dt);
      if (player.stamina <= 0) {
        player.exhausted = true;
        player.sprinting = false;
      }
    } else {
      player.sprinting = false;
      const regen = player.crouching ? 28 : isMoving ? 14 : 24;
      player.stamina = Math.min(player.maxStamina, player.stamina + regen * dt);
      if (player.exhausted && player.stamina >= 28) player.exhausted = false;
    }

    player.hurtSlow = Math.max(0, (player.hurtSlow || 0) - dt);
    damageFlashAlpha = Math.max(0, damageFlashAlpha - dt * 2.8);
    if (damageFlash) damageFlash.style.opacity = damageFlashAlpha.toFixed(2);
    if (lowHpVignette) {
      const hpRatio = player.hp / player.maxHp;
      lowHpVignette.style.opacity = hpRatio <= 0.32 ? String(((0.32 - hpRatio) / 0.32) * 0.85) : '0';
      if (hpRatio <= 0.28) window.soundEngine.playHeartbeat(0.75);
    }

    const stanceMult = player.sprinting ? 1.52 : player.crouching ? 0.58 : player.exhausted ? 0.88 : 1.0;
    const hurtMult = player.hurtSlow > 0 ? 0.68 : 1.0;
    const moveSpd = player.speed * (1 + (player.gear.bloodrush || 0) * 0.18) * stanceMult * hurtMult;
    moveWithCollisions(player, ix * moveSpd * dt, iy * moveSpd * dt, false);

    // Leave subtle player footprint clues for The Hunter (less frequent when crouching)
    footprintTimer -= dt;
    if (isMoving && footprintTimer <= 0) {
      footprintTimer = player.crouching ? 0.9 : 0.35;
      footprints.push({ x: player.x, y: player.y, life: 12 });
      if (footprints.length > 28) footprints.shift();
    }
    for (let i = footprints.length - 1; i >= 0; i--) {
      footprints[i].life -= dt;
      if (footprints[i].life <= 0) footprints.splice(i, 1);
    }

    if (liveTutorial) {
      const movedNow = Math.hypot(ix, iy) * moveSpd * dt;
      if (liveTutStage === 0) {
        liveTutMoved += movedNow;
        if (liveTutMoved >= 120) advanceLiveTut(1);
      } else if (liveTutStage === 1 && enemies.length === 0) {
        advanceLiveTut(2);
      }
      updateLiveTutBanner();
    }

    // Water puddle splash sound-aggro! (SILENT when crouching!)
    rippleTimer -= dt;
    const ptx = Math.floor(player.x / TILE);
    const pty = Math.floor(player.y / TILE);
    if ((ix || iy) && !player.crouching && currentMap[pty] && currentMap[pty][ptx] === 'W' && rippleTimer <= 0) {
      rippleTimer = 0.55;
      window.soundEngine.playSplash();
      noiseRings.push({ x: player.x, y: player.y, r: 8, maxR: 130, life: 0.65 });
      for (const e of enemies) {
        if (Math.hypot(e.x - player.x, e.y - player.y) < 280) {
          e.sonarTimer = Math.max(e.sonarTimer, 0.7);
        }
      }
    }

    // Noise rings fade
    for (let i = noiseRings.length - 1; i >= 0; i--) {
      noiseRings[i].r += 160 * dt;
      noiseRings[i].life -= dt;
      if (noiseRings[i].life <= 0) noiseRings.splice(i, 1);
    }

    // Mimic Breaker ambush check during blackouts
    if (isBlackout && mimicBreaker && Math.hypot(player.x - mimicBreaker.x, player.y - mimicBreaker.y) < 62) {
      const mx = mimicBreaker.x;
      const my = mimicBreaker.y;
      mimicBreaker = null;
      window.soundEngine.playHurt();
      cam.shake = 14;
      addFloatingText(mx, my - 22, 'MIMIC BREAKER!', '#ff3b5c');
      for (let i = 0; i < 3; i++) {
        enemies.push({
          id: nextEnemyId++,
          type: 'leech',
          x: mx + (Math.random() - 0.5) * 40,
          y: my + (Math.random() - 0.5) * 40,
          hp: 65,
          maxHp: 65,
          speed: 142,
          r: 12,
          dmg: 14,
          xp: 12,
          color: '#ff477e',
          burnTimer: 0,
          sonarTimer: 2,
          stun: 0,
          slow: 0,
          hitFlash: 0,
        });
      }
    }

    // Aim flashlight (right touch stick / one-handed move follow / mouse)
    mouse.worldX = mouse.x + cam.x;
    mouse.worldY = mouse.y + cam.y;
    if (touchActive) {
      if (aimStick.active && Math.hypot(aimStick.dx, aimStick.dy) > 0.15) {
        let diff = aimStick.angle - player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.angle += diff * Math.min(1, 0.24 * (mobileCfg.aimSens || 1));
      } else if (elapsed - aimStick.lastUsed > 0.65 && Math.hypot(ix, iy) > 0.25) {
        const targetAng = Math.atan2(iy, ix);
        let diff = targetAng - player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.angle += diff * Math.min(1, dt * 8);
      }
    } else {
      player.angle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);
    }

    // Smooth camera
    const targetCamX = player.x - width / 2;
    const targetCamY = player.y - height / 2;
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * 8);
    cam.y += (targetCamY - cam.y) * Math.min(1, dt * 8);
    cam.shake = Math.max(0, cam.shake - dt * 22);

    // Cooldowns
    player.invuln = Math.max(0, player.invuln - dt);
    player.sonarCd = Math.max(0, player.sonarCd - dt);
    player.taserCd = Math.max(0, player.taserCd - dt);
    player.strobeCd = Math.max(0, player.strobeCd - dt);
    player.beaconCd = Math.max(0, player.beaconCd - dt);
    player.extCd = Math.max(0, player.extCd - dt);
    player.eyeCd = Math.max(0, player.eyeCd - dt);
    player.spikeAngle += dt * 3.4;

    // Auto-weapon logic (boosted by Weapon Evolutions & Flashlight Type!)
    const beamLv = player.gear.beam || 1;
    const activeBeam = player.lightOn && player.battery > 0;
    const beamRange = activeBeam ? (255 + beamLv * 38) * bt.rangeMult * (evoSolar ? 1.32 : 1) * (isBlackout ? 0.85 : 1) : 0;
    const beamHalfAng = (0.34 + beamLv * 0.05) * bt.widthMult * (evoSolar ? 1.25 : 1);
    const beamDps = activeBeam ? (36 + beamLv * 18) * bt.dpsMult * (evoSolar ? 1.75 : 1) * getDamageMult() * flickerMult : 0;

    // Flashlight burn (enemies + boss)
    for (const e of enemies) {
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= beamRange) {
        let diff = Math.atan2(dy, dx) - player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= beamHalfAng && hasLineOfSight(player.x, player.y, e.x, e.y)) {
          damageEnemy(e, beamDps * dt, meta.getSkin().spark);
          e.burnTimer = 0.25;
          e.slow = Math.max(e.slow, 0.25);
        }
      }
    }

    if (bossIntroTimer > 0) {
      bossIntroTimer -= dt;
      if (bossIntroTimer <= 0 && bossIntroBanner) bossIntroBanner.classList.add('hidden');
    }

    if (boss) {
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.weakFlash = Math.max(0, boss.weakFlash - dt);
      boss.burnTimer = Math.max(0, boss.burnTimer - dt);
      boss.sonarTimer = Math.max(0, boss.sonarTimer - dt);
      boss.vulnerableTimer = Math.max(0, boss.vulnerableTimer - dt);
      boss.stun = Math.max(0, boss.stun - dt);

      // Phase transitions (>65% P1, 35-65% P2, <35% P3)
      const hpPct = boss.hp / Math.max(1, boss.maxHp);
      const targetPhase = hpPct <= 0.35 ? 3 : hpPct <= 0.65 ? 2 : 1;
      if (targetPhase > boss.phase) {
        boss.phase = targetPhase;
        if (window.soundEngine.playBossPhase) window.soundEngine.playBossPhase();
        cam.shake = 14;
        globalStrobe = 0.45;
        haptic([60, 30, 80]);
        addFloatingText(boss.x, boss.y - 42, `${boss.name} · PHASE ${boss.phase}!`, '#ff475e');
        bossHazards.push({
          kind: 'ring',
          x: boss.x,
          y: boss.y,
          r: boss.r,
          maxR: 260,
          speed: 240,
          color: boss.color,
          dmg: 14,
          hitPlayer: false,
        });
      }

      const bdx = boss.x - player.x;
      const bdy = boss.y - player.y;
      const bdist = Math.hypot(bdx, bdy) || 1;
      if (bdist <= beamRange) {
        let diff = Math.atan2(bdy, bdx) - player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= beamHalfAng && hasLineOfSight(player.x, player.y, boss.x, boss.y)) {
          const beamTag = evoSolar ? 'solar' : beamType === 'spot' ? 'spot' : 'beam';
          damageBoss(beamDps * dt, beamTag, meta.getSkin().spark);
          boss.burnTimer = 0.2;
        }
      }

      // Movement & Warden telegraphed dash charge
      const phaseSpeed = boss.speed * (boss.phase === 3 ? 1.32 : boss.phase === 2 ? 1.14 : 1);
      if (boss.stun > 0) {
        // Stunned by strategy counter
      } else if (boss.chargeWindup > 0) {
        boss.chargeWindup -= dt;
        if (boss.chargeWindup <= 0) {
          boss.chargeTimer = 0.52;
          boss.chargeVx = (-bdx / bdist) * (290 + boss.phase * 35);
          boss.chargeVy = (-bdy / bdist) * (290 + boss.phase * 35);
          cam.shake = Math.max(cam.shake, 7);
        }
      } else if (boss.chargeTimer > 0) {
        boss.chargeTimer -= dt;
        moveWithCollisions(boss, boss.chargeVx * dt, boss.chargeVy * dt, false);
        spawnParticle(boss.x, boss.y, boss.color, 3, 60, 0.25);
      } else {
        moveWithCollisions(boss, (-bdx / bdist) * phaseSpeed * dt, (-bdy / bdist) * phaseSpeed * dt, false);
      }

      // Multiple attack patterns by boss & phase
      boss.attackCd -= dt;
      boss.hazardCd -= dt;
      if (boss.stun <= 0 && boss.attackCd <= 0) {
        const baseA = Math.atan2(-bdy, -bdx);
        if (boss.kind === 'welder') {
          boss.attackCd = boss.phase === 3 ? 1.65 : boss.phase === 2 ? 2.1 : 2.5;
          const offsets = boss.phase === 1 ? [-0.28, 0, 0.28] : boss.phase === 2 ? [-0.46, -0.23, 0, 0.23, 0.46] : [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6];
          for (const off of offsets) {
            bossProjectiles.push({
              x: boss.x, y: boss.y,
              vx: Math.cos(baseA + off) * (205 + boss.phase * 18),
              vy: Math.sin(baseA + off) * (205 + boss.phase * 18),
              life: 2.3, color: '#ff9f43', dmg: 14,
            });
          }
        } else if (boss.kind === 'matron') {
          boss.attackCd = boss.phase === 3 ? 2.8 : 3.6;
          const count = boss.phase === 3 ? 3 : 2;
          for (let k = 0; k < count; k++) spawnEnemy();
          if (boss.phase >= 2) {
            bossHazards.push({
              kind: 'ring',
              x: boss.x,
              y: boss.y,
              r: boss.r,
              maxR: 250 + boss.phase * 35,
              speed: 175 + boss.phase * 25,
              color: '#38bdf8',
              dmg: 14,
              hitPlayer: false,
            });
            window.soundEngine.playSplash();
          }
        } else {
          // Sector Zero Warden: radial burst + telegraphed charge in Phase 2/3
          boss.attackCd = boss.phase === 3 ? 1.85 : 2.35;
          const rays = boss.phase === 3 ? 10 : boss.phase === 2 ? 8 : 6;
          for (let k = 0; k < rays; k++) {
            const a = baseA + (k * Math.PI * 2) / rays;
            bossProjectiles.push({
              x: boss.x, y: boss.y,
              vx: Math.cos(a) * (190 + boss.phase * 16),
              vy: Math.sin(a) * (190 + boss.phase * 16),
              life: 2.2, color: '#ff3b6b', dmg: 16,
            });
          }
          if (boss.phase >= 2 && Math.random() < 0.55) {
            boss.chargeWindup = 0.65;
            addFloatingText(boss.x, boss.y - 36, 'INCOMING CHARGE!', '#ff475e');
          }
        }
      }

      // Environmental hazards per boss
      if (boss.stun <= 0 && boss.hazardCd <= 0) {
        boss.hazardCd = boss.phase === 3 ? 2.9 : 4.2;
        if (boss.kind === 'welder') {
          bossHazards.push({
            kind: 'fire',
            x: player.x + (Math.random() - 0.5) * 90,
            y: player.y + (Math.random() - 0.5) * 90,
            r: 44 + boss.phase * 6,
            life: 6.5,
            dmg: 12,
            tick: 0,
          });
        } else if (boss.kind === 'matron') {
          bossHazards.push({
            kind: 'electric',
            x: player.x + (Math.random() - 0.5) * 110,
            y: player.y + (Math.random() - 0.5) * 110,
            r: 48 + boss.phase * 6,
            life: 5.5,
            dmg: 11,
            tick: 0,
          });
        } else {
          bossHazards.push({
            kind: 'bomb',
            x: player.x,
            y: player.y,
            r: 68,
            fuse: 1.5,
            maxFuse: 1.5,
            dmg: 22,
          });
        }
      }

      if (bdist < boss.r + player.r && player.invuln <= 0) {
        player.hp -= boss.dmg;
        player.invuln = 0.7;
        player.hurtSlow = 1.0;
        damageFlashAlpha = 0.85;
        cam.shake = 12;
        window.soundEngine.playHurt();
        haptic(70);
        addFloatingText(player.x, player.y - 24, `-${boss.dmg}`, '#ff475e');
        if (player.hp <= 0) { lastDefeatedBy = boss.name; handlePlayerFatalHit(); return; }
      }
      if (boss.hp <= 0) {
        const defeatedName = boss.name;
        runBosses++;
        runCredits += 20;
        runXp += 90;
        meta.addInventoryItem('core', 1);
        meta.addInventoryItem('keycard', 1);
        hitstopTimer = 0.14;
        globalStrobe = 0.9;
        cam.shake = 18;
        haptic([60, 40, 60, 40, 120]);
        if (window.soundEngine.playBossDefeat) window.soundEngine.playBossDefeat();
        else window.soundEngine.playLevelUp();
        medkits.push({ x: boss.x, y: boss.y, r: 10, phase: 0 });
        batteries.push({ x: boss.x + 18, y: boss.y + 8, r: 9, phase: 1 });
        for (let k = 0; k < 6; k++) {
          ichorDrops.push({ x: boss.x + (Math.random() - 0.5) * 44, y: boss.y + (Math.random() - 0.5) * 44, val: 16, r: 7, phase: k });
        }
        addFloatingText(boss.x, boss.y - 28, `${defeatedName} DEFEATED · +20 CR · +90 XP`, '#f7c86a');
        boss = null;
        bossHazards = [];
        if (bossIntroBanner) bossIntroBanner.classList.add('hidden');
      }
    }

    // Update boss environmental hazards
    for (let i = bossHazards.length - 1; i >= 0; i--) {
      const h = bossHazards[i];
      if (h.kind === 'ring') {
        h.r += h.speed * dt;
        const d = Math.hypot(player.x - h.x, player.y - h.y);
        if (!h.hitPlayer && Math.abs(d - h.r) < 16 && player.invuln <= 0) {
          h.hitPlayer = true;
          player.hp -= h.dmg;
          player.invuln = 0.6;
          player.hurtSlow = 0.65;
          damageFlashAlpha = 0.7;
          cam.shake = 8;
          window.soundEngine.playHurt();
          addFloatingText(player.x, player.y - 22, `-${h.dmg}`, h.color);
          if (player.hp <= 0) { lastDefeatedBy = boss ? boss.name : 'SHOCKWAVE'; handlePlayerFatalHit(); return; }
        }
        if (h.r >= h.maxR) bossHazards.splice(i, 1);
      } else if (h.kind === 'fire' || h.kind === 'electric') {
        h.life -= dt;
        h.tick = Math.max(0, h.tick - dt);
        if (Math.hypot(player.x - h.x, player.y - h.y) < h.r && h.tick <= 0 && player.invuln <= 0) {
          h.tick = 0.7;
          player.hp -= h.dmg;
          damageFlashAlpha = 0.45;
          cam.shake = 4;
          window.soundEngine.playHurt();
          addFloatingText(player.x, player.y - 18, `-${h.dmg}`, h.kind === 'fire' ? '#ff9f43' : '#38bdf8');
          if (player.hp <= 0) { lastDefeatedBy = boss ? boss.name : 'HAZARD'; handlePlayerFatalHit(); return; }
        }
        if (h.life <= 0) bossHazards.splice(i, 1);
      } else if (h.kind === 'bomb') {
        h.fuse -= dt;
        if (h.fuse <= 0) {
          cam.shake = Math.max(cam.shake, 10);
          window.soundEngine.playStrobe();
          for (let k = 0; k < 10; k++) spawnParticle(h.x, h.y, '#ff3b6b', 4, 160, 0.45);
          if (Math.hypot(player.x - h.x, player.y - h.y) < h.r && player.invuln <= 0) {
            player.hp -= h.dmg;
            player.invuln = 0.65;
            damageFlashAlpha = 0.85;
            window.soundEngine.playHurt();
            addFloatingText(player.x, player.y - 22, `-${h.dmg}`, '#ff3b6b');
            if (player.hp <= 0) { lastDefeatedBy = boss ? boss.name : 'BLAST ZONE'; handlePlayerFatalHit(); return; }
          }
          bossHazards.splice(i, 1);
        }
      }
    }

    // Update boss projectiles
    for (let i = bossProjectiles.length - 1; i >= 0; i--) {
      const pr = bossProjectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.life <= 0 || isSolidTile(Math.floor(pr.x / TILE), Math.floor(pr.y / TILE), false)) {
        bossProjectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(pr.x - player.x, pr.y - player.y) < player.r + 7 && player.invuln <= 0) {
        player.hp -= pr.dmg;
        player.invuln = 0.55;
        cam.shake = 8;
        window.soundEngine.playHurt();
        bossProjectiles.splice(i, 1);
        if (player.hp <= 0) { lastDefeatedBy = boss ? boss.name : 'BOSS PROJECTILE'; handlePlayerFatalHit(); return; }
      }
    }

    // Arc Taser (upgraded by STORM COIL evolution!)
    if (player.gear.taser && player.taserCd <= 0) {
      const lv = player.gear.taser;
      const range = (250 + lv * 30) * (evoStorm ? 1.45 : 1);
      const targets = enemies
        .filter((e) => Math.hypot(e.x - player.x, e.y - player.y) < range && hasLineOfSight(player.x, player.y, e.x, e.y))
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
        .slice(0, evoStorm ? 5 : Math.min(3, lv));
      if (targets.length) {
        player.taserCd = Math.max(0.28, (1.15 - lv * 0.14) * (evoStorm ? 0.65 : 1));
        window.soundEngine.playTaser();
        let prevX = player.x;
        let prevY = player.y;
        targets.forEach((t) => {
          damageEnemy(t, (24 + lv * 10) * getDamageMult(), '#6ef7ff');
          t.stun = Math.max(t.stun, 0.22);
          lightningArcs.push({ x1: prevX, y1: prevY, x2: t.x, y2: t.y, life: 0.14, color: '#6ef7ff' });
          prevX = t.x;
          prevY = t.y;
        });
      }
      // Arc Taser can also hit & counter the boss (especially Drowned Matron!)
      if (boss && Math.hypot(boss.x - player.x, boss.y - player.y) < range && hasLineOfSight(player.x, player.y, boss.x, boss.y)) {
        if (!targets.length) {
          player.taserCd = Math.max(0.28, (1.15 - lv * 0.14) * (evoStorm ? 0.65 : 1));
          window.soundEngine.playTaser();
        }
        damageBoss((24 + lv * 10) * getDamageMult(), 'taser', '#6ef7ff');
        lightningArcs.push({ x1: player.x, y1: player.y, x2: boss.x, y2: boss.y, life: 0.16, color: '#6ef7ff' });
      }
    }

    // Strobe Camera
    if (player.gear.strobe && player.strobeCd <= 0) {
      const lv = player.gear.strobe;
      player.strobeCd = Math.max(1.8, 4.4 - lv * 0.5);
      const sRange = 220 + lv * 35;
      strobeFlashes.push({ x: player.x, y: player.y, angle: player.angle, range: sRange, halfAng: 0.72, life: 0.22 });
      window.soundEngine.playStrobe();
      cam.shake = Math.max(cam.shake, 4);
      for (const e of enemies) {
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= sRange) {
          let diff = Math.atan2(dy, dx) - player.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= 0.72 && hasLineOfSight(player.x, player.y, e.x, e.y)) {
            damageEnemy(e, (34 + lv * 16) * getDamageMult(), '#ffffff');
            e.stun = Math.max(e.stun, 0.9 + lv * 0.2);
          }
        }
      }
      if (boss) {
        const dx = boss.x - player.x;
        const dy = boss.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= sRange) {
          let diff = Math.atan2(dy, dx) - player.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= 0.72 && hasLineOfSight(player.x, player.y, boss.x, boss.y)) {
            damageBoss((34 + lv * 16) * getDamageMult(), 'strobe', '#ffffff');
            boss.stun = Math.max(boss.stun, 0.75);
          }
        }
      }
    }

    // Warning Beacon deployment
    if (player.gear.beacon && player.beaconCd <= 0) {
      const lv = player.gear.beacon;
      player.beaconCd = Math.max(4.5, 9 - lv * 1.1);
      beacons.push({ x: player.x, y: player.y, angle: 0, life: 7 + lv * 1.5, maxLife: 7 + lv * 1.5, range: 170 + lv * 22, dps: (28 + lv * 14) * getDamageMult() });
      if (beacons.length > 3 + lv) beacons.shift();
    }

    // Update Beacons
    for (let i = beacons.length - 1; i >= 0; i--) {
      const b = beacons[i];
      b.life -= dt;
      b.angle += dt * 4.2;
      if (b.life <= 0) {
        beacons.splice(i, 1);
        continue;
      }
      if (!isBlackout) {
        for (const e of enemies) {
          const dist = Math.hypot(e.x - b.x, e.y - b.y);
          if (dist < b.range && hasLineOfSight(b.x, b.y, e.x, e.y)) {
            let diff = Math.atan2(e.y - b.y, e.x - b.x) - b.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) < 0.65) {
              damageEnemy(e, b.dps * dt, '#ff9f43');
              e.burnTimer = 0.2;
            }
          }
        }
      }
    }

    // Salt Circle Ward
    if (player.gear.salt) {
      const lv = player.gear.salt;
      const rad = 74 + lv * 18;
      for (const e of enemies) {
        if (Math.hypot(e.x - player.x, e.y - player.y) < rad) {
          damageEnemy(e, (14 + lv * 9) * getDamageMult() * dt, '#d6f5ff');
          e.slow = Math.max(e.slow, 0.35 + lv * 0.06);
        }
      }
    }

    // Cryo Extinguisher
    if (player.gear.extinguisher && player.extCd <= 0) {
      const lv = player.gear.extinguisher;
      player.extCd = Math.max(2.6, 5.2 - lv * 0.6);
      const rad = 135 + lv * 22;
      for (let i = 0; i < 18; i++) spawnParticle(player.x, player.y, '#9be7ff', 4, rad * 1.4, 0.35);
      for (const e of enemies) {
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < rad) {
          damageEnemy(e, (18 + lv * 10) * getDamageMult(), '#9be7ff');
          e.slow = Math.max(e.slow, 1.8);
          moveWithCollisions(e, (dx / dist) * 52, (dy / dist) * 52, true);
        }
      }
    }

    // Mutation: Third Eye Beam
    if (player.gear.eye && player.eyeCd <= 0) {
      const lv = player.gear.eye;
      const target = enemies
        .filter((e) => Math.hypot(e.x - player.x, e.y - player.y) < 340 + lv * 30)
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
      if (target) {
        player.eyeCd = Math.max(0.28, 0.72 - lv * 0.09);
        damageEnemy(target, (26 + lv * 14) * getDamageMult(), '#ff477e');
        lightningArcs.push({
          x1: player.x + Math.cos(elapsed * 2.5) * 24,
          y1: player.y + Math.sin(elapsed * 2.5) * 24 - 12,
          x2: target.x,
          y2: target.y,
          life: 0.16,
          color: '#ff477e',
        });
      }
    }

    // Mutation: Ribcage Halo spikes
    if (player.gear.spikes) {
      const lv = player.gear.spikes;
      const count = 2 + lv;
      const orbitR = 46 + lv * 4;
      for (let i = 0; i < count; i++) {
        const a = player.spikeAngle + (i * Math.PI * 2) / count;
        const sx = player.x + Math.cos(a) * orbitR;
        const sy = player.y + Math.sin(a) * orbitR;
        for (const e of enemies) {
          if (Math.hypot(e.x - sx, e.y - sy) < e.r + 12) {
            damageEnemy(e, (45 + lv * 20) * getDamageMult() * dt, '#ff9aa8');
          }
        }
      }
    }

    // Sonar Waves update
    for (let i = sonarWaves.length - 1; i >= 0; i--) {
      const w = sonarWaves[i];
      w.r += w.speed * dt;
      for (const e of enemies) {
        if (w.hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - w.x, e.y - w.y);
        if (Math.abs(d - w.r) < 28) {
          w.hitIds.add(e.id);
          e.sonarTimer = 2.8;
          if (w.slowTime > 0) e.slow = Math.max(e.slow, w.slowTime);
          if (w.damage > 0) damageEnemy(e, w.damage, '#b06cff');
        }
      }
      if (stalker && Math.abs(Math.hypot(stalker.x - w.x, stalker.y - w.y) - w.r) < 34) {
        stalker.sonarTimer = 2.8;
      }
      if (boss && !w.hitIds.has('boss') && Math.abs(Math.hypot(boss.x - w.x, boss.y - w.y) - w.r) < 36) {
        w.hitIds.add('boss');
        boss.sonarTimer = 3.5;
        damageBoss(Math.max(22, w.damage), 'sonar', '#38bdf8');
      }
      if (w.r >= w.maxR) sonarWaves.splice(i, 1);
    }

    // Enemy spawning
    if (!liveTutorial) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const dm = getDiffMultipliers();
        const rate = Math.max(0.26, (1.35 - elapsed * 0.002 - player.corruption * 0.004) * dm.spawn);
        spawnTimer = rate;
        const batch = elapsed > 120 ? 3 : elapsed > 45 ? 2 : 1;
        for (let i = 0; i < batch; i++) {
          if (enemies.length < 110) spawnEnemy();
        }
      }
    }

    // Enemies update
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) {
        enemies.splice(i, 1);
        continue;
      }
      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.sonarTimer = Math.max(0, e.sonarTimer - dt);
      e.stun = Math.max(0, e.stun - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.stun <= 0) {
        const dToPlayer = Math.hypot(player.x - e.x, player.y - e.y) || 1;
        const los = dToPlayer < 460 && hasLineOfSight(e.x, e.y, player.x, player.y);
        const diffDet = currentMode === 'HARDCORE' ? 1.25 : stdDifficulty === 'HARD' ? 1.12 : stdDifficulty === 'EASY' ? 0.78 : 1.0;

        // Dynamic detection radius (considers flashlight ON/OFF, blackout, crouch, sprint & difficulty!)
        let sightRange = (isBlackout ? 190 : 285) * diffDet;
        if (player.lightOn && player.battery > 0) sightRange += 105;
        if (player.crouching) sightRange *= 0.62;
        if (player.sprinting) sightRange += 95;
        const hearingRange = (player.sprinting ? 310 : player.crouching ? 65 : 145) * diffDet;

        const seesPlayer = (dToPlayer <= sightRange && los) || e.burnTimer > 0;
        const hearsPlayer = dToPlayer <= hearingRange && Math.hypot(ix, iy) > 0.1;

        // Decoy distraction override
        let decoyTarget = null;
        if (floorDecoys.length) {
          const d0 = floorDecoys[0];
          if (Math.hypot(e.x - d0.x, e.y - d0.y) < 380) decoyTarget = d0;
        }

        // 8-state FSM transitions
        if (e.type === 'spitter' && dToPlayer < 190 && seesPlayer) {
          e.aiState = 'retreat';
        } else if (e.hp < e.maxHp * 0.22 && e.burnTimer > 0 && dToPlayer < 220) {
          e.aiState = 'retreat';
        } else if (decoyTarget && !seesPlayer) {
          e.aiState = 'investigate';
          e.lastSeenX = decoyTarget.x;
          e.lastSeenY = decoyTarget.y;
          e.memoryTimer = 2.5;
        } else if (seesPlayer) {
          e.lastSeenX = player.x;
          e.lastSeenY = player.y;
          e.memoryTimer = 4.2;
          e.aiState = dToPlayer <= e.r + player.r + 18 ? 'attack' : 'chase';
        } else if (hearsPlayer && e.aiState !== 'chase') {
          e.lastSeenX = player.x;
          e.lastSeenY = player.y;
          e.memoryTimer = 3.0;
          e.aiState = 'investigate';
        } else if (e.aiState === 'chase' || e.aiState === 'attack') {
          e.aiState = 'search';
          e.searchTimer = 2.6;
        } else if (e.aiState === 'search') {
          e.searchTimer -= dt;
          if (e.searchTimer <= 0) e.aiState = 'return';
        } else if (e.aiState === 'investigate') {
          e.memoryTimer -= dt;
          if (e.memoryTimer <= 0) e.aiState = 'search';
        } else if (e.aiState === 'return') {
          if (Math.hypot(e.homeX - e.x, e.homeY - e.y) < 32) {
            e.aiState = 'idle';
            e.idleTimer = 1.4;
          }
        } else if (e.aiState === 'idle') {
          e.idleTimer -= dt;
          if (e.idleTimer <= 0) {
            e.aiState = 'patrol';
            e.patrolX = e.homeX + (Math.random() - 0.5) * 180;
            e.patrolY = e.homeY + (Math.random() - 0.5) * 180;
          }
        }

        // Compute target & speed for active AI state
        let tx = e.x;
        let ty = e.y;
        let spd = e.speed;
        if (e.aiState === 'idle') {
          spd = 0;
        } else if (e.aiState === 'patrol') {
          tx = e.patrolX; ty = e.patrolY; spd *= 0.55;
          if (Math.hypot(tx - e.x, ty - e.y) < 20) {
            e.aiState = 'idle';
            e.idleTimer = 1.1;
          }
        } else if (e.aiState === 'investigate' || e.aiState === 'search') {
          tx = e.lastSeenX ?? e.homeX;
          ty = e.lastSeenY ?? e.homeY;
          spd *= 0.78;
        } else if (e.aiState === 'return') {
          tx = e.homeX; ty = e.homeY; spd *= 0.65;
        } else if (e.aiState === 'retreat') {
          tx = e.x - (player.x - e.x);
          ty = e.y - (player.y - e.y);
          spd *= 0.85;
        } else {
          // chase or attack
          tx = player.x; ty = player.y;
        }

        const dx = tx - e.x;
        const dy = ty - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (e.type === 'leech' && isBlackout) spd *= 1.35;
        if (e.type === 'runner') {
          spd *= 1.0 + Math.max(0, Math.sin(elapsed * 8 + e.id)) * 0.35;
        }
        if (e.type === 'watcher') {
          e.alertCd = Math.max(0, (e.alertCd || 0) - dt);
          if (seesPlayer && dToPlayer < 320 && e.alertCd <= 0) {
            e.alertCd = 6.0;
            window.soundEngine.playWatcherAlert();
            noiseRings.push({ x: e.x, y: e.y, r: 10, maxR: 260, life: 0.75 });
            for (const other of enemies) {
              if (other !== e && Math.hypot(other.x - e.x, other.y - e.y) < 340) {
                other.aiState = 'chase';
                other.lastSeenX = player.x;
                other.lastSeenY = player.y;
                other.memoryTimer = 5.0;
              }
            }
          }
          if (dToPlayer < 210) spd = -spd * 0.45;
        }
        if (e.type === 'hunter' && !seesPlayer && footprints.length) {
          const clue = footprints[footprints.length - 1];
          if (Math.hypot(clue.x - e.x, clue.y - e.y) < 420) {
            e.aiState = 'investigate';
            e.lastSeenX = clue.x;
            e.lastSeenY = clue.y;
            e.memoryTimer = 3.5;
          }
        }
        if (e.type === 'mimic') {
          e.mimicCd = (e.mimicCd || 4.5) - dt;
          if (e.mimicCd <= 0 && dToPlayer < 460) {
            e.mimicCd = 5.5 + Math.random() * 2.5;
            window.soundEngine.playMimicPing();
            const fx = e.x + (Math.random() - 0.5) * 90;
            const fy = e.y + (Math.random() - 0.5) * 90;
            noiseRings.push({ x: fx, y: fy, r: 6, maxR: 120, life: 0.7 });
          }
        }
        if (e.type === 'dasher') {
          if (e.burnTimer > 0) spd *= 0.1;
          else spd *= 1.95;
        }
        if (e.type === 'spitter') {
          e.spitCd = (e.spitCd || 2.4) - dt;
          if (e.spitCd <= 0 && dToPlayer < 360 && los) {
            e.spitCd = 3.0;
            const pdx = player.x - e.x;
            const pdy = player.y - e.y;
            const pd = Math.hypot(pdx, pdy) || 1;
            bossProjectiles.push({
              x: e.x, y: e.y,
              vx: (pdx / pd) * 165, vy: (pdy / pd) * 165,
              life: 2.0, color: '#5eff8a', dmg: e.dmg,
            });
          }
        }
        if (e.slow > 0) spd *= 0.48;
        if (spd > 0) moveWithCollisions(e, (dx / dist) * spd * dt, (dy / dist) * spd * dt, true);

        // Enemies batter closed doors if pressed against one
        for (const d of doors) {
          if (!d.closed) continue;
          const dDist = Math.hypot(e.x - (d.wx + TILE / 2), e.y - (d.wy + TILE / 2));
          if (dDist < 54) {
            d.hp -= 16 * dt;
            if (d.hp <= 0) {
              d.closed = false;
              window.soundEngine.playDoor();
              addFloatingText(d.wx + TILE / 2, d.wy + 12, 'DOOR BREACHED', '#ff475e');
            }
          }
        }

        // Player contact damage
        if (dToPlayer < e.r + player.r && player.invuln <= 0) {
          player.hp -= e.dmg;
          player.invuln = 0.55;
          player.hurtSlow = 0.9;
          damageFlashAlpha = 0.72;
          cam.shake = Math.max(cam.shake, 9);
          window.soundEngine.playHurt();
          haptic(55);
          addFloatingText(player.x, player.y - 22, '-' + e.dmg, '#ff475e');
          if (player.hp <= 0) {
            handlePlayerFatalHit();
            return;
          }
        }
      }
    }

    // Lightweight enemy-to-enemy separation so hordes fan out organically
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.r + b.r + 2;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2) || 0.01;
          const push = (minDist - d) * 0.25;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          resolveTileCollision(a, true);
          resolveTileCollision(b, true);
        }
      }
    }

    // Blackout Stalker update
    if (stalker) {
      stalker.sonarTimer = Math.max(0, stalker.sonarTimer - dt);
      const dx = player.x - stalker.x;
      const dy = player.y - stalker.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Slightly slowed by direct flashlight beam
      let diff = Math.atan2(stalker.y - player.y, stalker.x - player.x) - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const lit = dist < beamRange && Math.abs(diff) < beamHalfAng && hasLineOfSight(player.x, player.y, stalker.x, stalker.y);
      const sSpd = stalker.speed * (lit ? 0.55 : (!player.lightOn ? 0.58 : player.crouching ? 0.72 : 1));
      moveWithCollisions(stalker, (dx / dist) * sSpd * dt, (dy / dist) * sSpd * dt, false);

      // Heartbeat intensity based on proximity
      const intensity = Math.max(0, Math.min(1, 1 - dist / 520));
      window.soundEngine.playHeartbeat(intensity);

      if (!player.hiding && dist < stalker.r + player.r && player.invuln <= 0) {
        player.hp -= 26;
        player.invuln = 0.9;
        player.hurtSlow = 1.2;
        damageFlashAlpha = 0.95;
        cam.shake = 16;
        window.soundEngine.playHurt();
        addFloatingText(player.x, player.y - 28, '-26 STALKER', '#ff1e3c');
        // Knock stalker back slightly so player can react
        moveWithCollisions(stalker, -(dx / dist) * 110, -(dy / dist) * 110, false);
        if (player.hp <= 0) {
          handlePlayerFatalHit();
          return;
        }
      }
    }

    // Ichor drops magnet + pickup
    const magnetR = 95 + (player.gear.bloodrush || 0) * 35;
    for (let i = ichorDrops.length - 1; i >= 0; i--) {
      const d = ichorDrops[i];
      d.phase += dt * 4;
      const dx = player.x - d.x;
      const dy = player.y - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < magnetR) {
        d.x += (dx / dist) * 290 * dt;
        d.y += (dy / dist) * 290 * dt;
      }
      if (dist < player.r + d.r + 6) {
        player.xp += d.val;
        window.soundEngine.playPickup(d.val >= 10);
        ichorDrops.splice(i, 1);
        if (liveTutorial && liveTutStage === 4) {
          liveTutPicked++;
          if (liveTutPicked >= 2) { advanceLiveTut(5); return; }
        } else if (player.xp >= player.xpNext) {
          player.xp -= player.xpNext;
          player.level++;
          player.xpNext = Math.round(player.xpNext * 1.38 + 10);
          openLevelUp();
          return;
        }
      }
    }

    // Periodic ambient medkit spawn in the ward
    medkitSpawnTimer -= dt;
    if (medkitSpawnTimer <= 0) {
      medkitSpawnTimer = 26;
      if (medkits.length < 3) {
        const mpos = findOpenSpawnNear(player.x, player.y, 260, 620);
        medkits.push({ x: mpos.x, y: mpos.y, r: 10, phase: Math.random() * Math.PI * 2 });
      }
    }

    // Medkit pickups (+20 HP)
    for (let i = medkits.length - 1; i >= 0; i--) {
      const m = medkits[i];
      m.phase += dt * 3.5;
      if (Math.hypot(player.x - m.x, player.y - m.y) < player.r + m.r + 8) {
        if (player.hp < player.maxHp) {
          runMedkits++;
          const healed = Math.min(20, player.maxHp - player.hp);
          player.hp = Math.min(player.maxHp, player.hp + 20);
          window.soundEngine.playHeal();
          addFloatingText(m.x, m.y - 16, `+${Math.ceil(healed)} HP`, '#5ef2a8');
          for (let j = 0; j < 10; j++) spawnParticle(m.x, m.y, '#5ef2a8', 3, 95, 0.45);
          medkits.splice(i, 1);
          if (liveTutorial && liveTutStage === 4) {
            liveTutPicked++;
            if (liveTutPicked >= 2) { advanceLiveTut(5); return; }
          }
        }
      }
    }

    // Battery cell pickups (+40% battery)
    for (let i = batteries.length - 1; i >= 0; i--) {
      const b = batteries[i];
      b.phase += dt * 4;
      if (Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r + 8) {
        if (player.battery < 98) {
          player.battery = Math.min(100, player.battery + 40);
          window.soundEngine.playPickup(true);
          addFloatingText(b.x, b.y - 16, '+40% BATTERY', '#fde047');
          batteries.splice(i, 1);
        }
      }
    }

    // Active Noise Decoys lure horrors with pulsing rings
    for (let i = floorDecoys.length - 1; i >= 0; i--) {
      const dc = floorDecoys[i];
      dc.life -= dt;
      dc.ping -= dt;
      if (dc.ping <= 0) {
        dc.ping = 0.8;
        noiseRings.push({ x: dc.x, y: dc.y, r: 8, maxR: 170, life: 0.6 });
      }
      if (dc.life <= 0) floorDecoys.splice(i, 1);
    }

    // Floor Shock Traps & dropped items update
    for (let i = floorTraps.length - 1; i >= 0; i--) {
      const tr = floorTraps[i];
      tr.life -= dt;
      if (tr.life <= 0) { floorTraps.splice(i, 1); continue; }
      for (const e of enemies) {
        if (Math.hypot(e.x - tr.x, e.y - tr.y) < 34) {
          damageEnemy(e, 75 * getDamageMult(), '#ff8a3d');
          e.stun = 2.2;
          window.soundEngine.playTaser();
          addFloatingText(tr.x, tr.y - 16, 'TRAP SPRUNG!', '#ff8a3d');
          floorTraps.splice(i, 1);
          break;
        }
      }
      if (boss && floorTraps[i] && Math.hypot(boss.x - tr.x, boss.y - tr.y) < boss.r + 28) {
        damageBoss(115 * getDamageMult(), 'trap', '#ff8a3d');
        window.soundEngine.playTaser();
        addFloatingText(boss.x, boss.y - 26, 'BOSS TRAPPED!', '#ff8a3d');
        floorTraps.splice(i, 1);
      }
    }
    for (let i = floorItems.length - 1; i >= 0; i--) {
      const fi = floorItems[i];
      fi.phase += dt * 4;
      if (Math.hypot(player.x - fi.x, player.y - fi.y) < player.r + 18) {
        if (meta.addInventoryItem(fi.id, 1)) {
          window.soundEngine.playPickup(false);
          addFloatingText(fi.x, fi.y - 14, `+1 ${meta.INV_ITEMS[fi.id].name}`, '#7df5d2');
          floorItems.splice(i, 1);
        }
      }
    }

    // Collectible Secret Lore Note pickup
    if (lorePickup && !lorePickup.collected && Math.hypot(player.x - lorePickup.x, player.y - lorePickup.y) < player.r + 18) {
      lorePickup.collected = true;
      const note = meta.unlockNextLore();
      window.soundEngine.playLevelUp();
      addFloatingText(lorePickup.x, lorePickup.y - 22, note ? `📄 ${note.title} (+12 CR)` : 'LORE COLLECTED', '#f7c86a');
    }

    // Particles / effects cleanup
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const f = floatingTexts[i];
      f.life -= dt;
      f.y -= 32 * dt;
      if (f.life <= 0) floatingTexts.splice(i, 1);
    }
    for (let i = lightningArcs.length - 1; i >= 0; i--) {
      lightningArcs[i].life -= dt;
      if (lightningArcs[i].life <= 0) lightningArcs.splice(i, 1);
    }
    for (let i = strobeFlashes.length - 1; i >= 0; i--) {
      strobeFlashes[i].life -= dt;
      if (strobeFlashes[i].life <= 0) strobeFlashes.splice(i, 1);
    }

    updateHUD();
  }

  function updateHUD() {
    hpBar.style.width = Math.max(0, (player.hp / player.maxHp) * 100) + '%';
    hpText.textContent = `${Math.max(0, Math.ceil(player.hp))} / ${player.maxHp}`;
    if (stamBar) stamBar.style.width = Math.max(0, ((player.stamina ?? 100) / (player.maxStamina || 100)) * 100) + '%';
    if (battBar) {
      const bPct = Math.max(0, Math.min(100, player.battery ?? 100));
      battBar.style.width = `${bPct}%`;
      battBar.className = 'bar-fill batt-fill' + (!player.lightOn ? ' off' : bPct <= 25 ? ' low' : '');
    }
    if (battText) {
      const btLabel = BEAM_TYPES[beamTypeIdx].label;
      battText.textContent = player.lightOn
        ? `🔋 ${Math.ceil(player.battery ?? 100)}% · ${btLabel}`
        : `OFF · RECHARGING ${Math.ceil(player.battery ?? 100)}%`;
    }
    if (statusText) {
      const hpRatio = player.hp / player.maxHp;
      statusText.textContent = hpRatio <= 0.3
        ? 'CRITICAL'
        : player.hurtSlow > 0
          ? 'INJURED'
          : player.exhausted
            ? 'EXHAUSTED'
            : player.sprinting
              ? 'SPRINTING'
              : player.crouching
                ? 'STEALTH'
                : 'WALKING';
    }
    xpBar.style.width = Math.min(100, (player.xp / player.xpNext) * 100) + '%';
    levelText.textContent = player.level;
    clockText.textContent = formatClock(elapsed);
    const locInfo = LOCATIONS[currentLocation] || LOCATIONS.hospital;
    const seedTag = currentSeed ? ` · ${currentSeed}` : '';
    shiftLabel.textContent = currentMode === 'ENDLESS'
      ? `${locInfo.short} · ENDLESS${seedTag}`
      : currentMode === 'HARDCORE'
        ? `${locInfo.short} · HARDCORE${seedTag}`
        : `${locInfo.short} · ${stdDifficulty}${seedTag}`;
    killsText.textContent = kills;
    corruptionText.textContent = Math.round(player.corruption) + '%';
    sonarText.textContent = player.sonarCd <= 0 ? 'READY' : player.sonarCd.toFixed(1) + 's';
    sonarText.style.color = player.sonarCd <= 0 ? '#7df5d2' : '#7c918e';
    powerText.textContent = isBlackout ? `OFF (${Math.ceil(blackoutTimer)}s)` : 'ONLINE';
    powerText.className = isBlackout ? 'power-off' : 'power-on';
    alertBanner.classList.toggle('hidden', !isBlackout);
    if (boss) {
      bossBarWrap.classList.remove('hidden');
      bossNameText.textContent = boss.name;
      bossHpBar.style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + '%';
      if (bossPhaseBadge) {
        bossPhaseBadge.textContent = `PHASE ${boss.phase}`;
        bossPhaseBadge.className = 'boss-phase-badge' + (boss.phase === 3 ? ' p3' : boss.phase === 2 ? ' p2' : '');
      }
      if (bossWeakText) {
        if (boss.weaknessFound) {
          bossWeakText.textContent = `WEAKNESS: ${boss.weakLabel} (2.2× DMG)`;
          bossWeakText.classList.add('revealed');
        } else {
          bossWeakText.textContent = 'WEAKNESS: ???  (TRY FLASHLIGHT, TASER, SONAR, TRAPS, BREAKERS)';
          bossWeakText.classList.remove('revealed');
        }
      }
    } else {
      bossBarWrap.classList.add('hidden');
    }
    corruptionVignette.style.opacity = (player.corruption / 100) * 0.72 + (isBlackout ? 0.25 : 0);

    // Update mobile touch action buttons
    if (touchActive) {
      if (player.sonarCd <= 0) {
        touchSonarBtn.textContent = 'SONAR';
        touchSonarBtn.className = 'touch-btn sonar-btn ready';
      } else {
        touchSonarBtn.textContent = player.sonarCd.toFixed(1) + 's';
        touchSonarBtn.className = 'touch-btn sonar-btn cooling';
      }

      let nearBreaker = false;
      if (isBlackout && activeBreakerIdx >= 0) {
        const b = breakers[activeBreakerIdx];
        if (Math.hypot(player.x - b.wx, player.y - b.wy) < 88) nearBreaker = true;
      }
      let nearDoor = null;
      let bestDist = 78;
      for (const d of doors) {
        const dist = Math.hypot(player.x - (d.wx + TILE / 2), player.y - (d.wy + TILE / 2));
        if (dist < bestDist) {
          bestDist = dist;
          nearDoor = d;
        }
      }
      let nearCrate = supplyCrate && !supplyCrate.opened && Math.hypot(player.x - supplyCrate.x, player.y - supplyCrate.y) < 76;
      let nearLocker = hideLockers.some((lk) => Math.hypot(player.x - lk.x, player.y - lk.y) < 68);
      let nearGen = generators.some((g) => Math.hypot(player.x - g.x, player.y - g.y) < 82);
      let nearCctv = cctvConsoles.some((c) => Math.hypot(player.x - c.x, player.y - c.y) < 78);
      let nearBreak = breakables.some((b) => !b.broken && Math.hypot(player.x - b.x, player.y - b.y) < 72);
      let nearExit = escapeExit && Math.hypot(player.x - escapeExit.x, player.y - escapeExit.y) < 82;
      if (player.hiding) {
        touchInteractBtn.textContent = 'EXIT';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearBreaker) {
        touchInteractBtn.textContent = 'BREAKER';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearExit) {
        touchInteractBtn.textContent = escapeExit.unlocked ? 'EXTRACT' : 'SEALED';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearGen) {
        touchInteractBtn.textContent = 'GEN';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearCctv) {
        touchInteractBtn.textContent = 'CCTV';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearLocker) {
        touchInteractBtn.textContent = 'HIDE';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearBreak) {
        touchInteractBtn.textContent = 'BREAK';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearCrate) {
        touchInteractBtn.textContent = 'CRATE';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else if (nearDoor) {
        touchInteractBtn.textContent = nearDoor.locked ? 'UNLOCK' : nearDoor.closed ? 'OPEN' : 'SEAL';
        touchInteractBtn.className = 'touch-btn interact-btn active';
      } else {
        touchInteractBtn.textContent = 'USE';
        touchInteractBtn.className = 'touch-btn interact-btn dim';
      }
    }
  }

  // Rendering
  function triggerPsychEvent() {
    // Context-aware: check if real danger is nearby (never damages player directly!)
    let nearestDist = 9999;
    let nearestPan = 0;
    for (const e of enemies) {
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < nearestDist) { nearestDist = d; nearestPan = Math.max(-1, Math.min(1, (e.x - player.x) / 360)); }
    }
    if (stalker) {
      const sd = Math.hypot(stalker.x - player.x, stalker.y - player.y);
      if (sd < nearestDist) { nearestDist = sd; nearestPan = Math.max(-1, Math.min(1, (stalker.x - player.x) / 360)); }
    }

    if (nearestDist < 340 && Math.random() < 0.45) {
      // Danger-indicating warning cue (helps attentive players!)
      if (window.soundEngine.playMetalImpact) window.soundEngine.playMetalImpact(nearestPan);
      distortionTimer = 0.35;
      addFloatingText(player.x, player.y - 42, '…CLOSE. BEHIND THE WALL.', '#ff6b81');
      return;
    }

    const roll = Math.random();
    if (roll < 0.16 && player.lightOn && player.battery > 10) {
      // 1. Lights suddenly dip off briefly (restores automatically!)
      player.lightOn = false;
      lightDipTimer = 0.72;
      if (window.soundEngine.playClick) window.soundEngine.playClick();
      addFloatingText(player.x, player.y - 40, '…LIGHT FAILURE', '#9bb0ad');
    } else if (roll < 0.32) {
      // 2. Distant shadow silhouette at outer vision edge
      const ang = player.angle + Math.PI + (Math.random() - 0.5) * 1.4;
      psychSilhouette = {
        x: player.x + Math.cos(ang) * 260,
        y: player.y + Math.sin(ang) * 260,
        life: 1.9,
      };
      if (window.soundEngine.playDistantEvent) window.soundEngine.playDistantEvent();
    } else if (roll < 0.48) {
      // 3. Unexplained footsteps panning behind you
      const pan = (Math.random() - 0.5) * 1.6;
      if (window.soundEngine.playFootstep) window.soundEngine.playFootstep(pan, 0.72);
      setTimeout(() => { if (window.soundEngine.playFootstep) window.soundEngine.playFootstep(pan * 0.7, 0.55); }, 320);
      addFloatingText(player.x, player.y - 40, '…FOOTSTEPS?', '#9bb0ad');
    } else if (roll < 0.62) {
      // 4. Nearby crate/prop subtly shifts
      const target = breakables.find((b) => !b.broken && Math.hypot(b.x - player.x, b.y - player.y) < 380);
      if (target) {
        target.hitFlash = 0.2;
        target.x += (Math.random() - 0.5) * 10;
        target.y += (Math.random() - 0.5) * 10;
        if (window.soundEngine.playDoor) window.soundEngine.playDoor();
        addFloatingText(target.x, target.y - 18, '…IT MOVED', '#f7c86a');
      }
    } else if (roll < 0.76) {
      // 5. Brief radio interference
      distortionTimer = 0.65;
      if (window.soundEngine.playAudioTape) window.soundEngine.playAudioTape();
      addFloatingText(player.x, player.y - 42, '…114.2 MHz INTERFERENCE', '#38bdf8');
    } else if (roll < 0.88) {
      // 6. Strange whisper voice
      if (window.soundEngine.playWhisper) window.soundEngine.playWhisper((Math.random() - 0.5) * 1.6);
      const lines = ['…turn around', '…not alone', '…keep it shut', '…subject k-26'];
      addFloatingText(player.x, player.y - 42, lines[Math.floor(Math.random() * lines.length)], 'rgba(226, 232, 240, 0.82)');
    } else {
      // 7. False visual shadow dart across peripheral vision
      const fromLeft = Math.random() < 0.5;
      falseDart = {
        x: fromLeft ? -40 : width + 40,
        y: height * (0.25 + Math.random() * 0.5),
        vx: fromLeft ? 1500 : -1500,
        vy: (Math.random() - 0.5) * 160,
        life: 0.42,
      };
    }
  }

  function render() {
    const effShake = shakeEnabled ? cam.shake : 0;
    const breathX = Math.sin(elapsed * 0.72) * 1.4;
    const breathY = Math.cos(elapsed * 0.58) * 1.1;
    const sx = (Math.random() - 0.5) * effShake + breathX;
    const sy = (Math.random() - 0.5) * effShake + breathY;
    const ox = -cam.x + sx;
    const oy = -cam.y + sy;

    ctx.fillStyle = '#070a0d';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(ox, oy);

    // 1. Floor tiles & 2.5D Extruded 3D Walls (Unique Biome per Explorable Location!)
    const loc = LOCATIONS[currentLocation] || LOCATIONS.hospital;
    const biome = currentMode === 'HARDCORE' && currentLocation === 'hospital'
      ? { wall: '#1a0d11', wallTop: '#321820', wallFace: '#12080b', f1: '#140c0f', f2: '#170f12', water: 'rgba(130, 22, 42, 0.36)' }
      : loc;

    const startX = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const endX = Math.min(MAP_W - 1, Math.ceil((cam.x + width) / TILE) + 1);
    const startY = Math.max(0, Math.floor(cam.y / TILE) - 1);
    const endY = Math.min(MAP_H - 1, Math.ceil((cam.y + height) / TILE) + 1);

    // First pass: floor tiles + soft cast shadows south of walls
    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        if (currentMap[y][x] === '#') continue;
        const tx = x * TILE;
        const ty = y * TILE;
        ctx.fillStyle = (x + y) % 2 === 0 ? biome.f1 : biome.f2;
        ctx.fillRect(tx, ty, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.strokeRect(tx, ty, TILE, TILE);
        // Subtle 2.5D wall drop shadow onto floor directly below a wall
        if (y > 0 && currentMap[y - 1][x] === '#') {
          const sh = ctx.createLinearGradient(0, ty, 0, ty + 20);
          sh.addColorStop(0, 'rgba(0,0,0,0.58)');
          sh.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sh;
          ctx.fillRect(tx, ty, TILE, 20);
        }
      }
    }

    // Second pass: 2.5D extruded wall blocks (roof cap + front vertical face + bevel)
    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        if (currentMap[y][x] !== '#') continue;
        const tx = x * TILE;
        const ty = y * TILE;
        const hasFloorBelow = y + 1 < MAP_H && currentMap[y + 1][x] !== '#';
        const faceH = hasFloorBelow ? 18 : 6;
        // Raised roof cap
        ctx.fillStyle = biome.wallTop;
        ctx.fillRect(tx, ty - 6, TILE, TILE - faceH + 6);
        // Top rim highlight bevel
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(tx, ty - 6, TILE, 3);
        // Front vertical shaded 3D face
        ctx.fillStyle = biome.wallFace;
        ctx.fillRect(tx, ty + TILE - faceH, TILE, faceH);
        if (hasFloorBelow) {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(tx, ty + TILE - faceH, TILE, 2);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tx, ty - 6, TILE, TILE + 6);
      }
    }

    // 2. Flooded puddles
    for (const w of waters) {
      ctx.fillStyle = biome.water;
      ctx.fillRect(w.wx, w.wy, TILE, TILE);
      const rip = (Math.sin(elapsed * 2.2 + w.phase) + 1) * 0.5;
      ctx.strokeStyle = `rgba(120, 210, 225, ${0.08 + rip * 0.1})`;
      ctx.beginPath();
      ctx.arc(w.wx + TILE / 2, w.wy + TILE / 2, 10 + rip * 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Ichor decals
    for (const d of decals) {
      ctx.fillStyle = `rgba(75, 22, 110, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Doors (locked doors show crimson security lock; temp-barricaded show amber countdown bar)
    for (const d of doors) {
      ctx.fillStyle = d.locked ? '#4b1622' : d.tempLockTimer > 0 ? '#5c4116' : d.closed ? '#5e3c2c' : 'rgba(94, 60, 44, 0.35)';
      ctx.fillRect(d.wx + 6, d.wy + 20, TILE - 12, d.closed ? 24 : 8);
      if (d.closed) {
        ctx.strokeStyle = d.locked ? '#ff475e' : d.tempLockTimer > 0 ? '#f7c86a' : '#d4a373';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.wx + 6, d.wy + 20, TILE - 12, 24);
        if (d.locked) {
          ctx.fillStyle = '#ff475e';
          ctx.fillRect(d.wx + TILE / 2 - 4, d.wy + 28, 8, 8);
        } else if (d.tempLockTimer > 0) {
          ctx.fillStyle = '#f7c86a';
          ctx.fillRect(d.wx + 8, d.wy + 15, ((TILE - 16) * d.tempLockTimer) / 10, 3);
        }
      }
    }

    // 4c. Hiding Lockers & Cupboards
    for (const lk of hideLockers) {
      ctx.fillStyle = '#1e2c33';
      ctx.fillRect(lk.x - 13, lk.y - 16, 26, 32);
      ctx.strokeStyle = '#7df5d2';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lk.x - 13, lk.y - 16, 26, 32);
      ctx.fillStyle = '#0d1518';
      ctx.fillRect(lk.x - 7, lk.y - 9, 14, 3);
      ctx.fillRect(lk.x - 7, lk.y - 3, 14, 3);
      ctx.fillStyle = '#f7c86a';
      ctx.fillRect(lk.x + 6, lk.y + 4, 3, 5);
    }

    // 4d. Backup Generator
    for (const g of generators) {
      const pulse = g.runningTimer > 0 ? (Math.sin(elapsed * 22) + 1) * 0.5 : 0;
      ctx.fillStyle = g.runningTimer > 0 ? '#3d3314' : '#262b30';
      ctx.fillRect(g.x - 18, g.y - 14, 36, 28);
      ctx.strokeStyle = g.cooldown > 0 ? '#64748b' : '#f7c86a';
      ctx.lineWidth = 2;
      ctx.strokeRect(g.x - 18, g.y - 14, 36, 28);
      ctx.fillStyle = g.runningTimer > 0 ? `rgba(247, 200, 106, ${0.65 + pulse * 0.35})` : (g.cooldown > 0 ? '#475569' : '#f7c86a');
      ctx.fillRect(g.x - 6, g.y - 5, 12, 10);
    }

    // 4e. CCTV / Security Computers
    for (const cc of cctvConsoles) {
      ctx.fillStyle = '#12202b';
      ctx.fillRect(cc.x - 13, cc.y - 11, 26, 22);
      ctx.strokeStyle = cc.cooldown > 0 ? '#475569' : '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(cc.x - 13, cc.y - 11, 26, 22);
      ctx.fillStyle = cc.cooldown > 0 ? '#334155' : (cctvTimer > 0 ? '#7df5d2' : '#38bdf8');
      ctx.fillRect(cc.x - 8, cc.y - 6, 16, 9);
    }

    // 4f. Breakable Crates & Lab Cases
    for (const br of breakables) {
      if (br.broken) continue;
      ctx.fillStyle = br.hitFlash > 0 ? '#fff' : '#4a3525';
      ctx.fillRect(br.x - 12, br.y - 12, 24, 24);
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(br.x - 12, br.y - 12, 24, 24);
      ctx.beginPath();
      ctx.moveTo(br.x - 10, br.y - 10); ctx.lineTo(br.x + 10, br.y + 10);
      ctx.moveTo(br.x + 10, br.y - 10); ctx.lineTo(br.x - 10, br.y + 10);
      ctx.stroke();
    }

    // 4b. Escape Route Extraction Hatch
    if (escapeExit) {
      const pulse = (Math.sin(elapsed * 4.5) + 1) * 0.5;
      ctx.fillStyle = escapeExit.unlocked ? 'rgba(125, 245, 210, 0.22)' : 'rgba(255, 159, 67, 0.14)';
      ctx.beginPath();
      ctx.arc(escapeExit.x, escapeExit.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = escapeExit.unlocked ? '#7df5d2' : '#ff9f43';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.beginPath();
      ctx.arc(escapeExit.x, escapeExit.y, 22 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = escapeExit.unlocked ? '#7df5d2' : '#ff9f43';
      ctx.font = '900 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(escapeExit.unlocked ? 'EXIT [E]' : 'SEALED', escapeExit.x, escapeExit.y + 3);
      ctx.textAlign = 'left';
    }

    // 5. Breaker Boxes
    for (const b of breakers) {
      ctx.fillStyle = b.active ? '#f7c86a' : '#2b3438';
      ctx.fillRect(b.wx - 14, b.wy - 14, 28, 28);
      ctx.strokeStyle = b.active ? '#fff' : '#4a5a61';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.wx - 14, b.wy - 14, 28, 28);
    }

    // 5b. Secret Supply Crate
    if (supplyCrate && !supplyCrate.opened) {
      const pulse = (Math.sin(elapsed * 4.5) + 1) * 0.5;
      ctx.fillStyle = '#16383e';
      ctx.fillRect(supplyCrate.x - 14, supplyCrate.y - 12, 28, 24);
      ctx.strokeStyle = `rgba(125, 245, 210, ${0.6 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(supplyCrate.x - 14, supplyCrate.y - 12, 28, 24);
      ctx.fillStyle = '#f7c86a';
      ctx.fillRect(supplyCrate.x - 5, supplyCrate.y - 3, 10, 6);
    }

    // 5c. Secret Lore Note pickup
    if (lorePickup && !lorePickup.collected) {
      const bob = Math.sin(elapsed * 4) * 2.5;
      ctx.fillStyle = '#fff3cf';
      ctx.fillRect(lorePickup.x - 7, lorePickup.y - 9 + bob, 14, 18);
      ctx.strokeStyle = '#f7c86a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lorePickup.x - 7, lorePickup.y - 9 + bob, 14, 18);
      ctx.fillStyle = '#3a2d18';
      ctx.fillRect(lorePickup.x - 4, lorePickup.y - 4 + bob, 8, 2);
      ctx.fillRect(lorePickup.x - 4, lorePickup.y + bob, 8, 2);
    }

    // 5d. Enemy Spawn Zones (subtle pulsing danger rings)
    for (const sz of spawnZones) {
      const pulse = 0.4 + Math.sin(elapsed * 3.2) * 0.2;
      ctx.strokeStyle = loc.accent;
      ctx.globalAlpha = 0.16 * pulse;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(sz.x, sz.y, sz.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 5e. Environmental Storytelling Props (theme matched per location)
    for (const pr of envProps) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);
      if (loc.propTheme === 'hospital') {
        ctx.fillStyle = 'rgba(190, 210, 215, 0.12)';
        ctx.fillRect(-16, -8, 32, 16);
        ctx.fillStyle = 'rgba(255, 65, 85, 0.22)';
        ctx.fillRect(-3, -6, 6, 12);
        ctx.fillRect(-6, -3, 12, 6);
      } else if (loc.propTheme === 'lab') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
        ctx.fill();
      } else if (loc.propTheme === 'forest') {
        ctx.fillStyle = 'rgba(42, 85, 48, 0.30)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.18)';
        ctx.stroke();
      } else if (loc.propTheme === 'chamber') {
        ctx.strokeStyle = 'rgba(255, 59, 107, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
        ctx.stroke();
      } else {
        // bunker / tunnels industrial crate/grate
        ctx.fillStyle = 'rgba(180, 160, 120, 0.14)';
        ctx.fillRect(-13, -10, 26, 20);
        ctx.strokeStyle = 'rgba(255, 195, 90, 0.18)';
        ctx.strokeRect(-13, -10, 26, 20);
      }
      ctx.restore();
    }

    // 5f. Secret Breachable Passage markers
    for (const sw of secretWalls) {
      if (sw.breached) continue;
      const p = (Math.sin(elapsed * 5) + 1) * 0.5;
      ctx.strokeStyle = loc.accent;
      ctx.globalAlpha = 0.35 + p * 0.4;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(sw.x * TILE + 6, sw.y * TILE + 4, TILE - 12, TILE - 8);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 5g. Interactive Puzzle Terminals
    for (const tm of envTerminals) {
      ctx.fillStyle = tm.active ? loc.accent : '#1e293b';
      ctx.fillRect(tm.x - 12, tm.y - 12, 24, 24);
      ctx.strokeStyle = tm.active ? '#fff' : loc.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(tm.x - 12, tm.y - 12, 24, 24);
      ctx.fillStyle = tm.active ? '#071014' : loc.accent;
      ctx.fillRect(tm.x - 5, tm.y - 3, 10, 6);
    }

    // 5h. Hidden Loot Caches & Puzzle Vault
    for (const hl of hiddenLoot) {
      if (hl.opened) continue;
      const pulse = (Math.sin(elapsed * 4.5) + 1) * 0.5;
      ctx.fillStyle = hl.isVault ? (hl.locked ? '#2a1520' : '#1b3a34') : '#1c2c34';
      ctx.fillRect(hl.x - 14, hl.y - 12, 28, 24);
      ctx.strokeStyle = hl.locked ? '#ff9f43' : (hl.isVault ? '#f7c86a' : loc.accent);
      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.lineWidth = 2;
      ctx.strokeRect(hl.x - 14, hl.y - 12, 28, 24);
      ctx.globalAlpha = 1;
      ctx.fillStyle = hl.locked ? '#ff9f43' : '#f7c86a';
      ctx.fillRect(hl.x - 4, hl.y - 4, 8, 8);
    }

    // Ambient location-matched drifting particles (lightweight, dt-consistent)
    ctx.fillStyle = loc.particleColor;
    for (const sp of spores) {
      sp.x = (sp.x + sp.vx * lastDt + MAP_W * TILE) % (MAP_W * TILE);
      sp.y = (sp.y + sp.vy * lastDt + MAP_H * TILE) % (MAP_H * TILE);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Visual Atmosphere V2: drifting dust motes (dt-consistent!) + blackout pulsing red wall alarms
    for (const dm of dustMotes) {
      dm.x = (dm.x + dm.vx * lastDt + MAP_W * TILE) % (MAP_W * TILE);
      dm.y = (dm.y + dm.vy * lastDt + MAP_H * TILE) % (MAP_H * TILE);
      ctx.fillStyle = `rgba(220, 240, 238, ${dm.a * 0.35})`;
      ctx.beginPath();
      ctx.arc(dm.x, dm.y, dm.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isBlackout) {
      const alarmPulse = (Math.sin(elapsed * 7) + 1) * 0.5;
      for (const s of sconces) {
        ctx.fillStyle = `rgba(255, 35, 65, ${0.14 + alarmPulse * 0.28})`;
        ctx.beginPath();
        ctx.arc(s.wx, s.wy, 28 + alarmPulse * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Salt Circle Ward
    if (player && player.gear.salt) {
      const rad = 74 + player.gear.salt * 18;
      ctx.strokeStyle = 'rgba(210, 245, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(player.x, player.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 7. Warning Beacons
    for (const b of beacons) {
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
      ctx.fill();
      if (!isBlackout) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, b.range);
        grad.addColorStop(0, 'rgba(255, 165, 65, 0.42)');
        grad.addColorStop(1, 'rgba(255, 165, 65, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, b.range, -0.55, 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. Ichor drops
    for (const d of ichorDrops) {
      const bob = Math.sin(d.phase) * 2;
      ctx.fillStyle = d.val >= 10 ? '#c47dff' : '#8a5cff';
      ctx.beginPath();
      ctx.arc(d.x, d.y + bob, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8b. Medkit pickups
    for (const m of medkits) {
      const bob = Math.sin(m.phase) * 2;
      ctx.fillStyle = '#edf7f2';
      ctx.fillRect(m.x - 9, m.y - 8 + bob, 18, 16);
      ctx.strokeStyle = '#5ef2a8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m.x - 9, m.y - 8 + bob, 18, 16);
      ctx.fillStyle = '#ff3b57';
      ctx.fillRect(m.x - 2, m.y - 5 + bob, 4, 10);
      ctx.fillRect(m.x - 5, m.y - 2 + bob, 10, 4);
    }

    // 8c. Battery cell pickups
    for (const b of batteries) {
      const bob = Math.sin(b.phase) * 2;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(b.x - 6, b.y - 8 + bob, 12, 16);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(b.x - 3, b.y - 11 + bob, 6, 3);
      ctx.fillStyle = '#111827';
      ctx.fillRect(b.x - 4, b.y - 3 + bob, 8, 6);
    }

    // 8d. Floor Shock Traps & dropped items
    for (const tr of floorTraps) {
      ctx.strokeStyle = '#ff8a3d';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff3b57';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    for (const fi of floorItems) {
      const def = meta.INV_ITEMS[fi.id];
      if (!def) continue;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(def.icon, fi.x, fi.y + Math.sin(fi.phase) * 2);
    }

    // 9. Enemies + 2.5D grounded shadows, layered silhouettes & health bars
    for (const e of enemies) {
      // Grounded drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.72, e.r * 0.95, e.r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered horror silhouette by type
      const baseCol = e.hitFlash > 0 ? '#ffffff' : e.color;
      if (e.type === 'crawler') {
        // Splayed limbs
        ctx.strokeStyle = e.hitFlash > 0 ? '#fff' : '#4d6355';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(e.x - e.r - 4, e.y - 5); ctx.lineTo(e.x + e.r + 4, e.y + 5);
        ctx.moveTo(e.x - e.r - 4, e.y + 5); ctx.lineTo(e.x + e.r + 4, e.y - 5);
        ctx.stroke();
      } else if (e.type === 'mannequin') {
        // Broad stiff mannequin shoulders
        ctx.fillStyle = e.hitFlash > 0 ? '#fff' : '#9c9284';
        ctx.fillRect(e.x - e.r - 3, e.y - 6, (e.r + 3) * 2, 12);
      } else if (e.type === 'leech') {
        ctx.strokeStyle = 'rgba(176, 93, 255, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'dasher') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x - 4, e.y, e.r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'watcher') {
        const wp = (Math.sin(elapsed * 6 + e.id) + 1) * 0.5;
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.35 + wp * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y - 2, e.r + 5 + wp * 4, 0, Math.PI * 2); ctx.stroke();
      } else if (e.type === 'runner') {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(e.x - e.r - 6, e.y); ctx.lineTo(e.x - 2, e.y); ctx.stroke();
      } else if (e.type === 'hunter') {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y - 2, e.r + 3, 0, Math.PI * 2); ctx.stroke();
      } else if (e.type === 'mimic') {
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(e.x, e.y - 2, e.r + 4, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Main raised body (shifted slightly up for 2.5D depth)
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 2, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(e.x - e.r * 0.28, e.y - 2 - e.r * 0.28, e.r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eyes
      ctx.fillStyle = e.burnTimer > 0 ? '#ffe066' : e.type === 'spitter' ? '#aaff66' : '#ff3d5a';
      ctx.fillRect(e.x - 5, e.y - 5, 3, 3);
      ctx.fillRect(e.x + 2, e.y - 5, 3, 3);

      // Health bar above enemy
      const bw = Math.max(22, e.r * 2);
      const bh = 3.5;
      const bx = e.x - bw / 2;
      const by = e.y - e.r - 11;
      const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = hpRatio > 0.55 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ff475e';
      ctx.fillRect(bx, by, bw * hpRatio, bh);
    }

    // 10. Stalker & Boss Horrors (2.5D shadows + rotating energy aura)
    if (stalker) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.beginPath();
      ctx.ellipse(stalker.x, stalker.y + stalker.r * 0.72, stalker.r * 1.1, stalker.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      const sPulse = (Math.sin(elapsed * 10) + 1) * 0.5;
      ctx.strokeStyle = `rgba(255, 30, 60, ${0.4 + sPulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(stalker.x, stalker.y - 4, stalker.r + 5 + sPulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#09090d';
      ctx.beginPath();
      ctx.arc(stalker.x, stalker.y - 4, stalker.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff1e3c';
      ctx.fillRect(stalker.x - 9, stalker.y - 8, 6, 3);
      ctx.fillRect(stalker.x + 3, stalker.y - 8, 6, 3);
    }

    // Boss environmental hazards
    for (const h of bossHazards) {
      if (h.kind === 'ring') {
        ctx.strokeStyle = h.color;
        ctx.globalAlpha = Math.max(0.15, 1 - h.r / h.maxR);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (h.kind === 'fire') {
        const pulse = 0.72 + Math.sin(elapsed * 9) * 0.14;
        ctx.fillStyle = `rgba(255, 110, 30, ${0.28 * pulse})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.kind === 'electric') {
        const pulse = 0.68 + Math.sin(elapsed * 16) * 0.25;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.24 * pulse})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7df5d2';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.kind === 'bomb') {
        const p = Math.max(0, 1 - h.fuse / h.maxFuse);
        ctx.fillStyle = `rgba(255, 46, 99, ${0.14 + p * 0.28})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r * p, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff3b6b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (boss) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.beginPath();
      ctx.ellipse(boss.x, boss.y + boss.r * 0.75, boss.r * 1.15, boss.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(boss.x, boss.y - 4);
      ctx.rotate(elapsed * (1.8 + boss.phase * 0.7));
      ctx.strokeStyle = boss.chargeWindup > 0 ? '#fff' : boss.vulnerableTimer > 0 ? '#7df5d2' : boss.color;
      ctx.lineWidth = boss.phase === 3 ? 4 : 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, boss.r + 9 + (boss.chargeWindup > 0 ? Math.sin(elapsed * 26) * 5 : 0), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.fillStyle = boss.hitFlash > 0 ? '#fff' : boss.weakFlash > 0 ? '#7df5d2' : boss.color;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y - 4, boss.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = boss.phase === 3 ? '#ff3b6b' : '#140b0e';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = boss.phase === 3 ? '#ffd166' : '#fff';
      ctx.fillRect(boss.x - 8, boss.y - 9, 5, 4);
      ctx.fillRect(boss.x + 3, boss.y - 9, 5, 4);
    }

    for (const pr of bossProjectiles) {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mimic fake breaker
    if (isBlackout && mimicBreaker) {
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(mimicBreaker.x - 13, mimicBreaker.y - 13, 26, 26);
      ctx.strokeStyle = '#ff6b81';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mimicBreaker.x - 13, mimicBreaker.y - 13, 26, 26);
    }

    // Water splash noise rings
    for (const nr of noiseRings) {
      ctx.strokeStyle = `rgba(110, 225, 255, ${Math.max(0, nr.life)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(nr.x, nr.y, nr.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 11. Player & Mutations
    if (player) {
      // Ribcage Halo spikes
      if (player.gear.spikes) {
        const count = 2 + player.gear.spikes;
        const orbitR = 46 + player.gear.spikes * 4;
        ctx.fillStyle = '#ffe5ea';
        for (let i = 0; i < count; i++) {
          const a = player.spikeAngle + (i * Math.PI * 2) / count;
          const px = player.x + Math.cos(a) * orbitR;
          const py = player.y + Math.sin(a) * orbitR;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Equipped Skin character render
      const skin = meta.getSkin();
      const hurtFlash = player.invuln > 0 && Math.floor(elapsed * 20) % 2 === 0;
      meta.drawCharacter(ctx, player.x, player.y, player.r, player.angle, skin, elapsed, hurtFlash);

      // Subtle raycasted tinted flashlight beam glow in world space (cached for darkness cutout!)
      const beamLv = player.gear.beam || 1;
      const btDraw = BEAM_TYPES[beamTypeIdx];
      if (player.lightOn && player.battery > 0 && flickerMult > 0) {
        const beamRange = (255 + beamLv * 38) * btDraw.rangeMult * (isBlackout ? 0.85 : 1) * flickerMult;
        const beamHalfAng = (0.34 + beamLv * 0.05) * btDraw.widthMult;
        cachedBeamPts = castLightPolygon(player.x, player.y, player.angle, beamHalfAng, beamRange, gfx.rays);
        const tGrad = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, beamRange);
        tGrad.addColorStop(0, skin.beam);
        tGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y);
        for (const pt of cachedBeamPts) ctx.lineTo(pt.x, pt.y);
        ctx.closePath();
        ctx.fill();
      } else {
        cachedBeamPts = null;
      }

      // Floating Third Eye mutation
      if (player.gear.eye) {
        const ex = player.x + Math.cos(elapsed * 2.5) * 24;
        const ey = player.y + Math.sin(elapsed * 2.5) * 24 - 12;
        ctx.fillStyle = '#ff477e';
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(ex, ey, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 12. Particles, arcs & strobe cones
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const a of lightningArcs) {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = Math.max(0, a.life / 0.16);
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo((a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 18, (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 18);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const s of strobeFlashes) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = `rgba(255, 255, 255, ${s.life * 2.2})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s.range, -s.halfAng, s.halfAng);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 13. DYNAMIC DARKNESS MASK
    renderLighting(ox, oy);

    // 14. Post-Darkness Diegetic Overlays (Sonar rings, tagged silhouettes, Breaker marker, floating text)
    ctx.save();
    ctx.translate(ox, oy);

    for (const w of sonarWaves) {
      const alpha = Math.max(0, 1 - w.r / w.maxR);
      ctx.strokeStyle = w.isMutation ? `rgba(186, 104, 255, ${alpha * 0.9})` : `rgba(125, 245, 210, ${alpha * 0.9})`;
      ctx.lineWidth = w.isMutation ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sonar-tagged enemy silhouettes visible through darkness & walls
    for (const e of enemies) {
      if (e.sonarTimer > 0) {
        const a = Math.min(1, e.sonarTimer / 1.5);
        ctx.strokeStyle = `rgba(125, 245, 210, ${a})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 71, 94, ${a * 0.85})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (stalker && (stalker.sonarTimer > 0 || Math.hypot(stalker.x - player.x, stalker.y - player.y) < 280)) {
      const pulse = (Math.sin(elapsed * 12) + 1) * 0.5;
      ctx.strokeStyle = `rgba(255, 30, 60, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(stalker.x, stalker.y, stalker.r + 6 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle pulsing marker for medkits so they're readable in the dark
    for (const m of medkits) {
      if (Math.hypot(m.x - player.x, m.y - player.y) < 340) {
        const pulse = (Math.sin(elapsed * 5 + m.phase) + 1) * 0.5;
        ctx.strokeStyle = `rgba(94, 242, 168, ${0.28 + pulse * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 13 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Breaker beacon marker during blackout
    if (isBlackout && activeBreakerIdx >= 0) {
      const b = breakers[activeBreakerIdx];
      const pulse = (Math.sin(elapsed * 8) + 1) * 0.5;
      ctx.strokeStyle = `rgba(247, 200, 106, ${0.55 + pulse * 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.wx, b.wy, 22 + pulse * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f7c86a';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[E] BREAKER', b.wx, b.wy - 28);
    }

    // Floating texts
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    for (const f of floatingTexts) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // Optional AI Debug Visualizer (toggle with F3)
    if (showAiDebug) {
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      const stateColors = {
        idle: '#94a3b8', patrol: '#38bdf8', investigate: '#facc15',
        search: '#fb923c', chase: '#ff475e', attack: '#ff1e3c',
        retreat: '#c084fc', return: '#4ade80',
      };
      for (const e of enemies) {
        const col = stateColors[e.aiState] || '#fff';
        ctx.fillStyle = col;
        ctx.fillText((e.aiState || 'chase').toUpperCase(), e.x, e.y - e.r - 16);
        if (e.lastSeenX !== null && e.lastSeenY !== null && (e.aiState === 'search' || e.aiState === 'investigate')) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.lastSeenX, e.lastSeenY); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    ctx.restore();

    // 15. Diegetic Facility Radar / Minimap
    if (gameState === 'playing' || gameState === 'levelup') {
      renderMinimap();
    }
  }

  function renderMinimap() {
    const compact = width < 820 || height < 520;
    const mw = compact ? 112 : 168;
    const mh = Math.round(mw * (MAP_H / MAP_W));
    const mx = compact ? 10 : width - mw - 22;
    const my = compact ? 92 : 118;
    const sx = mw / (MAP_W * TILE);
    const sy = mh / (MAP_H * TILE);

    ctx.save();
    ctx.translate(mx, my);

    // Backing panel
    ctx.fillStyle = 'rgba(4, 8, 12, 0.84)';
    ctx.fillRect(0, 0, mw, mh);

    // Floor & walls
    const tw = mw / MAP_W;
    const th = mh / MAP_H;
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const ch = currentMap[y][x];
        if (ch === '#') {
          ctx.fillStyle = 'rgba(65, 92, 102, 0.72)';
          ctx.fillRect(x * tw, y * th, tw + 0.4, th + 0.4);
        } else if (ch === 'W') {
          ctx.fillStyle = 'rgba(30, 95, 115, 0.45)';
          ctx.fillRect(x * tw, y * th, tw + 0.4, th + 0.4);
        }
      }
    }

    // Doors
    for (const d of doors) {
      ctx.fillStyle = d.closed ? '#e9b872' : 'rgba(180, 140, 100, 0.32)';
      ctx.fillRect(d.x * tw, d.y * th + th * 0.25, tw, th * 0.5);
    }

    // Breakers
    for (const b of breakers) {
      const bx = b.wx * sx;
      const by = b.wy * sy;
      if (b.active && isBlackout) {
        const pulse = (Math.sin(elapsed * 9) + 1) * 0.5;
        ctx.strokeStyle = `rgba(247, 200, 106, ${0.5 + pulse * 0.5})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx, by, 5 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f7c86a';
        ctx.fillRect(bx - 2.5, by - 2.5, 5, 5);
      } else {
        ctx.fillStyle = 'rgba(247, 200, 106, 0.48)';
        ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
      }
    }

    // Warning beacons
    for (const b of beacons) {
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.arc(b.x * sx, b.y * sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Medkits (green pulsing dots)
    for (const m of medkits) {
      const pulse = (Math.sin(elapsed * 5 + m.phase) + 1) * 0.5;
      ctx.fillStyle = `rgba(94, 242, 168, ${0.65 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(m.x * sx, m.y * sy, compact ? 2 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Battery cells (yellow dots on radar)
    for (const b of batteries) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(b.x * sx - 1.5, b.y * sy - 1.5, 3, 3);
    }

    // Secret Supply Crate (cyan diamond on radar)
    if (supplyCrate && !supplyCrate.opened) {
      const cx = supplyCrate.x * sx;
      const cy = supplyCrate.y * sy;
      ctx.fillStyle = '#7df5d2';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3.5);
      ctx.lineTo(cx + 3.5, cy);
      ctx.lineTo(cx, cy + 3.5);
      ctx.lineTo(cx - 3.5, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Secret Lore Note (gold dot on radar)
    if (lorePickup && !lorePickup.collected) {
      ctx.fillStyle = '#fff3cf';
      ctx.fillRect(lorePickup.x * sx - 2, lorePickup.y * sy - 2, 4, 4);
    }

    // Sonar-tagged enemies only (preserves horror suspense!)
    for (const e of enemies) {
      if (e.sonarTimer > 0) {
        ctx.fillStyle = `rgba(255, 71, 94, ${Math.min(1, e.sonarTimer / 1.5)})`;
        ctx.beginPath();
        ctx.arc(e.x * sx, e.y * sy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Blackout Stalker blip (when pinged or nearby)
    if (stalker && player && (stalker.sonarTimer > 0 || Math.hypot(stalker.x - player.x, stalker.y - player.y) < 340)) {
      const pulse = (Math.sin(elapsed * 12) + 1) * 0.5;
      ctx.fillStyle = '#ff1e3c';
      ctx.beginPath();
      ctx.arc(stalker.x * sx, stalker.y * sy, 3 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player + flashlight direction cone
    if (player) {
      const px = player.x * sx;
      const py = player.y * sy;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(player.angle);
      ctx.fillStyle = 'rgba(125, 245, 210, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, compact ? 11 : 15, -0.45, 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, compact ? 2.4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Border & tiny header label
    ctx.strokeStyle = isBlackout ? 'rgba(255, 71, 94, 0.7)' : 'rgba(125, 245, 210, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, 0, mw, mh);

    ctx.fillStyle = isBlackout ? '#ff6b81' : 'rgba(125, 245, 210, 0.8)';
    ctx.font = compact ? 'bold 8px monospace' : 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(isBlackout ? 'MAP · BLACKOUT' : 'SECTOR MAP', 4, mh + (compact ? 9 : 11));

    // Ambient darkness vignette + lightweight Volumetric Fog, Rain, Distortion & Overlays
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1. Volumetric Fog Banks (quality-scaled, 0 on LOW)
    for (let i = 0; i < Math.min(gfx.fogCount, fogBanks.length); i++) {
      const fb = fogBanks[i];
      fb.x = (fb.x + fb.vx * lastDt) % 1.4;
      const fx = (fb.x - 0.2) * width;
      const fy = fb.y * height;
      const fr = fb.r * Math.max(width, height);
      const fg = ctx.createRadialGradient(fx, fy, 8, fx, fy, fr);
      fg.addColorStop(0, currentLocation === 'forest' ? 'rgba(90, 150, 110, 0.08)' : currentLocation === 'chamber' ? 'rgba(180, 45, 85, 0.07)' : 'rgba(140, 175, 190, 0.06)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Rain streaks (quality-scaled, 0 on LOW)
    const rainActive = gfx.rainCount > 0 && (currentLocation === 'forest' || currentLocation === 'hospital' || currentLocation === 'tunnels');
    if (rainActive) {
      const dropCount = Math.min(gfx.rainCount, rainDrops.length);
      ctx.strokeStyle = currentLocation === 'forest' ? 'rgba(170, 225, 190, 0.20)' : 'rgba(175, 210, 230, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i++) {
        const rd = rainDrops[i];
        rd.y = (rd.y + rd.v * lastDt) % 1;
        rd.x = (rd.x + rd.v * 0.14 * lastDt) % 1;
        const rx = rd.x * width;
        const ry = rd.y * height;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 4, ry + rd.l);
      }
      ctx.stroke();
    }

    // 3. Subtle Screen Distortion / Static Glitches (blackout, high corruption, random dread events)
    if (distortionTimer > 0 || isBlackout || (player && player.corruption > 65)) {
      const alpha = distortionTimer > 0 ? 0.14 : isBlackout ? 0.07 : 0.05;
      ctx.fillStyle = `rgba(255, 65, 100, ${alpha})`;
      for (let i = 0; i < 4; i++) {
        const gy = Math.random() * height;
        ctx.fillRect(0, gy, width, 1 + Math.random() * 2);
      }
    }

    // 4. False peripheral shadow dart (psychological horror illusion)
    if (falseDart) {
      ctx.fillStyle = `rgba(5, 8, 12, ${Math.min(0.65, falseDart.life * 1.6)})`;
      ctx.beginPath();
      ctx.ellipse(falseDart.x, falseDart.y, 44, 72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Distant silhouette entity in world-space (vanishes on approach)
    if (psychSilhouette) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.globalAlpha = Math.min(0.55, psychSilhouette.life * 0.4);
      ctx.fillStyle = '#030508';
      ctx.beginPath();
      ctx.ellipse(psychSilhouette.x, psychSilhouette.y, 14, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(psychSilhouette.x - 5, psychSilhouette.y - 16, 3, 2);
      ctx.fillRect(psychSilhouette.x + 2, psychSilhouette.y - 16, 3, 2);
      ctx.restore();
    }

    if (cctvTimer > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(125, 245, 210, 0.10)';
      for (let sy2 = 0; sy2 < height; sy2 += 6) ctx.fillRect(0, sy2, width, 1);
      ctx.restore();
    }
    if (player && player.hiding) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
      ctx.fillRect(0, 0, width * 0.22, height);
      ctx.fillRect(width * 0.78, 0, width * 0.22, height);
      ctx.fillStyle = '#7df5d2';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN IN LOCKER · PRESS [E] OR MOVE TO EXIT', width / 2, height * 0.84);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    // Live Performance HUD Telemetry (toggle in Settings or F4)
    perfFrames++;
    perfAccum += Math.max(0.001, lastDt);
    if (perfAccum >= 0.4) {
      perfFps = Math.round(perfFrames / perfAccum);
      perfFrameMs = Math.round((perfAccum / perfFrames) * 10000) / 10;
      perfFrames = 0;
      perfAccum = 0;
    }
    if (showPerfHud) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const memStr = (performance && performance.memory)
        ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB`
        : 'N/A';
      ctx.fillStyle = 'rgba(6, 10, 14, 0.78)';
      ctx.fillRect(10, height - 34, 310, 24);
      ctx.fillStyle = perfFps >= 50 ? '#7df5d2' : perfFps >= 30 ? '#f7c86a' : '#ff475e';
      ctx.font = '800 10px monospace';
      ctx.fillText(`FPS ${perfFps} (${perfFrameMs}ms) | ENT ${enemies.length + particles.length} | MEM ${memStr} | ${gfxSetting.toUpperCase()}`, 18, height - 19);
      ctx.restore();
    }

    ctx.restore();
  }

  function renderLighting(ox, oy) {
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, width, height);
    const locLight = LOCATIONS[currentLocation] || LOCATIONS.hospital;
    const baseFlicker = isBlackout ? Math.sin(elapsed * 21) * 0.03 : 0;
    const darkAlpha = isBlackout ? Math.min(0.97, locLight.darkAlpha + 0.06) : locLight.darkAlpha;
    lctx.fillStyle = `rgba(${locLight.tint}, ${Math.max(0.12, darkAlpha + baseFlicker - globalStrobe - thunderFlash * 0.48)})`;
    lctx.fillRect(0, 0, width, height);

    if (!player) return;

    lctx.globalCompositeOperation = 'destination-out';

    // Ambient tiny circle around player
    const px = player.x + ox;
    const py = player.y + oy;
    const ambR = isBlackout ? 72 : 112;
    const ag = lctx.createRadialGradient(px, py, 8, px, py, ambR);
    ag.addColorStop(0, 'rgba(0,0,0,1)');
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = ag;
    lctx.beginPath();
    lctx.arc(px, py, ambR, 0, Math.PI * 2);
    lctx.fill();

    // True raycasted flashlight cone cutout (reuses cached polygon — 2x fewer raycasts!)
    if (player.lightOn && player.battery > 0 && flickerMult > 0) {
      const beamLv = player.gear.beam || 1;
      const btDraw = BEAM_TYPES[beamTypeIdx];
      const beamRange = (265 + beamLv * 38) * btDraw.rangeMult * (isBlackout ? 0.85 : 1) * flickerMult;
      const beamHalfAng = (0.36 + beamLv * 0.05) * btDraw.widthMult;
      const conePts = cachedBeamPts || castLightPolygon(player.x, player.y, player.angle, beamHalfAng, beamRange, gfx.rays);
      const fg = lctx.createRadialGradient(px, py, 10, px, py, beamRange);
      fg.addColorStop(0, 'rgba(0,0,0,1)');
      fg.addColorStop(0.75, 'rgba(0,0,0,0.92)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = fg;
      lctx.beginPath();
      lctx.moveTo(px, py);
      for (const pt of conePts) lctx.lineTo(pt.x + ox, pt.y + oy);
      lctx.closePath();
      lctx.fill();
    }

    // Warning Beacons cutout
    if (!isBlackout) {
      for (const b of beacons) {
        const bx = b.x + ox;
        const by = b.y + oy;
        const bg = lctx.createRadialGradient(bx, by, 6, bx, by, b.range * 0.9);
        bg.addColorStop(0, 'rgba(0,0,0,0.95)');
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = bg;
        lctx.beginPath();
        lctx.arc(bx, by, b.range * 0.9, 0, Math.PI * 2);
        lctx.fill();
      }
    }

    // Emergency wall sconces (only when power grid is ONLINE)
    if (!isBlackout) {
      for (const s of sconces) {
        const sx = s.wx + ox;
        const sy = s.wy + oy;
        const sg = lctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
        sg.addColorStop(0, 'rgba(0,0,0,0.65)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = sg;
        lctx.beginPath();
        lctx.arc(sx, sy, 90, 0, Math.PI * 2);
        lctx.fill();
      }
    }

    ctx.drawImage(lightCanvas, 0, 0);
  }

  function renderTutorialDemo(sec) {
    if (tutorialScreen.classList.contains('hidden')) return;
    const c = tutCtx;
    const w = tutCanvas.width;
    const h = tutCanvas.height;
    const skin = meta.getSkin();

    // Ward floor background
    c.fillStyle = '#090f14';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.04)';
    c.lineWidth = 1;
    for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }

    const drawMiniBeam = (px, py, ang, range, color) => {
      c.save();
      c.translate(px, py);
      c.rotate(ang);
      const g = c.createRadialGradient(8, 0, 4, 8, 0, range);
      g.addColorStop(0, color + 'aa');
      g.addColorStop(0.65, color + '33');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(8, 0);
      c.arc(8, 0, range, -0.35, 0.35);
      c.closePath();
      c.fill();
      c.restore();
    };

    if (tutIndex === 0) {
      // Demo 1: Moving through flooded hallway loop
      c.fillStyle = '#182127';
      c.fillRect(0, 0, w, 24);
      c.fillRect(0, h - 24, w, 24);
      c.fillStyle = 'rgba(30,90,105,0.38)';
      c.fillRect(150, 56, 110, 52);
      const px = w * 0.5 + Math.sin(sec * 1.4) * 115;
      const py = h * 0.5 + Math.sin(sec * 2.8) * 18;
      const ang = Math.cos(sec * 1.4) >= 0 ? 0 : Math.PI;
      drawMiniBeam(px, py, ang, 120, skin.spark);
      meta.drawCharacter(c, px, py, 13, ang, skin, sec, false);
      c.fillStyle = '#f7c86a';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('STAY MOVING · SURVIVE 10:00', w / 2, 16);
    } else if (tutIndex === 1) {
      // Demo 2: Light burns enemies
      const px = 115;
      const py = h / 2;
      const ang = Math.sin(sec * 1.8) * 0.22;
      drawMiniBeam(px, py, ang, 235, skin.spark);
      meta.drawCharacter(c, px, py, 13, ang, skin, sec, false);
      for (let i = 0; i < 3; i++) {
        const cycle = (sec * 0.55 + i * 0.33) % 1;
        const ex = 365 - cycle * 150;
        const ey = 54 + i * 28;
        const burning = ex < 320;
        c.fillStyle = burning && Math.floor(sec * 16) % 2 === 0 ? '#fff' : '#96b39f';
        c.beginPath(); c.arc(ex, ey, 10, 0, Math.PI * 2); c.fill();
        c.fillStyle = burning ? '#ffe066' : '#ff3d5a';
        c.fillRect(ex - 4, ey - 2, 3, 3); c.fillRect(ex + 1, ey - 2, 3, 3);
        if (burning) {
          c.fillStyle = '#ffe066';
          c.fillRect(ex - 12, ey - 17, 24 * (1 - cycle), 3);
        }
      }
      c.fillStyle = '#7df5d2';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('BEAM BURNS & SLOWS HORRORS', w / 2, 18);
    } else if (tutIndex === 2) {
      // Demo 3: Sonar ping reveals enemies behind wall
      const px = 95;
      const py = h / 2;
      c.fillStyle = '#1d272e';
      c.fillRect(210, 18, 22, h - 36);
      const r = ((sec * 130) % 290) + 14;
      const alpha = Math.max(0, 1 - r / 304);
      c.strokeStyle = `rgba(125,245,210,${alpha})`;
      c.lineWidth = 3;
      c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.stroke();
      meta.drawCharacter(c, px, py, 13, 0, skin, sec, false);
      const hidden = [[290, 52], [335, 112], [360, 68]];
      hidden.forEach(([hx, hy]) => {
        const d = Math.hypot(hx - px, hy - py);
        if (r > d) {
          const glow = Math.max(0.25, 1 - (r - d) / 140);
          c.strokeStyle = `rgba(125,245,210,${glow})`;
          c.lineWidth = 2;
          c.beginPath(); c.arc(hx, hy, 12, 0, Math.PI * 2); c.stroke();
          c.fillStyle = `rgba(255,71,94,${glow})`;
          c.beginPath(); c.arc(hx, hy, 4, 0, Math.PI * 2); c.fill();
        }
      });
      c.fillStyle = '#7df5d2';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('SONAR TAGS ENEMIES THROUGH WALLS', w / 2, 16);
    } else if (tutIndex === 3) {
      // Demo 4: Blackout, Stalker & Breaker restore
      const phase = (sec * 0.4) % 1;
      const blackout = phase < 0.72;
      if (blackout) {
        c.fillStyle = 'rgba(2,3,6,0.72)';
        c.fillRect(0, 0, w, h);
      } else {
        c.fillStyle = 'rgba(247,200,106,0.22)';
        c.fillRect(0, 0, w, h);
      }
      const px = 110 + (blackout ? phase * 185 : 185 * 0.72);
      const py = h / 2;
      meta.drawCharacter(c, px, py, 13, 0, skin, sec, false);
      // Breaker Box
      const bx = 335;
      const by = h / 2;
      const pulse = (Math.sin(sec * 10) + 1) * 0.5;
      c.fillStyle = blackout ? '#f7c86a' : '#7df5d2';
      c.fillRect(bx - 13, by - 13, 26, 26);
      c.strokeStyle = `rgba(247,200,106,${0.4 + pulse * 0.6})`;
      c.lineWidth = 2.5;
      c.beginPath(); c.arc(bx, by, 18 + pulse * 10, 0, Math.PI * 2); c.stroke();
      // Stalker chasing
      if (blackout) {
        const sx = 45 + phase * 145;
        c.fillStyle = '#08080c';
        c.beginPath(); c.arc(sx, py, 18, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ff2240'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#ff1e3c'; c.fillRect(sx - 6, py - 3, 4, 3); c.fillRect(sx + 2, py - 3, 4, 3);
      }
      c.fillStyle = blackout ? '#ff5d73' : '#7df5d2';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText(blackout ? 'BLACKOUT! REACH BREAKER [E]' : 'POWER RESTORED · +15 HP & +10 CR', w / 2, 18);
    } else {
      // Demo 5: Ichor, Medkit & orbiting mutation spikes
      const px = w / 2;
      const py = h / 2 + 4;
      meta.drawCharacter(c, px, py, 14, sec * 0.7, skin, sec, false);
      // Orbiting bone spikes
      for (let i = 0; i < 4; i++) {
        const a = sec * 3 + (i * Math.PI) / 2;
        c.fillStyle = '#ffe5ea';
        c.beginPath(); c.arc(px + Math.cos(a) * 34, py + Math.sin(a) * 34, 4.5, 0, Math.PI * 2); c.fill();
      }
      // Pulling Ichor shards
      for (let i = 0; i < 4; i++) {
        const p = (sec * 0.8 + i * 0.25) % 1;
        const a = i * 1.6 + 0.4;
        const d = 125 * (1 - p);
        c.fillStyle = '#b47cff';
        c.beginPath(); c.arc(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.55, 5, 0, Math.PI * 2); c.fill();
      }
      // Glowing medkit
      const mx = 340;
      const my = h / 2 + Math.sin(sec * 3) * 4;
      c.fillStyle = '#edf7f2';
      c.fillRect(mx - 9, my - 8, 18, 16);
      c.fillStyle = '#ff3b57';
      c.fillRect(mx - 2, my - 5, 4, 10); c.fillRect(mx - 5, my - 2, 10, 4);
      c.strokeStyle = '#5ef2a8'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(mx, my, 15, 0, Math.PI * 2); c.stroke();

      c.fillStyle = '#f7c86a';
      c.font = 'bold 11px monospace';
      c.textAlign = 'center';
      c.fillText('ICHOR · MEDKITS (+20 HP) · CREDITS', w / 2, 18);
    }
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    lastDt = gameState === 'playing' ? dt : 0;
    update(dt);
    render();
    renderTutorialDemo(ts * 0.001);
    requestAnimationFrame(loop);
  }

  // Achievement Unlocked Popup Queue
  const achToastStack = document.getElementById('achToastStack');
  window.onK26Achievement = (ach) => {
    if (!achToastStack || !ach) return;
    window.soundEngine.playLevelUp();
    const el = document.createElement('div');
    el.className = 'ach-toast';
    el.innerHTML = `
      <div class="ach-toast-eyebrow">🏆 ACHIEVEMENT UNLOCKED</div>
      <div class="ach-toast-title">${ach.name}</div>
      <div class="ach-toast-desc">${ach.desc}</div>
      <div class="ach-toast-reward">+${ach.credits} CR · +${ach.xp} ACCT XP</div>
    `;
    achToastStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 340);
    }, 3600);
  };

  // Cinematic Real-Asset Loading Screen (tracks actual image, manifest & font loads)
  const loadingScreen = document.getElementById('loadingScreen');
  if (loadingScreen) {
    const loadingBg = document.getElementById('loadingBg');
    const loadingBarFill = document.getElementById('loadingBarFill');
    const loadingPctText = document.getElementById('loadingPctText');
    const loadingAssetText = document.getElementById('loadingAssetText');
    const loadingTipText = document.getElementById('loadingTipText');

    const bgs = ['og-banner.jpg', 'feature-graphic.png', 'icon-1024.png'];
    const tips = [
      'TIP: Shadow Dashers freeze inside your flashlight beam — keep them pinned!',
      'TIP: Flip the active Breaker Box during a Blackout to banish the Stalker and heal +15 HP.',
      'TIP: Halogen Lens LV 4 + Warning Beacon LV 2 evolves into the SOLAR ARRAY super weapon.',
      'TIP: Arc Taser LV 3 + Active Sonar LV 2 evolves into the STORM COIL chain-lightning rig.',
      'TIP: Walking through flooded puddles creates sound ripples that alert nearby horrors.',
      'TIP: Check your Sector Radar before touching a glowing breaker — it could be a Mimic!',
      'TIP: Use your 6-character Cloud Sync Code to carry skins & Credits between PC and Android.',
    ];
    loadingBg.style.backgroundImage = `url('${bgs[Math.floor(Math.random() * bgs.length)]}')`;
    loadingTipText.textContent = tips[Math.floor(Math.random() * tips.length)];

    const assets = [
      { kind: 'img', src: 'og-banner.jpg', label: 'FACILITY ART' },
      { kind: 'img', src: 'feature-graphic.png', label: 'SECTOR VISUALS' },
      { kind: 'img', src: 'icon-192.png', label: 'SECURITY ICON' },
      { kind: 'img', src: 'icon-512.png', label: 'ARMORY EMBLEM' },
      { kind: 'img', src: 'icon-1024.png', label: 'HD LOGO' },
      { kind: 'fetch', src: 'manifest.json', label: 'SYSTEM MANIFEST' },
      { kind: 'fonts', src: 'fonts', label: 'TYPOGRAPHY' },
    ];

    let done = 0;
    const total = assets.length;
    const updateProgress = (label) => {
      const pct = Math.min(100, Math.round((done / total) * 100));
      loadingBarFill.style.width = `${pct}%`;
      loadingPctText.textContent = `${pct}%`;
      loadingAssetText.textContent = done >= total ? 'READY' : `LOADING ${label}...`;
      if (done >= total) {
        setTimeout(() => {
          loadingScreen.classList.add('fade-out');
          setTimeout(() => loadingScreen.remove(), 680);
        }, 220);
      }
    };

    const markOne = (label) => {
      done++;
      updateProgress(label);
    };

    loadingScreen.addEventListener('pointerdown', () => window.soundEngine.init(), { once: true });

    assets.forEach((a) => {
      if (a.kind === 'img') {
        const im = new Image();
        im.onload = () => markOne(a.label);
        im.onerror = () => markOne(a.label);
        im.src = a.src;
      } else if (a.kind === 'fetch') {
        fetch(a.src).catch(() => {}).finally(() => markOne(a.label));
      } else if (a.kind === 'fonts') {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.catch(() => {}).finally(() => markOne(a.label));
        } else {
          markOne(a.label);
        }
      }
    });
  }

  // Splash Intro (MADE BY DEV-26)
  const splashIntro = document.getElementById('splashIntro');
  if (splashIntro) {
    const dismissSplash = () => {
      if (splashIntro.classList.contains('fade-out')) return;
      splashIntro.classList.add('fade-out');
      setTimeout(() => splashIntro.remove(), 650);
    };
    splashIntro.addEventListener('click', dismissSplash);
    splashIntro.addEventListener('touchstart', dismissSplash, { passive: true });
    setTimeout(dismissSplash, 2200);
  }

  // Initial background map preview behind title screen
  buildMap();
  cam.x = 13.5 * TILE - width / 2;
  cam.y = 9.5 * TILE - height / 2;
  requestAnimationFrame(loop);
})();
