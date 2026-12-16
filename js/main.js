import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  evaluateAuthLock,
  fetchLeaderboardInit,
  getDisplayName,
  listenKlmPortalAuth,
  loadSeasonTimes,
  narrator,
  readInitialGraphics,
  readInitialIdentity,
  saveSeasonTime,
  sfx,
  stepDynamicPixelRatio,
  submitGameScore,
} from './config.js';
import {
  createMonsoonEnvironment,
  disposeTextureBundle,
  getTextureBundle,
  updateTextureBundleQuality,
} from './textures.js';
import {
  batchStaticWorldMeshes,
  buildMonsoonCampusWorld,
  getCeilingHeightAt,
  getFloorHeightAt,
  resolveHorizontalCollisions,
} from './world.js';
import {
  CAST,
  applyHeroLook,
  createCampusCastAndPatrols,
  isOccludedByWall,
  renderHeroSelector,
  updateFacultyPatrols,
  updateLobbyCharacterPose,
  updatePlayerLocomotion,
  updateSquadAndRafeek,
} from './characters.js';
import {
  MOODS,
  S1,
  SEASONS,
  buildSeason,
  computeScoreAndRank,
  formatTime,
  handleChapterObjectiveReach,
  renderQuizModal,
  triggerGadget,
} from './story.js';

const $ = (id) => document.getElementById(id);

class CircuitBreakApp {
  constructor() {
    this.dom = {
      mount: $('canvas-mount'),
      loading: $('loading'),
      loadStatus: $('load-status'),
      loadPct: $('load-pct'),
      loadBar: $('load-bar'),
      guestLock: $('guest-lock'),
      btnPractice: $('btn-practice'),

      titleOverlay: $('title-overlay'),
      titleWelcome: $('title-welcome-text'),
      titleSeasonRow: $('title-season-row'),
      btnEnterLobby: $('btn-enter-lobby'),
      btnQuickStart: $('btn-quick-start'),
      btnTitleLeaderboard: $('btn-title-leaderboard'),
      btnTitleSettings: $('btn-title-settings'),

      lobbyOverlay: $('lobby-overlay'),
      btnLobbyBack: $('btn-lobby-back'),
      lobbyHeroBadge: $('lobby-hero-badge'),
      btnLobbySettings: $('btn-lobby-settings'),
      btnLobbyGraphics: $('btn-lobby-graphics'),
      btnLobbyLeaderboard: $('btn-lobby-leaderboard'),
      lobbySeasonTitle: $('lobby-season-title'),
      heroSelectorRow: $('hero-selector-row'),
      lobbySeasonRow: $('lobby-season-row'),
      btnLobbyStart: $('btn-lobby-start'),

      hudLayer: $('hud-layer'),
      radarCanvas: $('radar-canvas'),
      hudPlayerName: $('hud-player-name'),
      hudChapterTitle: $('hud-chapter-title'),
      btnReadObjective: $('btn-read-objective'),
      hudObjective: $('hud-objective'),
      hudStatusChips: $('hud-status-chips'),
      chipDetect: $('chip-detect'),
      detectFill: $('detect-fill'),
      detectPct: $('detect-pct'),
      chipChaya: $('chip-chaya'),
      chipCctv: $('chip-cctv'),
      hudTimer: $('hud-timer'),
      hudWeather: $('hud-weather'),
      hudFps: $('hud-fps'),
      btnHudSettings: $('btn-hud-settings'),
      hudInteractPill: $('hud-interact-pill'),
      subtitleBar: $('subtitle-bar'),
      subtitleSpeaker: $('subtitle-speaker'),
      subtitleText: $('subtitle-text'),
      btnReplayVoice: $('btn-replay-voice'),
      btnHideSubtitles: $('btn-hide-subtitles'),
      btnShowSubtitles: $('btn-show-subtitles'),

      actCrouch: $('act-crouch'),
      lblCrouch: $('lbl-crouch'),
      actInteract: $('act-interact'),
      lblInteract: $('lbl-interact'),
      actSquad: $('act-squad'),
      lblSquad: $('lbl-squad'),
      cntSquad: $('cnt-squad'),
      actCctv: $('act-cctv'),
      lblCctv: $('lbl-cctv'),
      cntCctv: $('cnt-cctv'),
      actBuzzer: $('act-buzzer'),
      lblBuzzer: $('lbl-buzzer'),
      cntBuzzer: $('cnt-buzzer'),
      actJump: $('act-jump'),
      lblJump: $('lbl-jump'),

      touchControlsLayer: $('touch-controls-layer'),
      joyZone: $('joy-zone'),
      joyKnob: $('joy-knob'),
      camTouchZone: $('cam-touch-zone'),

      settingsModal: $('settings-modal'),
      tabSettingsBtn: $('tab-settings-btn'),
      tabGraphicsBtn: $('tab-graphics-btn'),
      panelSettings: $('panel-settings'),
      panelGraphics: $('panel-graphics'),
      btnSaveSettings: $('btn-save-settings'),

      quizModal: $('quiz-modal'),
      quizQuestion: $('quiz-question'),
      quizOptions: $('quiz-options'),

      gameoverModal: $('gameover-modal'),
      goTitle: $('go-title'),
      goPlayerName: $('go-player-name'),
      goScore: $('go-score'),
      goTime: $('go-time'),
      goPenalties: $('go-penalties'),
      goRank: $('go-rank'),
      goTotals: $('go-totals'),
      goSyncStatus: $('go-sync-status'),
      btnGoNext: $('btn-go-next'),
      btnGoAgain: $('btn-go-again'),
      btnGoLeaderboard: $('btn-go-leaderboard'),

      leaderboardModal: $('leaderboard-modal'),
      lbRows: $('lb-rows'),
      lbLocalTimes: $('lb-local-times'),
      btnLbClose: $('btn-lb-close'),
    };

    this.playerIdentity = readInitialIdentity();
    this.gfxSettings = readInitialGraphics();
    this.hudLang = 'en';
    this.voiceEnabled = true;
    this.touchMode = 'AUTO';
    this.subtitlesHidden = false;
    this.settingsOpen = false;
    this.leaderboardOpen = false;

    this.season = 1;
    this.chapters = S1;
    this.currentChapterIdx = 0;
    this.heroLook = 'default';
    this.screenState = 'loading';
    this.gameRunning = false;
    this.assetsReady = false;

    this.elapsedSec = 0;
    this.penaltyCount = 0;
    this.penaltyPulseTimer = 0;
    this.stealthAlert = 0;
    this.speedBoostTimer = 0;
    this.cctvDisabledTimer = 0;
    this.isRaining = true;
    this.rainIntensity = 1.0;

    this.topGhostFrames = [];
    this.recordedGhostPath = [];
    this.ghostSampleAccum = 0;
    this.remoteBoard = [];
    this.lastDialogue = null;
    this.dialogueTimer = null;

    this.playerState = {
      x: 0,
      y: 0,
      z: 14,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      camYaw: 0,
      camPitch: 0.05,
      isGrounded: true,
      isCrouching: false,
      firstPerson: false,
    };

    this.gadgets = { squad: 2, phone: 1, buzzer: 2 };
    this.keys = {};
    this.joyVector = { x: 0, y: 0 };
    this.joyTouchId = null;
    this.camTouchId = null;
    this.lastTouchCam = { x: 0, y: 0 };
    this.stepAccum = 0;

    this.isMouseDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.lobbyOrbitYaw = 0.28;
    this.lobbyOrbitPitch = 0.1;

    this.frameId = 0;
    this.disposed = false;
    this.frameCounter = 0;
    this.lastFrameTime = performance.now();
    this.fpsFrames = 0;
    this.fpsLastCheck = performance.now();
    this.currentFps = 60;
    this.hudSyncAccum = 0;

    // Pre-allocated scratch helpers (zero GC pressure inside tick / simulation)
    this._camTargetVec = new THREE.Vector3();
    this._lookVec = new THREE.Vector3();
    this._camSafePos = { x: 0, y: 0, z: 0 };
    this._colOut = { x: 0, z: 0 };
    this._boundTick = (t) => this.tick(t);
    this._boundSoftwareTick = () => this.tick(performance.now());
    this._radarBgCanvas = null;
    this._hudCache = {
      chapter: '',
      objective: '',
      timer: '',
      penalty: false,
      weather: '',
      fps: '',
      fpsColor: '',
      statusVisible: null,
      detectPct: -1,
      chaya: null,
      cctv: null,
      cctvText: '',
      lang: '',
      squadText: '',
      phoneText: '',
      buzzerText: '',
      crouch: null,
      hint: '',
    };

    // Dynamic Resolution Scaling & Thermal Guard state
    this.drsSampleAccum = 0;
    this.drsSampleCount = 0;
    this.drsPixelRatio = 1.0;
    this.maxPresetDpr = 1.0;
    this.thermalHighStreak = 0;
    this.thermalLowStreak = 0;
    this.thermalThrottled = false;
    this.monsoonEnvTexture = null;

    this.isSoftwareGl = this.detectSoftwareWebGL();
    this.initRendererAndScene();
    this.bindDOM();
    this.refreshTouchVisibility();
    this.boot();
  }

  detectSoftwareWebGL() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.gfxSettings.shadows === 'on';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    const canvas = this.renderer.domElement;
    canvas.dataset.testid = 'game-canvas';
    this.dom.mount.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9aa6af);
    this.scene.fog = new THREE.FogExp2(0x9aa6af, 0.0075);

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.45, 420);
    this.camera.position.set(0.6, 2.3, 19.6);
    this.camera.lookAt(0, 1.5, 4);

    this.hemiLight = new THREE.HemisphereLight(0xd9e4ec, 0x4b473b, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xeef4f8, 1.25);
    this.sunLight.position.set(36, 58, 32);
    this.sunLight.castShadow = !this.isSoftwareGl && this.gfxSettings.shadows === 'on';
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 8;
    this.sunLight.shadow.camera.far = 150;
    const d = 56;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    const fillLight = new THREE.DirectionalLight(0xc8d8e6, 0.42);
    fillLight.position.set(-34, 24, 28);
    this.scene.add(fillLight);

    this.composer = null;
    this.bloomPass = null;
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
        0.22,
        0.35,
        0.88
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }
  }

  boot() {
    const steps = [
      {
        p: 25,
        text: 'Generating Monsoon PBR Maps & Reflections...',
        fn: () => {
          this.textures = getTextureBundle(
            this.renderer.capabilities.getMaxAnisotropy(),
            this.gfxSettings.quality
          );
          this.monsoonEnvTexture = createMonsoonEnvironment(this.renderer);
          const lowMode =
            this.gfxSettings.quality === 'supersmooth' || this.gfxSettings.quality === 'smooth';
          this.scene.environment = lowMode ? null : this.monsoonEnvTexture;
          this.applyMood();
        },
      },
      {
        p: 55,
        text: 'Building GPTC Punalur Campus & Kerala Foliage...',
        fn: () => {
          this.world = buildMonsoonCampusWorld(
            this.scene,
            this.textures,
            (f, t, d, v) => sfx.tone(f, t, d, v),
            () => ['balanced', 'hd', 'hdr'].includes(this.gfxSettings.quality)
          );
        },
      },
      {
        p: 80,
        text: 'Initializing Characters, ESP32 Rig & Rain...',
        fn: () => {
          const cast = createCampusCastAndPatrols(this.scene, this.textures);
          this.playerChar = cast.playerChar;
          this.ghostChar = cast.ghostChar;
          this.squadNPCs = cast.squadNPCs;
          this.rafeekSirNPC = cast.rafeekSirNPC;
          this.facultyNPCs = cast.facultyNPCs;
          this.castNPCs = cast.castNPCs;
          this.missionBeacon = cast.missionBeacon;
          this.initRainSystem();
        },
      },
      {
        p: 100,
        text: 'Batching World Geometry for 60 FPS...',
        fn: () => {
          const dynamicRoots = new Set();
          this.world.ceilingFans.forEach((f) => dynamicRoots.add(f));
          this.world.studentNPCs.forEach((s) => dynamicRoots.add(s.npc.root));
          this.squadNPCs.forEach((s) => dynamicRoots.add(s.root));
          this.facultyNPCs.forEach((f) => dynamicRoots.add(f.root));
          Object.values(this.castNPCs).forEach((c) => dynamicRoots.add(c.root));
          dynamicRoots.add(this.playerChar.root);
          dynamicRoots.add(this.ghostChar.root);
          dynamicRoots.add(this.rafeekSirNPC.root);
          dynamicRoots.add(this.missionBeacon);
          if (this.rainLines) dynamicRoots.add(this.rainLines);
          if (this.skyDome) dynamicRoots.add(this.skyDome);

          batchStaticWorldMeshes(this.scene, dynamicRoots);
          this.chooseSeason(1);
          this.applyGraphicsSettings(this.gfxSettings);
          if (!this.isSoftwareGl) {
            this.renderer.compile(this.scene, this.camera);
          }
          this.renderer.shadowMap.needsUpdate = true;
        },
      },
    ];

    let idx = 0;
    const runNext = () => {
      if (this.disposed) return;
      if (idx < steps.length) {
        const s = steps[idx];
        this.dom.loadStatus.textContent = s.text;
        this.dom.loadPct.textContent = `${s.p}%`;
        this.dom.loadBar.style.width = `${s.p}%`;
        s.fn();
        idx++;
        window.setTimeout(runNext, 90);
      } else {
        this.assetsReady = true;
        this.updateNonPlayingCamera(performance.now());
        this.renderer.render(this.scene, this.camera);
        this.loadRemoteLeaderboard();
        this.onBootComplete();
        this.scheduleNextFrame();
      }
    };
    runNext();
  }

  async loadRemoteLeaderboard() {
    const { leaderboard, topGhost } = await fetchLeaderboardInit(this.playerIdentity.gameId);
    this.remoteBoard = leaderboard;
    if (topGhost.length > 0) {
      this.topGhostFrames = topGhost;
      if (this.season === 1 && this.ghostChar) {
        this.ghostChar.root.visible = true;
      }
    }
    if (this.leaderboardOpen) this.renderLeaderboard();
  }

  onBootComplete() {
    this.refreshSeasonButtons();
    this.refreshTitleTexts();
    const autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    if (autoStart) {
      this.startMission();
    } else if (!evaluateAuthLock(this.playerIdentity)) {
      this.setScreenState('guest_lock');
    } else {
      this.setScreenState('title');
      narrator.speak('ഗവൺമെന്റ് പോളിടെക്നിക് കോളേജ് പുനലൂരിലേക്ക് സ്വാഗതം. കളി തുടങ്ങാം ബട്ടൺ അമർത്തുക.');
    }
  }

  setScreenState(state) {
    this.screenState = state;
    this.gameRunning = state === 'playing';
    document.body.dataset.state = state;

    this.dom.loading.classList.toggle('hidden', state !== 'loading');
    this.dom.guestLock.classList.toggle('hidden', state !== 'guest_lock');
    this.dom.titleOverlay.classList.toggle('hidden', state !== 'title');
    this.dom.lobbyOverlay.classList.toggle('hidden', state !== 'lobby');
    this.dom.quizModal.classList.toggle('hidden', state !== 'quiz');
    this.dom.gameoverModal.classList.toggle('hidden', state !== 'gameover');

    const showHud = state === 'playing' || state === 'paused' || state === 'quiz';
    this.dom.hudLayer.classList.toggle('hidden', !showHud);

    if (!this.gameRunning) {
      this.keys = {};
      this.joyVector = { x: 0, y: 0 };
    }
    if (state === 'playing') {
      sfx.startRainAmbience(this.isRaining);
    }
  }

  refreshTitleTexts() {
    const name = getDisplayName(this.playerIdentity);
    this.dom.titleWelcome.textContent =
      `${name} — എക്സ്റ്റേണൽ വൈവയ്ക്ക് മുൻപ് കാണാതായ ESP32 പ്രോജക്റ്റ് ഭാഗങ്ങൾ മഴ നനഞ്ഞ ക്യാമ്പസിലൂടെ അധ്യാപകരുടെ കണ്ണുവെട്ടിച്ച് വീണ്ടെടുക്കുക!`;
    this.dom.hudPlayerName.textContent = name.toUpperCase() === 'PLAYER' ? 'PLAYER' : `PLAYER · ${name.toUpperCase()}`;
  }

  refreshSeasonButtons() {
    const unlocked = loadSeasonTimes(this.playerIdentity).length + 1;
    const renderInto = (container, withLockIcon) => {
      if (!container) return;
      container.textContent = '';
      for (let n = 1; n <= 5; n++) {
        const locked = n > unlocked;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = locked;
        btn.className = `season-btn${this.season === n ? ' active' : ''}`;
        btn.textContent = withLockIcon && locked ? `S${n} 🔒` : `S${n}`;
        btn.addEventListener('click', () => this.chooseSeason(n));
        container.appendChild(btn);
      }
    };
    renderInto(this.dom.titleSeasonRow, false);
    renderInto(this.dom.lobbySeasonRow, true);

    const activeSeasonTitle =
      this.season === 1 ? 'SEASON 1: PORTICO ALERT' : SEASONS[this.season]?.titleEn || `SEASON ${this.season}`;
    this.dom.lobbySeasonTitle.textContent = activeSeasonTitle;
  }

  chooseSeason(n) {
    const times = loadSeasonTimes(this.playerIdentity);
    if (n > times.length + 1) return;
    this.season = n;
    this.chapters = buildSeason(n);
    this.applyMood();
    this.refreshSeasonButtons();
  }

  openLobby() {
    sfx.init();
    this.lobbyOrbitYaw = 0.28;
    this.lobbyOrbitPitch = 0.1;
    if (this.playerChar) this.playerChar.root.visible = true;
    this.applyMood();
    this.chooseHeroLook(this.heroLook);
    this.refreshLobbyUI();
    this.setScreenState('lobby');
    this.updateNonPlayingCamera(performance.now());
    if (this.assetsReady) this.renderer.render(this.scene, this.camera);
  }

  refreshLobbyUI() {
    const displayName = getDisplayName(this.playerIdentity);
    const activeHeroLabel = this.heroLook === 'default' ? displayName : this.heroLook;
    this.dom.lobbyHeroBadge.textContent = `3D LOBBY · ${activeHeroLabel}`;
    this.refreshSeasonButtons();
    renderHeroSelector(this.dom.heroSelectorRow, this.heroLook, displayName, (name) => this.chooseHeroLook(name));
  }

  chooseHeroLook(name) {
    this.heroLook = name;
    applyHeroLook(name, this.playerChar, this.squadNPCs, this.castNPCs);
    if (this.screenState === 'lobby') {
      this.refreshLobbyUI();
    }
    if (this.assetsReady) this.renderer.render(this.scene, this.camera);
  }

  initRainSystem() {
    const count = 420;
    const positions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const rx = (Math.random() - 0.5) * 75;
      const ry = Math.random() * 24;
      const rz = (Math.random() - 0.5) * 75;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx - 0.08;
      positions[i * 6 + 4] = ry - 0.72;
      positions[i * 6 + 5] = rz + 0.04;
    }
    this.rainPositions = positions;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xd4e2ec,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
  }

  applyMood() {
    const [top, low, sun, power] = MOODS[this.season - 1] || MOODS[0];
    if (!this.skyDome) {
      this.skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(340, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
          vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `uniform vec3 top,low; varying vec3 p;
            float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
            float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
            void main(){
              vec3 d=normalize(p);
              float y=max(d.y,0.);
              vec3 c=mix(low,top,pow(y,.55));
              vec2 v=d.xz/(y+.22)*2.0;
              float f=.55*n(v)+.28*n(v*2.4)+.17*n(v*5.3);
              c=mix(c,mix(low,vec3(0.92,0.95,0.98),.48),smoothstep(.38,.78,f)*smoothstep(0.,.18,y));
              gl_FragColor=vec4(c,1.);
            }`,
        })
      );
      this.scene.add(this.skyDome);
    }
    const mat = this.skyDome.material;
    mat.uniforms.top.value.set(top);
    mat.uniforms.low.value.set(low);
    this.scene.background = new THREE.Color(low);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(low);
    }
    this.sunLight.color.set(sun);
    this.sunLight.intensity = power;
    const lowMode =
      this.gfxSettings.quality === 'supersmooth' || this.gfxSettings.quality === 'smooth';
    this.hemiLight.intensity = (this.season === 5 ? 0.65 : 1.05) + (lowMode ? 0.18 : 0);
    this.renderer.shadowMap.needsUpdate = true;
  }

  applyGraphicsSettings(next) {
    this.gfxSettings = { ...next };
    const dpr = window.devicePixelRatio || 1;
    const q = this.gfxSettings.quality;
    const isLowPowerTier = q === 'supersmooth' || q === 'smooth';
    let pixelScale = 1.0;
    let fogDensity = 0.0075;
    let shadowMapSize = 1024;

    if (q === 'supersmooth') {
      pixelScale = 0.58;
      fogDensity = 0.011;
      shadowMapSize = 512;
    } else if (q === 'smooth') {
      pixelScale = 0.78;
      fogDensity = 0.009;
      shadowMapSize = 512;
    } else if (q === 'balanced') {
      pixelScale = Math.min(dpr, 1.0);
      fogDensity = 0.0075;
      shadowMapSize = 1024;
    } else if (q === 'hd') {
      pixelScale = Math.min(dpr, 1.3);
      fogDensity = 0.0062;
      shadowMapSize = 1024;
    } else if (q === 'hdr') {
      pixelScale = Math.min(dpr, 1.65);
      fogDensity = 0.0052;
      shadowMapSize = 2048;
    }

    if (this.isSoftwareGl) pixelScale = 1;
    this.maxPresetDpr = pixelScale;
    this.drsPixelRatio = pixelScale;
    this.thermalHighStreak = 0;
    this.thermalLowStreak = 0;
    this.thermalThrottled = false;

    const high = q === 'hd' || q === 'hdr';
    const allowRoomLights = q === 'balanced' || high;

    // Dynamically cap PBR texture resolution (256px on Super Smooth / Smooth, 512px on Balanced+)
    if (this.textures) {
      updateTextureBundleQuality(q, this.renderer.capabilities.getMaxAnisotropy());
    }

    // Automatically disable PMREM reflections and heavy Bloom on Super Smooth / Smooth
    if (this.monsoonEnvTexture) {
      this.scene.environment = isLowPowerTier ? null : this.monsoonEnvTexture;
    }
    this.hemiLight.intensity = (this.season === 5 ? 0.65 : 1.05) + (isLowPowerTier ? 0.18 : 0);
    if (this.bloomPass) {
      this.bloomPass.enabled = Boolean(this.gfxSettings.postProcessing) && !isLowPowerTier;
    }

    if (this.world) {
      for (let i = 0; i < this.world.roomLights.length; i++) {
        const set = this.world.roomLights[i];
        for (let j = 0; j < set.lights.length; j++) {
          set.lights[j].visible = allowRoomLights && set.on;
        }
      }
      for (let i = 0; i < this.world.detailFoliage.length; i++) {
        this.world.detailFoliage[i].visible = q !== 'supersmooth';
      }
    }

    this.renderer.setPixelRatio(pixelScale);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.composer) {
      this.composer.setPixelRatio(pixelScale);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = q === 'hdr' ? 1.12 : 1.04;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = fogDensity;
    }

    const shadowsEnabled = !this.isSoftwareGl && this.gfxSettings.shadows === 'on';
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.renderer.shadowMap.type = high ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.sunLight.castShadow = shadowsEnabled;

    if (shadowsEnabled && this.sunLight.shadow.mapSize.width !== shadowMapSize) {
      this.sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;

    try {
      localStorage.setItem('KLM_GPTC_GFX', JSON.stringify(this.gfxSettings));
    } catch {
      // Ignore storage quota errors
    }
    this.syncSettingsModalUI();
  }

  startMission() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    sfx.init();
    this.chooseSeason(this.season);
    this.refreshTitleTexts();

    this.currentChapterIdx = 0;
    this.elapsedSec = 0;
    this.penaltyCount = 0;
    this.penaltyPulseTimer = 0;
    this.stealthAlert = 0;
    this.speedBoostTimer = 0;
    this.cctvDisabledTimer = 0;
    this.recordedGhostPath = [];
    this.gadgets = { squad: 2, phone: 1, buzzer: 2 };

    this.playerState.x = 0;
    this.playerState.y = 0;
    this.playerState.z = 14;
    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.yaw = Math.PI;
    this.playerState.camYaw = 0;
    this.playerState.camPitch = 0.05;
    this.playerState.isCrouching = false;
    this.playerState.isGrounded = true;

    this.playerChar.root.visible = !this.playerState.firstPerson;
    this.playerChar.root.position.set(0, 0, 14);
    this.playerChar.root.rotation.y = Math.PI;
    this.playerChar.upperBody.position.y = 0.88;
    this.playerChar.upperBody.rotation.set(0, 0, 0);
    this.playerChar.head.rotation.x = 0;
    this.playerChar.pelvis.position.y = 0.86;
    this.playerChar.belt.position.y = 0.92;
    this.playerChar.rightArm.rotation.set(-0.45, 0, -0.24);
    if (this.playerChar.rightArm.elbow) this.playerChar.rightArm.elbow.rotation.x = -0.95;

    this.world.animatedDoors.forEach((d) => {
      d.open = false;
      d.target = 0;
      d.angle = 0;
      this.world.updateDoorMatrix(d);
    });
    this.world.windowObjects.forEach((w) => {
      w.open = false;
      w.angle = 0;
      this.world.updateWindowMatrix(w);
    });
    const allow = ['balanced', 'hd', 'hdr'].includes(this.gfxSettings.quality);
    this.world.roomLights.forEach((set) => {
      set.on = true;
      set.lights.forEach((l) => {
        l.visible = allow;
      });
      set.rockers.forEach((r) => {
        r.rotation.x = -0.22;
      });
    });

    this.rafeekSirNPC.root.position.set(-2.0, 0.3, -20.5);
    this.rafeekSirNPC.root.rotation.y = 0;

    CAST.forEach(([name, from]) => {
      if (this.castNPCs[name]) this.castNPCs[name].root.visible = this.season >= from;
    });
    this.facultyNPCs.forEach((f) => {
      f.speed = f.baseSpeed * (1 + (this.season - 1) * 0.08);
      f.distractedTimer = 0;
    });
    this.ghostChar.root.visible = this.season === 1 && this.topGhostFrames.length > 0;

    this.applyMood();
    this.setChapter(0);
    this.setScreenState('playing');
    const now = performance.now();
    updatePlayerLocomotion(this.playerChar, this.playerState, 0, 0, 0, 0, now);
    this.updateThirdPersonCamera(true, 0);
    if (this.playerChar?.lod) this.playerChar.lod.update(this.camera);
    for (let i = 0; i < this.world.worldLods.length; i++) {
      this.world.worldLods[i].update(this.camera);
    }
    const camPos = this.camera.position;
    for (let i = 0; i < this.world.ceilingFans.length; i++) {
      const fan = this.world.ceilingFans[i];
      const dx = fan.position.x - camPos.x;
      const dz = fan.position.z - camPos.z;
      fan.visible = dx * dx + dz * dz < 484 && !isOccludedByWall(camPos.x, camPos.y, camPos.z, fan.position.x, fan.position.y, fan.position.z, this.world.occluders);
    }
    updateSquadAndRafeek(this.squadNPCs, this.rafeekSirNPC, this.world, this.currentChapterIdx, getFloorHeightAt, 0, now, this.camera, 0);
    updateFacultyPatrols(this.facultyNPCs, this.playerState, this.cctvDisabledTimer, 0, now, this.camera, this.world.occluders, 0);
    this.drawRadar();
    this.updateHUD();
    if (this.assetsReady) this.renderCurrentFrame();
    this.showDialogue({
      speaker: 'Abin',
      msgMl: 'സമയം കളയാനില്ല! ഓറഞ്ച് പോർട്ടിക്കോയ്ക്ക് അടുത്ത് അധ്യാപകർ പട്രോൾ ചെയ്യുന്നുണ്ട്—സൂക്ഷിച്ച് മുന്നോട്ട് വരൂ.',
      msgEn: 'Watch out, faculty patrol ahead on the portico! Keep low.',
    });
    narrator.speak('സമയം കളയാനില്ല! ഓറഞ്ച് പോർട്ടിക്കോയ്ക്ക് അടുത്ത് അബിനും ബിബിൻ രാജും കാത്തുനിൽക്കുന്നുണ്ട്, വേഗം അങ്ങോട്ട് ചെല്ലാം.');
  }

  setChapter(idx) {
    this.currentChapterIdx = idx;
    const ch = this.chapters[idx];
    this.missionBeacon.position.set(ch.target.x, ch.target.y + 1.6, ch.target.z);

    if (this.season === 1) {
      this.isRaining = true;
      this.rainIntensity = idx >= 8 && idx <= 10 ? 1.6 : 1.0;
    } else {
      this.isRaining = this.season === 3 || (this.season === 5 && idx >= 8);
      this.rainIntensity = 1.1;
    }
    if (this.rainLines) this.rainLines.visible = this.isRaining;
    sfx.startRainAmbience(this.isRaining && this.gameRunning);

    if (this.season > 1) {
      const anchor = this.chapters[idx - (idx % 4)];
      const npc = this.castNPCs[anchor.speaker];
      if (npc) npc.root.position.set(anchor.target.x + 1.2, anchor.target.y, anchor.target.z);
    }
    this.updateHUD();
  }

  showDialogue(payload) {
    if (this.dialogueTimer) window.clearTimeout(this.dialogueTimer);
    this.lastDialogue = payload;
    this.renderSubtitle();
    this.dialogueTimer = window.setTimeout(() => {
      this.lastDialogue = null;
      this.renderSubtitle();
    }, payload.duration ?? 5800);
  }

  renderSubtitle() {
    if (!this.lastDialogue || this.subtitlesHidden) {
      this.dom.subtitleBar.classList.add('hidden');
    } else {
      this.dom.subtitleSpeaker.textContent = `${this.lastDialogue.speaker}:`;
      const msg = this.hudLang === 'ml' ? this.lastDialogue.msgMl : this.lastDialogue.msgEn;
      this.dom.subtitleText.textContent = `“${msg}”`;
      this.dom.subtitleBar.classList.remove('hidden');
    }
    this.dom.btnShowSubtitles.classList.toggle('hidden', !this.subtitlesHidden);
  }

  nearestInteractable() {
    let best = null;
    let dist = 2.85;
    for (let i = 0; i < this.world.interactables.length; i++) {
      const item = this.world.interactables[i];
      const d = Math.hypot(this.playerState.x - item.x, this.playerState.z - item.z);
      if (d < dist && Math.abs(this.playerState.y - (item.y || 0)) < 2.2) {
        best = item;
        dist = d;
      }
    }
    return best;
  }

  triggerInteraction() {
    if (!this.gameRunning) return;
    const item = this.nearestInteractable();
    if (item) {
      item.action();
      const actionMl = item.kind === 'door' ? 'വാതിൽ തുറക്കുക / അടയ്ക്കുക' : item.kind === 'window' ? 'ജനൽ തുറക്കുക / അടയ്ക്കുക' : 'ലൈറ്റ് ഓൺ / ഓഫ്';
      this.showDialogue({
        speaker: 'INTERACT',
        msgMl: `${item.label} — ${actionMl}`,
        msgEn: `${item.label} toggled`,
        duration: 1800,
      });
      return;
    }
    handleChapterObjectiveReach(this);
  }

  openVivaQuiz() {
    this.setScreenState('quiz');
    renderQuizModal(this.dom.quizQuestion, this.dom.quizOptions, this.season, this.hudLang, (correct) => {
      this.completeQuiz(correct);
    });
  }

  completeQuiz(correct) {
    if (correct) {
      this.elapsedSec = Math.max(this.season === 1 ? 22 : 0, this.elapsedSec - 10);
      sfx.playWin();
      this.showDialogue({
        speaker: 'Rafeek Sirajudeen',
        msgMl: 'കൃത്യമായ കണക്ഷൻ! -10 സെക്കൻഡ് ബോണസ്. ഇനി വേഗം അടുത്ത സ്റ്റെപ്പിലേക്ക് നീങ്ങൂ!',
        msgEn: 'Spot on! -10s bonus applied. Flip the main bench power switch!',
      });
    } else {
      this.elapsedSec += 5;
      sfx.playAlert();
      this.showDialogue({
        speaker: 'Rafeek Sirajudeen',
        msgMl: 'സൂക്ഷിക്കണം! +5 സെക്കൻഡ് പെനാൽറ്റി. ഞാൻ 3.3V ക്രമീകരിച്ചിട്ടുണ്ട്—ഇനി പവർ ഓൺ ചെയ്യൂ!',
        msgEn: 'Careful! +5s penalty. I corrected the 3.3V rail—throw the power switch!',
      });
    }
    this.setChapter(this.currentChapterIdx + 1);
    this.setScreenState('playing');
  }

  useGadget(kind) {
    if (!this.gameRunning) return;
    const dlg = triggerGadget(kind, {
      gadgets: this.gadgets,
      facultyNPCs: this.facultyNPCs,
      playerState: this.playerState,
      playerIdentity: this.playerIdentity,
      setCctvDisabledTimer: (v) => {
        this.cctvDisabledTimer = v;
      },
    });
    if (dlg) {
      this.showDialogue(dlg);
      this.updateHUD();
    }
  }

  async finishSpeedrun() {
    this.setScreenState('gameover');
    sfx.playWin();
    sfx.startRainAmbience(false);

    const finalTimeSec = Number(this.elapsedSec.toFixed(2));
    const formatted = formatTime(finalTimeSec);
    const { score, rank } = computeScoreAndRank(finalTimeSec, this.penaltyCount);
    const times = saveSeasonTime(this.playerIdentity, this.season, finalTimeSec);
    const totalSec = times.reduce((a, b) => a + b, 0);

    narrator.speak(`അഭിനന്ദനങ്ങൾ ${getDisplayName(this.playerIdentity)}! നിങ്ങൾ ${formatted} സമയം കൊണ്ട് വൈവ വിജയിച്ച് ${score} സ്കോർ നേടിയിരിക്കുന്നു!`);

    this.dom.goTitle.textContent = `സീസൺ ${this.season} പൂർത്തിയായി! ${'★'.repeat(times.length)}`;
    this.dom.goPlayerName.textContent = getDisplayName(this.playerIdentity);
    this.dom.goScore.textContent = String(score);
    this.dom.goTime.textContent = formatted;
    this.dom.goPenalties.textContent = String(this.penaltyCount);
    this.dom.goRank.textContent = rank;
    this.dom.goTotals.textContent = `Season ${formatted} | Total ${formatTime(totalSec)}`;
    this.dom.btnGoNext.classList.toggle('hidden', this.season >= 5);
    this.refreshSeasonButtons();

    if (!this.playerIdentity.userId || this.playerIdentity.isGuest) {
      this.dom.goSyncStatus.textContent = 'Practice mode complete. Login via KLM Esports to sync leaderboard.';
      this.dom.goSyncStatus.style.color = '#2ec4b6';
      return;
    }

    this.dom.goSyncStatus.textContent = 'Syncing score to KLM Esports leaderboard...';
    this.dom.goSyncStatus.style.color = '#ffd27a';

    const payload = {
      gameId: this.playerIdentity.gameId,
      userId: this.playerIdentity.userId,
      name: this.playerIdentity.name,
      ign: this.playerIdentity.ign,
      score,
      playedAt: new Date().toISOString(),
      timeSec: finalTimeSec,
      formattedTime: formatted,
      penalties: this.penaltyCount,
      rank,
      ghostPath: this.season === 1 ? this.recordedGhostPath.slice(0, 180) : [],
      season: this.season,
      stars: times.length,
      seasonTimes: times,
      totalTimeSec: Number(totalSec.toFixed(2)),
    };

    const res = await submitGameScore(payload);
    this.dom.goSyncStatus.textContent = res.syncStatus;
    this.dom.goSyncStatus.style.color = res.syncSuccess ? '#2ec4b6' : '#ffd27a';
    if (res.syncSuccess) {
      this.loadRemoteLeaderboard();
    }
  }

  renderLeaderboard() {
    const localTimes = loadSeasonTimes(this.playerIdentity);
    const rows = this.remoteBoard
      .filter((r) => Array.isArray(r.seasonTimes) && r.userId !== this.playerIdentity.userId)
      .map((r) => ({ n: r.ign || r.name || 'Player', t: r.seasonTimes || [] }));
    rows.push({ n: getDisplayName(this.playerIdentity), t: localTimes });
    const sum = (arr) => arr.reduce((a, b) => a + b, 0);
    rows.sort((a, b) => b.t.length - a.t.length || sum(a.t) - sum(b.t));

    this.dom.lbRows.textContent = '';
    rows.forEach((r, i) => {
      const div = document.createElement('div');
      div.className = 'lb-row';
      div.textContent = `${i + 1}. ${r.n} ${'★'.repeat(r.t.length)} — ${r.t.length ? formatTime(sum(r.t)) : '--'}`;
      this.dom.lbRows.appendChild(div);
    });

    this.dom.lbLocalTimes.textContent = '';
    localTimes.forEach((t, i) => {
      const row = document.createElement('div');
      row.textContent = `Season ${i + 1}: ${formatTime(t)}`;
      this.dom.lbLocalTimes.appendChild(row);
    });
  }

  resolveCameraCollision(pivotX, pivotY, pivotZ, desiredX, desiredY, desiredZ) {
    const out = this._camSafePos;
    const dx = desiredX - pivotX;
    const dy = desiredY - pivotY;
    const dz = desiredZ - pivotZ;
    const totalDist = Math.hypot(dx, dy, dz);
    if (totalDist < 0.01) {
      out.x = desiredX;
      out.y = desiredY;
      out.z = desiredZ;
      return out;
    }

    const steps = 14;
    let safeT = 1.0;
    const colliders = this.world.colliders;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const tx = pivotX + dx * t;
      const ty = pivotY + dy * t;
      const tz = pivotZ + dz * t;
      const ceilY = getCeilingHeightAt(tx, tz, this.playerState.y);
      let inside = false;
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (tx > c.minX - 0.36 && tx < c.maxX + 0.36 && ty > c.minY - 0.36 && ty < c.maxY + 0.36 && tz > c.minZ - 0.36 && tz < c.maxZ + 0.36) {
          inside = true;
          break;
        }
      }
      if (inside || ty > ceilY - 0.35 || ty < 0.35) {
        safeT = Math.max(0.16, (s - 1) / steps);
        break;
      }
    }

    const finalX = pivotX + dx * safeT;
    let finalY = pivotY + dy * safeT;
    const finalZ = pivotZ + dz * safeT;
    const finalCeil = getCeilingHeightAt(finalX, finalZ, this.playerState.y);
    if (finalY > finalCeil - 0.35) finalY = Math.max(this.playerState.y + 0.85, finalCeil - 0.35);
    if (finalY < this.playerState.y + 0.45) finalY = this.playerState.y + 0.45;
    out.x = finalX;
    out.y = finalY;
    out.z = finalZ;
    return out;
  }

  ensureRadarBackground(size) {
    if (this._radarBgCanvas && this._radarBgCanvas.width === size) return this._radarBgCanvas;
    const bg = document.createElement('canvas');
    bg.width = size;
    bg.height = size;
    const g = bg.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = size / 2 - 4;

    g.save();
    g.beginPath();
    g.arc(cx, cy, rOuter, 0, Math.PI * 2);
    g.clip();
    const bgGrad = g.createRadialGradient(cx, cy, 4, cx, cy, rOuter);
    bgGrad.addColorStop(0, 'rgba(20, 32, 42, 0.88)');
    bgGrad.addColorStop(1, 'rgba(10, 18, 26, 0.94)');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, size, size);

    g.strokeStyle = 'rgba(140, 195, 230, 0.18)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, rOuter * 0.36, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, rOuter * 0.68, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(cx - rOuter, cy);
    g.lineTo(cx + rOuter, cy);
    g.moveTo(cx, cy - rOuter);
    g.lineTo(cx, cy + rOuter);
    g.stroke();
    g.restore();

    g.strokeStyle = 'rgba(176, 212, 232, 0.6)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(cx, cy, rOuter, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#d8e6f2';
    g.font = 'bold 9px "Barlow Condensed", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', cx, 9);
    g.fillText('S', cx, size - 9);
    g.fillText('W', 9, cy);
    g.fillText('E', size - 9, cy);

    this._radarBgCanvas = bg;
    return bg;
  }

  drawRadar() {
    const canvas = this.dom.radarCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const rOuter = size / 2 - 4;
    const scale = (size / 116) * 1.12;

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(this.ensureRadarBackground(size), 0, 0);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - 1, 0, Math.PI * 2);
    ctx.clip();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.playerState.camYaw);
    const fovGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rOuter * 0.72);
    fovGrad.addColorStop(0, 'rgba(116, 204, 244, 0.42)');
    fovGrad.addColorStop(1, 'rgba(116, 204, 244, 0.02)');
    ctx.fillStyle = fovGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rOuter * 0.72, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8ad8ff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const ch = this.chapters[this.currentChapterIdx];
    if (ch) {
      const ox = (ch.target.x - this.playerState.x) * scale;
      const oz = (ch.target.z - this.playerState.z) * scale;
      const dObj = Math.hypot(ox, oz);
      const maxR = rOuter - 7;
      const f = dObj > maxR ? maxR / dObj : 1;
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(cx + ox * f, cy + oz * f, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 210, 122, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (let i = 0; i < this.facultyNPCs.length; i++) {
      const fac = this.facultyNPCs[i];
      const fx = (fac.root.position.x - this.playerState.x) * scale;
      const fz = (fac.root.position.z - this.playerState.z) * scale;
      if (Math.hypot(fx, fz) < rOuter - 5) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx + fx, cy + fz, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  updateHUD() {
    const c = this._hudCache;
    const ch = this.chapters[this.currentChapterIdx];
    const isMl = this.hudLang === 'ml';
    if (ch) {
      const chTitle = isMl ? ch.titleMl : ch.titleEn;
      const chObj = isMl ? ch.objectiveMl : ch.objectiveEn;
      if (c.chapter !== chTitle) {
        c.chapter = chTitle;
        this.dom.hudChapterTitle.textContent = chTitle;
      }
      if (c.objective !== chObj) {
        c.objective = chObj;
        this.dom.hudObjective.textContent = chObj;
      }
    }

    const timerText = formatTime(this.elapsedSec);
    if (c.timer !== timerText) {
      c.timer = timerText;
      this.dom.hudTimer.textContent = timerText;
    }
    const penOn = this.penaltyPulseTimer > 0;
    if (c.penalty !== penOn) {
      c.penalty = penOn;
      this.dom.hudTimer.classList.toggle('penalty', penOn);
    }

    const weatherText = isMl
      ? this.isRaining
        ? 'കാലാവസ്ഥ: മഴ (തെന്നുന്ന പ്രതലം)'
        : 'കാലാവസ്ഥ: തെളിഞ്ഞത്'
      : this.isRaining
        ? 'WEATHER: MONSOON RAIN'
        : 'WEATHER: CLEAR SKY';
    if (c.weather !== weatherText) {
      c.weather = weatherText;
      this.dom.hudWeather.textContent = weatherText;
    }

    const fpsText = `${this.currentFps} FPS`;
    if (c.fps !== fpsText) {
      c.fps = fpsText;
      this.dom.hudFps.textContent = fpsText;
    }
    const fpsColor = this.currentFps >= 45 ? '#e2eef8' : this.currentFps >= 28 ? '#ffd27a' : '#ef4444';
    if (c.fpsColor !== fpsColor) {
      c.fpsColor = fpsColor;
      this.dom.hudFps.style.color = fpsColor;
    }

    const pct = Math.round(this.stealthAlert);
    const chaya = this.speedBoostTimer > 0;
    const cctv = this.cctvDisabledTimer > 0;
    const statusVisible = pct > 0 || chaya || cctv;
    if (c.statusVisible !== statusVisible) {
      c.statusVisible = statusVisible;
      this.dom.hudStatusChips.classList.toggle('hidden', !statusVisible);
    }
    if (c.detectPct !== pct) {
      const wasVisible = c.detectPct > 0;
      const isVisible = pct > 0;
      if (wasVisible !== isVisible) {
        this.dom.chipDetect.classList.toggle('hidden', !isVisible);
      }
      if (isVisible) {
        this.dom.detectFill.style.width = `${pct}%`;
        this.dom.detectFill.style.backgroundColor = pct > 65 ? '#ef4444' : '#e0a030';
        this.dom.detectPct.textContent = `${pct}%`;
      }
      c.detectPct = pct;
    }
    if (c.chaya !== chaya) {
      c.chaya = chaya;
      this.dom.chipChaya.classList.toggle('hidden', !chaya);
    }
    if (c.cctv !== cctv) {
      c.cctv = cctv;
      this.dom.chipCctv.classList.toggle('hidden', !cctv);
    }
    if (cctv) {
      const cctvText = `CCTV JAM ${Math.ceil(this.cctvDisabledTimer)}s`;
      if (c.cctvText !== cctvText) {
        c.cctvText = cctvText;
        this.dom.chipCctv.textContent = cctvText;
      }
    }

    if (c.lang !== this.hudLang) {
      c.lang = this.hudLang;
      this.dom.lblCrouch.textContent = isMl ? 'കുനിയുക' : 'CROUCH';
      this.dom.lblInteract.textContent = isMl ? 'സംസാരിക്കുക / വാതിൽ' : 'INTERACT / DOOR';
      this.dom.lblSquad.textContent = isMl ? 'കൂട്ടുകാരുടെ സഹായം' : 'SQUAD ASSIST';
      this.dom.lblCctv.textContent = isMl ? 'CCTV ജാം' : 'CCTV JAM';
      this.dom.lblBuzzer.textContent = isMl ? 'ബസർ' : 'BUZZER';
      this.dom.lblJump.textContent = isMl ? 'ചാടുക' : 'JUMP';
    }

    const sqT = `[1] · ${this.gadgets.squad}`;
    const phT = `[2] · ${this.gadgets.phone}`;
    const bzT = `[3] · ${this.gadgets.buzzer}`;
    if (c.squadText !== sqT) {
      c.squadText = sqT;
      this.dom.cntSquad.textContent = sqT;
    }
    if (c.phoneText !== phT) {
      c.phoneText = phT;
      this.dom.cntCctv.textContent = phT;
    }
    if (c.buzzerText !== bzT) {
      c.buzzerText = bzT;
      this.dom.cntBuzzer.textContent = bzT;
    }
    if (c.crouch !== this.playerState.isCrouching) {
      c.crouch = this.playerState.isCrouching;
      this.dom.actCrouch.classList.toggle('crouch-on', this.playerState.isCrouching);
    }

    const item = this.world ? this.nearestInteractable() : null;
    let hintText = '';
    if (item) {
      hintText = isMl
        ? `${item.label} (${item.kind === 'door' ? 'തുറക്കുക' : item.kind === 'window' ? 'ജനൽ' : 'സ്വിച്ച്'})`
        : `${item.label} [E]`;
    } else if (ch) {
      const dist = Math.hypot(this.playerState.x - ch.target.x, this.playerState.z - ch.target.z);
      if (dist < 4.5 && Math.abs(this.playerState.y - ch.target.y) < 2.5) {
        hintText = isMl ? `${ch.speaker} — സംസാരിക്കുക [E]` : `INTERACT: ${ch.speakerEn.toUpperCase()} [E]`;
      }
    }

    if (c.hint !== hintText) {
      c.hint = hintText;
      const hasHint = Boolean(hintText);
      this.dom.actInteract.classList.toggle('interact-ready', hasHint);
      this.dom.hudInteractPill.classList.toggle('hidden', !hasHint);
      if (hasHint) this.dom.hudInteractPill.textContent = hintText;
    }
  }

  scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this._boundSoftwareTick);
    } else {
      this.frameId = requestAnimationFrame(this._boundTick);
    }
  }

  afterDraw(cb) {
    try {
      const gl = this.renderer.getContext();
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter?.(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync?.(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  tick(now) {
    if (this.disposed) return;

    const targetInterval =
      this.isSoftwareGl || this.gfxSettings.fps >= 120 ? 0 : (1000 / this.gfxSettings.fps) * 0.92;
    const rawElapsedMs = now - this.lastFrameTime;
    if (targetInterval > 0 && rawElapsedMs < targetInterval) {
      this.frameId = requestAnimationFrame(this._boundTick);
      return;
    }

    const dt = Math.min(Math.max(rawElapsedMs / 1000, 0.001), 0.05);
    this.lastFrameTime = now;
    this.frameCounter++;

    const world = this.world;
    if (world) {
      world.windUniform.value = now * 0.0016;
      const fans = world.ceilingFans;
      const camPosFan = this.camera.position;
      const checkFanVis = this.frameCounter % 4 === 0;
      for (let i = 0; i < fans.length; i++) {
        const fan = fans[i];
        if (checkFanVis) {
          const fdx = fan.position.x - camPosFan.x;
          const fdz = fan.position.z - camPosFan.z;
          fan.visible =
            fdx * fdx + fdz * fdz < 484 &&
            !isOccludedByWall(camPosFan.x, camPosFan.y, camPosFan.z, fan.position.x, fan.position.y, fan.position.z, world.occluders);
        }
        if (fan.visible) fan.rotation.y += 6.5 * dt;
      }

      const doors = world.animatedDoors;
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        const diff = d.target - d.angle;
        if (Math.abs(diff) > 0.002) {
          d.angle += diff * Math.min(1, dt * 5.5);
          world.updateDoorMatrix(d);
          const a = d.angle;
          const w = d.width;
          const cx = d.x - d.width / 2;
          const cz = d.z;
          const ex = cx + Math.cos(a) * w;
          const ez = cz - Math.sin(a) * w;
          const pad = d.open ? 0.12 : 0.1;
          d.collider.minX = Math.min(cx, ex) - pad;
          d.collider.maxX = Math.max(cx, ex) + pad;
          d.collider.minZ = Math.min(cz, ez) - pad;
          d.collider.maxZ = Math.max(cz, ez) + pad;
          if (d.open && Math.abs(d.angle) > 0.65) {
            d.collider.minX = d.x - d.width / 2 - 0.04;
            d.collider.maxX = d.x - d.width / 2 + 0.08;
            d.collider.minZ = d.z - 0.1;
            d.collider.maxZ = d.z + 0.1;
          }
        }
      }

      const windows = world.windowObjects;
      for (let i = 0; i < windows.length; i++) {
        const wObj = windows[i];
        const targetAng = wObj.open ? 0.78 : 0;
        const wDiff = targetAng - wObj.angle;
        if (Math.abs(wDiff) > 0.002) {
          wObj.angle += wDiff * Math.min(1, dt * 4);
          world.updateWindowMatrix(wObj);
        }
      }

      // Stagger world THREE.LOD updates & seated student NPC distance + wall occlusion throttling (20Hz)
      const worldLods = world.worldLods;
      for (let i = this.frameCounter % 2; i < worldLods.length; i += 2) {
        worldLods[i].update(this.camera);
      }

      if (this.frameCounter % 3 === 0) {
        const camPos = this.camera.position;
        const students = world.studentNPCs;
        for (let i = 0; i < students.length; i++) {
          const st = students[i];
          const nx = st.npc.root.position.x;
          const ny = st.npc.root.position.y + 1.0;
          const nz = st.npc.root.position.z;
          const distSq = (nx - camPos.x) ** 2 + (nz - camPos.z) ** 2;
          const near = distSq < 576;
          const visible = near && !isOccludedByWall(camPos.x, camPos.y, camPos.z, nx, ny, nz, world.occluders);
          st.npc.root.visible = visible;
          if (visible) {
            if (st.npc.lod) st.npc.lod.update(this.camera);
            if (distSq < 256) {
              const t = now * 0.001 + st.phase;
              st.npc.upperBody.position.y = 0.88 + Math.sin(t * 1.35) * 0.018;
              st.npc.head.rotation.x = Math.sin(t * 0.75) * 0.045;
            }
          }
        }
      }
    }

    if (this.rainLines && this.rainPositions && (this.isRaining || this.screenState === 'title' || this.screenState === 'lobby')) {
      this.rainLines.visible = true;
      const fallSpeed = 21 * this.rainIntensity;
      const rainPos = this.rainPositions;
      for (let i = 0; i < rainPos.length; i += 6) {
        rainPos[i + 1] -= fallSpeed * dt;
        rainPos[i + 4] -= fallSpeed * dt;
        rainPos[i] -= 1.4 * dt;
        rainPos[i + 3] -= 1.4 * dt;
        if (rainPos[i + 1] < 0) {
          const rx = this.playerState.x + (Math.random() - 0.5) * 58;
          const ry = 18 + Math.random() * 8;
          const rz = this.playerState.z + (Math.random() - 0.5) * 58 - 6;
          rainPos[i] = rx;
          rainPos[i + 1] = ry;
          rainPos[i + 2] = rz;
          rainPos[i + 3] = rx - 0.08;
          rainPos[i + 4] = ry - 0.72;
          rainPos[i + 5] = rz + 0.04;
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    // FPS measurement + Aggressive Dynamic Resolution Scaling & Thermal Guard
    this.fpsFrames++;
    if (now - this.fpsLastCheck >= 750 && this.fpsFrames >= 2) {
      this.currentFps = Math.max(1, Math.round((this.fpsFrames * 1000) / (now - this.fpsLastCheck)));
      this.fpsFrames = 0;
      this.fpsLastCheck = now;
    }

    if (this.gameRunning && !this.isSoftwareGl && rawElapsedMs < 120) {
      this.drsSampleAccum += rawElapsedMs;
      this.drsSampleCount++;
      if (this.drsSampleAccum >= 350 && this.drsSampleCount >= 4) {
        const avgFrameMs = this.drsSampleAccum / this.drsSampleCount;
        this.drsSampleAccum = 0;
        this.drsSampleCount = 0;

        const nextRatio = stepDynamicPixelRatio(this.drsPixelRatio, avgFrameMs, this.maxPresetDpr, 0.5);
        if (nextRatio !== this.drsPixelRatio) {
          this.drsPixelRatio = nextRatio;
          this.renderer.setPixelRatio(nextRatio);
          if (this.composer) this.composer.setPixelRatio(nextRatio);
        }

        if (avgFrameMs > 24) {
          this.thermalHighStreak++;
          this.thermalLowStreak = 0;
          if (this.thermalHighStreak >= 4 && !this.thermalThrottled) {
            this.thermalThrottled = true;
          }
        } else if (avgFrameMs < 15 && this.thermalThrottled) {
          this.thermalLowStreak++;
          this.thermalHighStreak = 0;
          if (this.thermalLowStreak >= 6) {
            this.thermalThrottled = false;
          }
        } else {
          this.thermalHighStreak = 0;
        }
      }
    }

    if (this.gameRunning) {
      this.updateSimulation(dt, now);
    } else if (this.assetsReady) {
      this.updateNonPlayingCamera(now, dt);
    }
    if (this.playerChar && this.playerChar.lod) {
      this.playerChar.lod.update(this.camera);
    }

    this.renderCurrentFrame();
    this.scheduleNextFrame();
  }

  renderCurrentFrame() {
    const allowPostProcess =
      !this.isSoftwareGl &&
      !this.thermalThrottled &&
      this.composer &&
      this.gfxSettings.postProcessing &&
      this.gfxSettings.quality !== 'supersmooth' &&
      this.gfxSettings.quality !== 'smooth';

    if (allowPostProcess) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  updateNonPlayingCamera(now, dt = 0.016) {
    const t = now * 0.001;
    if (this.screenState === 'lobby') {
      updateLobbyCharacterPose(this.playerChar, now);
      if (!this.isMouseDragging) this.lobbyOrbitYaw += 0.24 * dt;
      const orbitAngle = this.lobbyOrbitYaw;
      const dist = 2.95;
      this.camera.position.set(
        Math.sin(orbitAngle) * dist,
        1.38 + this.lobbyOrbitPitch * 1.6,
        6.5 + Math.cos(orbitAngle) * dist
      );
      this.camera.lookAt(0, 1.04, 6.5);
    } else if (['title', 'loading', 'guest_lock'].includes(this.screenState)) {
      const cx = Math.sin(t * 0.25) * 3.8;
      const cz = 18.2 + Math.cos(t * 0.2) * 1.4;
      this.playerChar.root.position.set(0, 0, 14);
      this.playerChar.root.rotation.y = Math.PI;
      this.playerChar.upperBody.position.y = 0.89 + Math.sin(t * 2.0) * 0.01;
      this.camera.position.set(cx, 2.25, cz);
      this.camera.lookAt(0, 1.7, -4);
    }
  }

  updateSimulation(dt, now) {
    this.elapsedSec += dt;
    if (this.penaltyPulseTimer > 0) this.penaltyPulseTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;
    if (this.cctvDisabledTimer > 0) this.cctvDisabledTimer -= dt;

    let moveForward = 0;
    let moveRight = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) moveForward += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) moveForward -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) moveRight += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) moveRight -= 1;

    if (Math.abs(this.joyVector.x) > 0.08 || Math.abs(this.joyVector.y) > 0.08) {
      moveForward = -this.joyVector.y;
      moveRight = this.joyVector.x;
    }

    const inputMag = Math.min(1, Math.hypot(moveForward, moveRight));
    const baseSpeed = this.playerState.isCrouching ? 3.5 : this.speedBoostTimer > 0 ? 8.6 : 6.5;
    const friction = this.isRaining ? 7.2 : 14.0;

    const sinY = Math.sin(this.playerState.camYaw);
    const cosY = Math.cos(this.playerState.camYaw);
    const targetVx = (-sinY * moveForward + cosY * moveRight) * baseSpeed;
    const targetVz = (-cosY * moveForward - sinY * moveRight) * baseSpeed;

    this.playerState.vx += (targetVx - this.playerState.vx) * Math.min(1, friction * dt);
    this.playerState.vz += (targetVz - this.playerState.vz) * Math.min(1, friction * dt);

    const nextPos = resolveHorizontalCollisions(
      this.playerState.x + this.playerState.vx * dt,
      this.playerState.z + this.playerState.vz * dt,
      this.playerState.y,
      this.world.colliders,
      0.38,
      this._colOut
    );
    this.playerState.x = nextPos.x;
    this.playerState.z = nextPos.z;

    const floorY = getFloorHeightAt(this.playerState.x, this.playerState.z, this.playerState.y);
    const ceilY = getCeilingHeightAt(this.playerState.x, this.playerState.z, this.playerState.y);
    const playerHeadH = this.playerState.isCrouching ? 1.15 : 1.75;

    if (this.playerState.isGrounded && this.playerState.vy <= 0 && Math.abs(floorY - this.playerState.y) < 0.85) {
      this.playerState.y = floorY;
      this.playerState.vy = 0;
    } else {
      this.playerState.vy -= 18.5 * dt;
      this.playerState.y += this.playerState.vy * dt;
      if (this.playerState.y + playerHeadH > ceilY) {
        this.playerState.y = ceilY - playerHeadH;
        if (this.playerState.vy > 0) this.playerState.vy = 0;
      }
      if (this.playerState.y <= floorY) {
        this.playerState.y = floorY;
        this.playerState.vy = 0;
        this.playerState.isGrounded = true;
      }
    }

    const hSpeed = Math.hypot(this.playerState.vx, this.playerState.vz);
    if (this.playerState.isGrounded && hSpeed > 1.2) {
      this.stepAccum += hSpeed * dt;
      if (this.stepAccum > 2.35) {
        this.stepAccum = 0;
        sfx.playStep(this.isRaining);
      }
    }

    const ch = this.chapters[this.currentChapterIdx];
    if (
      ch &&
      Math.hypot(this.playerState.x - ch.target.x, this.playerState.z - ch.target.z) < 2.2 &&
      Math.abs(this.playerState.y - ch.target.y) < 1.8
    ) {
      this.triggerInteraction();
    }

    updatePlayerLocomotion(this.playerChar, this.playerState, hSpeed, inputMag, moveRight, this.speedBoostTimer, now);
    updateSquadAndRafeek(
      this.squadNPCs,
      this.rafeekSirNPC,
      this.world,
      this.currentChapterIdx,
      getFloorHeightAt,
      dt,
      now,
      this.camera,
      this.frameCounter
    );

    const maxAlertThisFrame = updateFacultyPatrols(
      this.facultyNPCs,
      this.playerState,
      this.cctvDisabledTimer,
      dt,
      now,
      this.camera,
      this.world.occluders,
      this.frameCounter
    );
    if (maxAlertThisFrame > 0) {
      this.stealthAlert = Math.min(100, this.stealthAlert + maxAlertThisFrame * dt * 1.4);
      if (this.stealthAlert >= 100) {
        this.stealthAlert = 0;
        this.penaltyCount++;
        this.penaltyPulseTimer = 0.5;
        this.elapsedSec += 8.0;
        sfx.playAlert();
        this.showDialogue({
          speaker: 'Faculty Alert!',
          msgMl: '+8 സെക്കൻഡ് പെനാൽറ്റി! അധ്യാപകർ കാണാതിരിക്കാൻ കുനിഞ്ഞു നടക്കുകയോ കൂട്ടുകാരുടെ സഹായം തേടുകയോ ചെയ്യുക.',
          msgEn: 'Spotted by faculty! +8s penalty. Keep crouched [C] or trigger Squad Assist [1].',
        });
        const safePush = resolveHorizontalCollisions(
          this.playerState.x,
          this.playerState.z + 3.5,
          this.playerState.y,
          this.world.colliders,
          0.38,
          this._colOut
        );
        this.playerState.x = safePush.x;
        this.playerState.z = safePush.z;
      }
    } else {
      this.stealthAlert = Math.max(0, this.stealthAlert - 42 * dt);
    }

    this.ghostSampleAccum += dt;
    if (this.ghostSampleAccum >= 0.25) {
      this.ghostSampleAccum = 0;
      this.recordedGhostPath.push([
        Math.round(this.playerState.x * 10) / 10,
        Math.round(this.playerState.y * 10) / 10,
        Math.round(this.playerState.z * 10) / 10,
      ]);
      if (this.topGhostFrames.length > 0 && this.ghostChar.root.visible) {
        const frameIdx = Math.min(this.topGhostFrames.length - 1, Math.floor(this.elapsedSec / 0.25));
        const gf = this.topGhostFrames[frameIdx];
        if (gf) this.ghostChar.root.position.set(gf[0], gf[1], gf[2]);
      }
    }

    this.missionBeacon.rotation.y += 1.8 * dt;

    if (this.playerState.firstPerson) {
      this.camera.position.set(this.playerState.x, this.playerState.y + (this.playerState.isCrouching ? 1.15 : 1.62), this.playerState.z);
      const lookX = this.playerState.x - Math.sin(this.playerState.camYaw) * 10;
      const lookZ = this.playerState.z - Math.cos(this.playerState.camYaw) * 10;
      this.camera.lookAt(lookX, this.camera.position.y - Math.tan(this.playerState.camPitch) * 6, lookZ);
    } else {
      const camBobY = hSpeed > 0.6 ? Math.sin(now * 0.026) * 0.04 : 0;
      this.updateThirdPersonCamera(false, camBobY, dt);
    }

    // Throttle non-critical DOM + radar updates to ~12.5 Hz (0.08s)
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.drawRadar();
      this.updateHUD();
    }
  }

  updateThirdPersonCamera(snap, camBobY = 0, dt = 0.016) {
    if (this.playerState.firstPerson) return;
    const camDist = this.playerState.isCrouching ? 2.95 : 3.25;
    const camHeight = (this.playerState.isCrouching ? 1.38 : 1.72) + this.playerState.camPitch * 2.2 + camBobY;
    const shoulderOffset = 0.5;
    const rightX = Math.cos(this.playerState.camYaw) * shoulderOffset;
    const rightZ = -Math.sin(this.playerState.camYaw) * shoulderOffset;

    const pivotX = this.playerState.x + rightX * 0.55;
    const pivotY = this.playerState.y + (this.playerState.isCrouching ? 1.0 : 1.44);
    const pivotZ = this.playerState.z + rightZ * 0.55;

    const rawCamX = this.playerState.x + Math.sin(this.playerState.camYaw) * camDist + rightX;
    const rawCamY = this.playerState.y + camHeight;
    const rawCamZ = this.playerState.z + Math.cos(this.playerState.camYaw) * camDist + rightZ;

    const safeCam = this.resolveCameraCollision(pivotX, pivotY, pivotZ, rawCamX, rawCamY, rawCamZ);
    this._camTargetVec.set(safeCam.x, safeCam.y, safeCam.z);

    if (snap) {
      this.camera.position.copy(this._camTargetVec);
    } else {
      const dampAlpha = 1 - Math.exp(-12 * dt);
      this.camera.position.lerp(this._camTargetVec, dampAlpha);
    }

    const lookAheadDist = 9.0;
    this._lookVec.set(
      pivotX - Math.sin(this.playerState.camYaw) * lookAheadDist,
      pivotY + 0.35 - Math.sin(this.playerState.camPitch) * 3.8,
      pivotZ - Math.cos(this.playerState.camYaw) * lookAheadDist
    );
    this.camera.lookAt(this._lookVec);
  }

  openSettings(tab = 'settings') {
    this.settingsOpen = true;
    const isGfx = tab === 'graphics';
    this.dom.tabSettingsBtn.classList.toggle('active', !isGfx);
    this.dom.tabGraphicsBtn.classList.toggle('active', isGfx);
    this.dom.panelSettings.classList.toggle('hidden', isGfx);
    this.dom.panelGraphics.classList.toggle('hidden', !isGfx);
    this.syncSettingsModalUI();
    this.dom.settingsModal.classList.remove('hidden');
    if (this.screenState === 'playing') this.setScreenState('paused');
  }

  closeSettings() {
    this.settingsOpen = false;
    this.dom.settingsModal.classList.add('hidden');
    if (this.screenState === 'paused') this.setScreenState('playing');
  }

  syncSettingsModalUI() {
    this.dom.settingsModal.querySelectorAll('[data-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === this.hudLang);
    });
    this.dom.settingsModal.querySelectorAll('[data-voice]').forEach((b) => {
      b.classList.toggle('active', (b.dataset.voice === 'on') === this.voiceEnabled);
    });
    this.dom.settingsModal.querySelectorAll('[data-touch]').forEach((b) => {
      b.classList.toggle('active', b.dataset.touch === this.touchMode);
    });
    this.dom.settingsModal.querySelectorAll('[data-fpp]').forEach((b) => {
      b.classList.toggle('active', (b.dataset.fpp === 'true') === this.playerState.firstPerson);
    });
    this.dom.settingsModal.querySelectorAll('[data-quality]').forEach((b) => {
      b.classList.toggle('active', b.dataset.quality === this.gfxSettings.quality);
    });
    this.dom.settingsModal.querySelectorAll('[data-fps]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.fps) === this.gfxSettings.fps);
    });
    this.dom.settingsModal.querySelectorAll('[data-shadows]').forEach((b) => {
      b.classList.toggle('active', b.dataset.shadows === this.gfxSettings.shadows);
    });
    this.dom.settingsModal.querySelectorAll('[data-pp]').forEach((b) => {
      b.classList.toggle('active', (b.dataset.pp === 'true') === Boolean(this.gfxSettings.postProcessing));
    });
  }

  refreshTouchVisibility() {
    const show =
      this.touchMode === 'ON' ||
      (this.touchMode === 'AUTO' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
    this.dom.touchControlsLayer.classList.toggle('hidden', !show);
  }

  bindDOM() {
    this.stopPortalAuthListener = listenKlmPortalAuth(
      () => this.playerIdentity,
      (nextId) => {
        this.playerIdentity = nextId;
        this.refreshTitleTexts();
        this.refreshSeasonButtons();
        if (evaluateAuthLock(nextId) && this.screenState === 'guest_lock') {
          this.setScreenState('title');
          this.chooseSeason(this.season);
        }
      }
    );

    this.dom.btnPractice.addEventListener('click', () => {
      this.playerIdentity = { ...this.playerIdentity, isGuest: false, name: 'PLAYER' };
      this.refreshTitleTexts();
      this.refreshSeasonButtons();
      this.setScreenState('title');
    });

    this.dom.btnEnterLobby.addEventListener('click', () => this.openLobby());
    this.dom.btnQuickStart.addEventListener('click', () => this.startMission());
    this.dom.btnTitleLeaderboard.addEventListener('click', () => {
      this.leaderboardOpen = true;
      this.renderLeaderboard();
      this.dom.leaderboardModal.classList.remove('hidden');
    });
    this.dom.btnTitleSettings.addEventListener('click', () => this.openSettings('settings'));

    this.dom.btnLobbyBack.addEventListener('click', () => this.setScreenState('title'));
    this.dom.btnLobbySettings.addEventListener('click', () => this.openSettings('settings'));
    this.dom.btnLobbyGraphics.addEventListener('click', () => this.openSettings('graphics'));
    this.dom.btnLobbyLeaderboard.addEventListener('click', () => {
      this.leaderboardOpen = true;
      this.renderLeaderboard();
      this.dom.leaderboardModal.classList.remove('hidden');
    });
    this.dom.btnLobbyStart.addEventListener('click', () => this.startMission());

    this.dom.btnReadObjective.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const ch = this.chapters[this.currentChapterIdx];
      if (ch) narrator.speak(ch.objectiveMl, true);
    });
    this.dom.btnHudSettings.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.openSettings('settings');
    });
    this.dom.hudInteractPill.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.triggerInteraction();
    });
    this.dom.btnReplayVoice.addEventListener('click', (e) => {
      e.currentTarget.blur();
      narrator.replay();
    });
    this.dom.btnHideSubtitles.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.subtitlesHidden = true;
      this.renderSubtitle();
    });
    this.dom.btnShowSubtitles.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.subtitlesHidden = false;
      this.renderSubtitle();
    });

    this.dom.actCrouch.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.playerState.isCrouching = !this.playerState.isCrouching;
      this.updateHUD();
    });
    this.dom.actInteract.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.triggerInteraction();
    });
    this.dom.actSquad.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.useGadget('squad');
    });
    this.dom.actCctv.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.useGadget('phone');
    });
    this.dom.actBuzzer.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.useGadget('buzzer');
    });
    this.dom.actJump.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (this.playerState.isGrounded && this.gameRunning) {
        this.playerState.vy = 6.8;
        this.playerState.isGrounded = false;
        sfx.playJump();
      }
    });

    // Settings & Graphics modal events
    this.dom.tabSettingsBtn.addEventListener('click', () => this.openSettings('settings'));
    this.dom.tabGraphicsBtn.addEventListener('click', () => this.openSettings('graphics'));
    this.dom.btnSaveSettings.addEventListener('click', () => this.closeSettings());

    this.dom.settingsModal.querySelectorAll('[data-lang]').forEach((b) => {
      b.addEventListener('click', () => {
        this.hudLang = b.dataset.lang;
        this.syncSettingsModalUI();
        this.renderSubtitle();
        this.updateHUD();
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-voice]').forEach((b) => {
      b.addEventListener('click', () => {
        this.voiceEnabled = b.dataset.voice === 'on';
        narrator.setEnabled(this.voiceEnabled);
        this.syncSettingsModalUI();
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-touch]').forEach((b) => {
      b.addEventListener('click', () => {
        this.touchMode = b.dataset.touch;
        this.refreshTouchVisibility();
        this.syncSettingsModalUI();
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-fpp]').forEach((b) => {
      b.addEventListener('click', () => {
        this.playerState.firstPerson = b.dataset.fpp === 'true';
        if (this.playerChar) this.playerChar.root.visible = !this.playerState.firstPerson;
        this.syncSettingsModalUI();
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-quality]').forEach((b) => {
      b.addEventListener('click', () => {
        this.applyGraphicsSettings({ ...this.gfxSettings, quality: b.dataset.quality });
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-fps]').forEach((b) => {
      b.addEventListener('click', () => {
        this.applyGraphicsSettings({ ...this.gfxSettings, fps: Number(b.dataset.fps) });
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-shadows]').forEach((b) => {
      b.addEventListener('click', () => {
        this.applyGraphicsSettings({ ...this.gfxSettings, shadows: b.dataset.shadows });
      });
    });
    this.dom.settingsModal.querySelectorAll('[data-pp]').forEach((b) => {
      b.addEventListener('click', () => {
        this.applyGraphicsSettings({ ...this.gfxSettings, postProcessing: b.dataset.pp === 'true' });
      });
    });

    // GameOver & Leaderboard modals
    this.dom.btnGoNext.addEventListener('click', () => {
      this.chooseSeason(Math.min(5, this.season + 1));
      this.startMission();
    });
    this.dom.btnGoAgain.addEventListener('click', () => this.startMission());
    this.dom.btnGoLeaderboard.addEventListener('click', () => {
      this.leaderboardOpen = true;
      this.renderLeaderboard();
      this.dom.leaderboardModal.classList.remove('hidden');
    });
    this.dom.btnLbClose.addEventListener('click', () => {
      this.leaderboardOpen = false;
      this.dom.leaderboardModal.classList.add('hidden');
    });

    // Touch Joystick + Camera Touch Zone
    const updateJoy = (cx, cy) => {
      const rect = this.dom.joyZone.getBoundingClientRect();
      const maxR = 40;
      let dx = cx - (rect.left + rect.width / 2);
      let dy = cy - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.dom.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joyVector.x = dx / maxR;
      this.joyVector.y = dy / maxR;
    };
    const resetJoy = () => {
      this.joyTouchId = null;
      this.dom.joyKnob.style.transform = 'translate(0px, 0px)';
      this.joyVector.x = 0;
      this.joyVector.y = 0;
    };

    this.dom.joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      this.joyTouchId = t.identifier;
      updateJoy(t.clientX, t.clientY);
    }, { passive: false });
    this.dom.joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          updateJoy(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
        }
      }
    }, { passive: false });
    this.dom.joyZone.addEventListener('touchend', resetJoy);
    this.dom.joyZone.addEventListener('touchcancel', resetJoy);

    this.dom.camTouchZone.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      this.camTouchId = t.identifier;
      this.lastTouchCam = { x: t.clientX, y: t.clientY };
    });
    this.dom.camTouchZone.addEventListener('touchmove', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.camTouchId) {
          const dx = t.clientX - this.lastTouchCam.x;
          const dy = t.clientY - this.lastTouchCam.y;
          this.lastTouchCam = { x: t.clientX, y: t.clientY };
          this.playerState.camYaw -= dx * 0.007;
          this.playerState.camPitch = Math.max(-0.18, Math.min(0.65, this.playerState.camPitch + dy * 0.005));
        }
      }
    });
    this.dom.camTouchZone.addEventListener('touchend', () => {
      this.camTouchId = null;
    });

    // Keyboard & Pointer Look Events
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (this.screenState === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.openLobby();
        return;
      }
      if (this.screenState === 'lobby' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.startMission();
        return;
      }
      if (e.code === 'Escape' || (this.screenState === 'playing' && e.code === 'KeyP')) {
        if (this.settingsOpen) this.closeSettings();
        else if (this.screenState === 'playing') this.openSettings('settings');
        return;
      }
      if (!this.gameRunning) return;
      if (e.code === 'KeyC') {
        e.preventDefault();
        this.playerState.isCrouching = !this.playerState.isCrouching;
        this.updateHUD();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (this.playerState.isGrounded) {
          this.playerState.vy = 6.8;
          this.playerState.isGrounded = false;
          sfx.playJump();
        }
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        this.triggerInteraction();
      } else if (e.code === 'Digit1') {
        this.useGadget('squad');
      } else if (e.code === 'Digit2') {
        this.useGadget('phone');
      } else if (e.code === 'Digit3') {
        this.useGadget('buzzer');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.joyVector = { x: 0, y: 0 };
    });
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (this.composer) this.composer.setSize(w, h);
      if (this.bloomPass) this.bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
      if (this.assetsReady) this.renderCurrentFrame();
    });

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (e.target !== this.renderer.domElement) return;
      this.isMouseDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => {
      this.isMouseDragging = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.isMouseDragging) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (this.gameRunning) {
        this.playerState.camYaw -= dx * 0.0055;
        this.playerState.camPitch = Math.max(-0.18, Math.min(0.65, this.playerState.camPitch + dy * 0.0045));
      } else if (this.screenState === 'lobby') {
        this.lobbyOrbitYaw -= dx * 0.008;
        this.lobbyOrbitPitch = Math.max(-0.08, Math.min(0.42, this.lobbyOrbitPitch + dy * 0.004));
      }
    });

    this.renderer.domElement.addEventListener('touchstart', (e) => {
      if (this.screenState !== 'lobby' || e.target !== this.renderer.domElement) return;
      const t = e.changedTouches[0];
      this.isMouseDragging = true;
      this.lastMouseX = t.clientX;
      this.lastMouseY = t.clientY;
    }, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', (e) => {
      if (this.screenState !== 'lobby' || !this.isMouseDragging) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - this.lastMouseX;
      const dy = t.clientY - this.lastMouseY;
      this.lastMouseX = t.clientX;
      this.lastMouseY = t.clientY;
      this.lobbyOrbitYaw -= dx * 0.009;
      this.lobbyOrbitPitch = Math.max(-0.08, Math.min(0.42, this.lobbyOrbitPitch + dy * 0.0045));
    }, { passive: true });
    this.renderer.domElement.addEventListener('touchend', () => {
      if (this.screenState === 'lobby') this.isMouseDragging = false;
    });

    window.addEventListener('beforeunload', () => this.dispose());
  }

  dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.stopPortalAuthListener?.();
    sfx.startRainAmbience(false);
    disposeTextureBundle();
    this.monsoonEnvTexture?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__CIRCUIT_BREAK_APP__ = new CircuitBreakApp();
});
