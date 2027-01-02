import {
  ATTRIBUTE_AREAS,
  computeRespecCost,
  EMPTY_ATTRIBUTES,
  totalSpentAttributePoints,
} from '../data/attributes';
import {
  ALL_MONSTER_SPECIES,
  BESTIARY_TIERS,
  getBestiaryTierDef,
  getBestiaryTierLevel,
  getNextBestiaryTierDef,
  getSpeciesMasteryBonuses,
} from '../data/bestiary';
import { CLASSES, CLASS_LIST } from '../data/classes';
import {
  BAG_EXPANSION_STEP,
  getNextBagExpansionCost,
  getShopCatalogItemIds,
  ITEMS,
  MAX_BAG_SLOTS,
  MAX_ITEM_STACK,
} from '../data/items';
import { ALL_MAPS, BIOME_ROADMAP, getMapById } from '../data/maps';
import { MONSTERS } from '../data/monsters';
import { getQuestDef, isQuestReadyToTurnIn } from '../data/quests';
import type { GameEngine, GameSnapshot } from '../engine/gameEngine';
import { renderHeroPreview, renderMonsterPreview } from '../engine/sprites';
import { onSpriteSheetReady } from '../engine/spriteSheets';
import {
  deleteCharacterFromAccount,
  getAccountById,
  getAccountTopCampaignRuns,
  getActiveSessionAccount,
  getLegacyImportableSave,
  getOfflineImportableCharacters,
  importLegacySaveToAccount,
  importOfflineCharactersToCloud,
  loginEmailAccount,
  loginOrCreateOAuthAccount,
  logoutSession,
  MAX_CHARACTERS_PER_ACCOUNT,
  registerEmailAccount,
  setCharacterHeroicMode,
  upsertSyncedCloudAccount,
} from '../systems/accounts';
import {
  cloudFetchAccountBundle,
  cloudFetchGlobalCampaignLeaderboard,
  cloudFetchGlobalRiftLeaderboard,
  cloudGetCurrentUser,
  cloudLoginEmail,
  cloudLoginWithGoogle,
  cloudRegisterEmail,
  isCloudConfigured,
} from '../systems/cloud';
import { computePlayerStats, MAX_PLAYER_LEVEL } from '../systems/stats';
import type {
  AccountRecord,
  AttributeKey,
  AttributePoints,
  AuthProvider,
  CampaignRunRecord,
  CharacterRecord,
  ClassId,
  EquipmentSlotKey,
  Gender,
  GlobalCampaignEntry,
  GlobalRiftEntry,
  ItemDef,
  ItemRarity,
  MonsterSpecies,
  QuestDef,
  QuestProgress,
  QuestStatus,
  RiftMode,
  ScreenMode,
} from '../types/game';

type ShopBuyCategory = 'all' | 'consumable' | 'weapon' | 'armor' | 'accessory';
type GlobalLeaderboardTab = 'campaign_normal' | 'campaign_awakened' | 'rift_timed' | 'rift_highlander';

export class UIManager {
  private root: HTMLElement;
  private engine: GameEngine;
  private screen: ScreenMode = 'auth';

  // Account & Character Select Lobby state
  private currentAccountId: string | null = null;
  private selectedLobbyCharId: string | null = null;
  private authMode: 'login' | 'register' = 'login';
  private authOfflineMode = false;
  private authBusy = false;
  private authNotice: string | null = null;
  private authError: string | null = null;
  private oauthModalProvider: Exclude<AuthProvider, 'email'> | null = null;
  private confirmDeleteCharId: string | null = null;
  private cloudSyncNotice: string | null = null;

  // Leaderboard state (Personal Top 5 + Global Supabase Leaderboard)
  private leaderboardScope: 'global' | 'personal' = 'global';
  private leaderboardTab: GlobalLeaderboardTab = 'campaign_normal';
  private leaderboardLoading = false;
  private leaderboardError: string | null = null;
  private globalCampaignEntries: GlobalCampaignEntry[] = [];
  private globalRiftEntries: GlobalRiftEntry[] = [];

  // Character creation draft state (Guerreiro pre-selected for live preview; Name always required)
  private draftName = '';
  private draftGender: Gender | null = 'male';
  private draftClass: ClassId | null = 'warrior';
  private showControlsOnLobby = false;
  private showTop5OnLobby = false;
  private previewAnimTimer: number | null = null;
  private previewStep = 0;

  // Cached modal render signature so clicks inside modals stay rock solid
  private lastModalKey = '';
  private hudMounted = false;
  private latestSnap: GameSnapshot | null = null;
  private selectedInvSelection: { source: 'equip'; slot: EquipmentSlotKey } | { source: 'bag'; index: number } | null = null;
  private paperDollTimer: number | null = null;
  private paperDollStep = 0;

  // Fluid live-preview attribute distribution draft
  private pendingAttrs: AttributePoints = { ...EMPTY_ATTRIBUTES };
  private attrStep: 1 | 5 | 'max' = 1;
  private charModalTab: 'attributes' | 'biomes' = 'attributes';

  // Collapsible HUD quest tracker & Quest Log filter tab
  private questTrackerExpanded = false;
  private hudControlsHidden = (() => {
    try {
      return localStorage.getItem('aethelgard_hud_controls_hidden') === '1';
    } catch {
      return false;
    }
  })();
  private lastQuestTrackerKey = '';
  private lastSkillBarKey = '';
  private hoveredSkillBarKey: string | null = null;
  private questLogTab: QuestStatus = 'active';
  private confirmAbandonQuestId: string | null = null;
  private confirmBagExpandOpen = false;
  private selectedBestiarySpecies: MonsterSpecies = 'musgolobo';
  private shopTab: 'buy' | 'sell' | 'quest' = 'buy';
  private buyCategoryFilter: ShopBuyCategory = 'all';
  private buyRarityFilter: 'all' | ItemRarity = 'all';
  private buyUsableOnly = true;
  private buyPotionQtyByItem: Record<string, 1 | 5 | 10 | 50> = {};
  private lastOpenModal: GameSnapshot['openModal'] = 'none';
  private sellRarityFilter: 'all' | ItemRarity = 'all';
  private confirmBulkSellRarity: ItemRarity | null = null;
  private confirmSingleLegendarySell: { slotIndex: number; sellAllStack: boolean } | null = null;
  private selectedRiftMode: RiftMode = 'timed';

  constructor(root: HTMLElement, engine: GameEngine) {
    this.root = root;
    this.engine = engine;
    onSpriteSheetReady(() => {
      if (this.screen === 'create') {
        this.drawCreatorPreview();
      } else if (this.screen === 'lobby') {
        this.drawLobbyMainPreview();
        this.root.querySelectorAll<HTMLCanvasElement>('[data-lobby-thumb]').forEach((c) => {
          if (!this.currentAccountId) return;
          const acc = getAccountById(this.currentAccountId);
          const ch = acc?.characters.find((x) => x.characterId === c.dataset.lobbyThumb);
          if (ch) renderHeroPreview(c, ch.player.classId, ch.player.gender, 0, 0.9, ch.player.equipment);
        });
      } else if (this.screen === 'playing') {
        this.drawPaperDollAvatar();
        if (this.latestSnap) this.updateHeroPanel(this.latestSnap);
      }
    });
  }

  public showStartup(): void {
    if (isCloudConfigured()) {
      void this.bootstrapCloudStartup();
      return;
    }
    const active = getActiveSessionAccount();
    if (active) {
      this.currentAccountId = active.id;
      this.showLobby();
      return;
    }
    this.showAuth();
  }

  private async bootstrapCloudStartup(): Promise<void> {
    this.engine.startScenicBackdrop();
    this.root.innerHTML = `
      <div class="screen-overlay">
        <div class="fantasy-card auth-box" style="padding:32px 26px;">
          <h1 class="game-logo">AETHELGARD</h1>
          <p class="game-subtitle">Crônicas Elementais • RPG Isométrico</p>
          <div style="margin-top:18px;font-size:0.86rem;color:#cbd5e1;">
            ☁️ Conectando à nuvem...
          </div>
        </div>
      </div>
    `;

    const cloudUser = await cloudGetCurrentUser();
    if (cloudUser) {
      const bundle = await cloudFetchAccountBundle(cloudUser);
      const synced = upsertSyncedCloudAccount(bundle);
      this.currentAccountId = synced.id;
      this.selectedLobbyCharId = synced.characters[0]?.characterId ?? null;
      this.showLobby();
      return;
    }

    const active = getActiveSessionAccount();
    if (active && !active.isCloud) {
      this.currentAccountId = active.id;
      this.showLobby();
      return;
    }

    this.showAuth();
  }

  public showAuth(): void {
    this.stopPreviewAnim();
    this.stopPaperDollAnim();
    this.engine.startScenicBackdrop();
    this.screen = 'auth';
    this.authMode = 'login';
    this.authOfflineMode = !isCloudConfigured();
    this.authBusy = false;
    this.authNotice = null;
    this.currentAccountId = null;
    this.selectedLobbyCharId = null;
    this.oauthModalProvider = null;
    this.authError = null;
    this.hudMounted = false;
    this.lastModalKey = '';
    this.renderAuth();
  }

  public showLobby(): void {
    this.stopPreviewAnim();
    this.stopPaperDollAnim();
    if (!this.currentAccountId || !getAccountById(this.currentAccountId)) {
      this.showAuth();
      return;
    }
    this.engine.startScenicBackdrop();
    this.screen = 'lobby';
    this.confirmDeleteCharId = null;
    this.hudMounted = false;
    this.lastModalKey = '';
    this.renderLobby();
    this.startPreviewAnim();
  }

  public showCreate(): void {
    if (!this.currentAccountId) {
      this.showAuth();
      return;
    }
    const account = getAccountById(this.currentAccountId);
    if (!account || account.characters.length >= MAX_CHARACTERS_PER_ACCOUNT) {
      this.showLobby();
      return;
    }
    this.engine.startScenicBackdrop();
    this.screen = 'create';
    this.hudMounted = false;
    this.draftName = '';
    this.draftGender = 'male';
    this.draftClass = 'warrior';
    this.renderCreate();
    this.startPreviewAnim();
  }

  public startPlaying(): void {
    this.stopPreviewAnim();
    this.engine.stopBackdrop();
    this.screen = 'playing';
    this.hudMounted = false;
    this.lastModalKey = '';
    this.lastQuestTrackerKey = '';
    this.mountHudSkeleton();
  }

  private renderAuth(): void {
    const isRegister = this.authMode === 'register';
    const cloudAvailable = isCloudConfigured();
    const useCloud = cloudAvailable && !this.authOfflineMode;
    const minPassLen = useCloud ? 6 : 4;

    this.root.innerHTML = `
      <div class="screen-overlay">
        <div class="fantasy-card auth-box">
          <h1 class="game-logo">AETHELGARD</h1>
          <p class="game-subtitle">Crônicas Elementais • RPG Isométrico</p>

          ${
            !useCloud
              ? `<div style="margin-bottom:12px;">
                   <span class="stat-pill" style="font-size:0.72rem;border-color:rgba(148,163,184,0.35);color:#cbd5e1;">
                     💻 Modo Local (Offline neste navegador)
                   </span>
                 </div>`
              : ''
          }

          <div class="auth-tabs">
            <button class="btn btn-sm ${!isRegister ? 'btn-primary' : ''}" id="tab-auth-login" ${this.authBusy ? 'disabled' : ''}>Entrar</button>
            <button class="btn btn-sm ${isRegister ? 'btn-primary' : ''}" id="tab-auth-register" ${this.authBusy ? 'disabled' : ''}>Criar Conta</button>
          </div>

          <form class="auth-form" id="auth-email-form">
            ${
              isRegister
                ? `<div class="field-group">
                     <label for="auth-display-name">Nome do Jogador (Ranking Global)</label>
                     <input id="auth-display-name" class="text-input" type="text" maxlength="24" placeholder="Como aparecerá no ranking..." />
                   </div>`
                : ''
            }
            <div class="field-group">
              <label for="auth-email">E-mail</label>
              <input id="auth-email" class="text-input" type="email" required placeholder="seu@email.com" />
            </div>
            <div class="field-group">
              <label for="auth-password">Senha</label>
              <input id="auth-password" class="text-input" type="password" required minlength="${minPassLen}" placeholder="Mínimo ${minPassLen} caracteres" />
            </div>
            ${this.authError ? `<div class="auth-error">${escapeHtml(this.authError)}</div>` : ''}
            ${
              this.authNotice
                ? `<div style="padding:8px 10px;border-radius:8px;background:rgba(34,197,94,0.14);border:1px solid rgba(74,222,128,0.45);color:#bbf7d0;font-size:0.76rem;line-height:1.4;text-align:left;">
                     ${escapeHtml(this.authNotice)}
                   </div>`
                : ''
            }
            <button type="submit" class="btn btn-primary" style="width:100%;margin-top:4px;" ${this.authBusy ? 'disabled' : ''}>
              ${
                this.authBusy
                  ? '⏳ Conectando...'
                  : isRegister
                    ? '✨ Criar Conta com E-mail'
                    : '▶ Entrar com E-mail'
              }
            </button>
          </form>

          <div class="auth-divider">ou continue com</div>

          ${
            useCloud
              ? `<div style="display:flex;flex-direction:column;gap:8px;">
                   <button class="btn btn-google" id="btn-oauth-google" style="width:100%;" ${this.authBusy ? 'disabled' : ''}>
                     <svg class="btn-google-icon" viewBox="0 0 24 24" aria-hidden="true">
                       <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.12 3.57-8.59z"/>
                       <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.44 1.14-4.08 1.14-3.14 0-5.8-2.12-6.75-4.97H1.27v3.08A12 12 0 0 0 12 24z"/>
                       <path fill="#FBBC05" d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.64H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.36l3.98-3.08z"/>
                       <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.64l3.98 3.08c.95-2.85 3.61-4.97 6.75-4.97z"/>
                     </svg>
                     <span>Entrar com Google</span>
                   </button>
                   <button class="btn btn-sm" id="btn-toggle-offline-auth" style="width:100%;opacity:0.82;" ${this.authBusy ? 'disabled' : ''}>
                     💻 Usar Conta Local (Offline)
                   </button>
                 </div>`
              : `<div class="oauth-buttons">
                   <button class="btn btn-google" id="btn-oauth-google">
                     <svg class="btn-google-icon" viewBox="0 0 24 24" aria-hidden="true">
                       <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.12 3.57-8.59z"/>
                       <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.44 1.14-4.08 1.14-3.14 0-5.8-2.12-6.75-4.97H1.27v3.08A12 12 0 0 0 12 24z"/>
                       <path fill="#FBBC05" d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.64H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.36l3.98-3.08z"/>
                       <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.64l3.98 3.08c.95-2.85 3.61-4.97 6.75-4.97z"/>
                     </svg>
                     <span>Google</span>
                   </button>
                   <button class="btn btn-apple" id="btn-oauth-apple">
                     <span></span> Apple
                   </button>
                 </div>
                 ${
                   cloudAvailable
                     ? `<button class="btn btn-sm" id="btn-toggle-offline-auth" style="width:100%;margin-top:8px;border-color:rgba(56,189,248,0.45);color:#7dd3fc;">
                          ☁️ Voltar para Conta na Nuvem
                        </button>`
                     : ''
                 }`
          }
        </div>

        ${
          !useCloud && this.oauthModalProvider
            ? `<div class="confirm-overlay" id="oauth-modal-overlay">
                 <div class="fantasy-card confirm-dialog" style="text-align:left;">
                   <h3 style="font-family:'Cinzel',serif;margin:0 0 6px;color:#fef08a;font-size:1.05rem;">
                     ${this.oauthModalProvider === 'google' ? '🔵 Continuar com Google (Local)' : ' Continuar com Apple (Local)'}
                   </h3>
                   <p style="font-size:0.76rem;color:var(--text-muted);margin:0 0 12px;line-height:1.4;">
                     Informe seu e-mail ${this.oauthModalProvider === 'google' ? 'Google' : 'Apple ID'} para acessar sua conta local salva neste navegador.
                   </p>
                   <form id="oauth-provider-form" class="auth-form">
                     <div class="field-group">
                       <label for="oauth-email-input">E-mail ${this.oauthModalProvider === 'google' ? 'Google' : 'Apple'}</label>
                       <input
                         id="oauth-email-input"
                         class="text-input"
                         type="email"
                         required
                         placeholder="${this.oauthModalProvider === 'google' ? 'voce@gmail.com' : 'voce@icloud.com'}"
                       />
                     </div>
                     <div id="oauth-error-box"></div>
                     <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">
                       <button type="button" class="btn btn-sm" id="btn-oauth-cancel">Cancelar</button>
                       <button type="submit" class="btn btn-sm btn-primary">Continuar</button>
                     </div>
                   </form>
                 </div>
               </div>`
            : ''
        }
      </div>
    `;

    this.root.querySelector('#tab-auth-login')?.addEventListener('click', () => {
      this.authMode = 'login';
      this.authError = null;
      this.authNotice = null;
      this.renderAuth();
    });
    this.root.querySelector('#tab-auth-register')?.addEventListener('click', () => {
      this.authMode = 'register';
      this.authError = null;
      this.authNotice = null;
      this.renderAuth();
    });
    this.root.querySelector('#btn-toggle-offline-auth')?.addEventListener('click', () => {
      this.authOfflineMode = !this.authOfflineMode;
      this.authError = null;
      this.authNotice = null;
      this.oauthModalProvider = null;
      this.renderAuth();
    });

    this.root.querySelector('#auth-email-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.authBusy) return;
      const email = this.root.querySelector<HTMLInputElement>('#auth-email')?.value ?? '';
      const password = this.root.querySelector<HTMLInputElement>('#auth-password')?.value ?? '';
      const displayName = this.root.querySelector<HTMLInputElement>('#auth-display-name')?.value ?? '';

      if (useCloud) {
        this.authBusy = true;
        this.authError = null;
        this.authNotice = null;
        this.renderAuth();

        const outcome =
          this.authMode === 'register'
            ? await cloudRegisterEmail(email, password, displayName)
            : await cloudLoginEmail(email, password);

        if (!outcome.ok) {
          this.authBusy = false;
          this.authError = outcome.error ?? 'Erro ao autenticar na nuvem.';
          this.renderAuth();
          return;
        }
        if (outcome.needsEmailConfirmation) {
          this.authBusy = false;
          this.authNotice =
            'Conta criada! Verifique seu e-mail e clique no link de confirmação para entrar.';
          this.authMode = 'login';
          this.renderAuth();
          return;
        }
        if (outcome.user) {
          const bundle = await cloudFetchAccountBundle(outcome.user);
          const synced = upsertSyncedCloudAccount(bundle);
          this.authBusy = false;
          this.currentAccountId = synced.id;
          this.selectedLobbyCharId = synced.characters[0]?.characterId ?? null;
          this.showLobby();
          return;
        }
        this.authBusy = false;
        this.renderAuth();
        return;
      }

      const res =
        this.authMode === 'register'
          ? await registerEmailAccount(email, password, displayName)
          : await loginEmailAccount(email, password);

      if (!res.ok || !res.account) {
        this.authError = res.error ?? 'Erro ao autenticar.';
        this.renderAuth();
        return;
      }

      this.currentAccountId = res.account.id;
      this.selectedLobbyCharId = res.account.characters[0]?.characterId ?? null;
      this.showLobby();
    });

    this.root.querySelector('#btn-oauth-google')?.addEventListener('click', async () => {
      if (useCloud) {
        if (this.authBusy) return;
        this.authBusy = true;
        this.authError = null;
        this.authNotice = null;
        this.renderAuth();
        const res = await cloudLoginWithGoogle();
        if (!res.ok) {
          this.authBusy = false;
          this.authError = res.error ?? 'Erro ao iniciar login com Google.';
          this.renderAuth();
        }
        return;
      }
      this.oauthModalProvider = 'google';
      this.authError = null;
      this.renderAuth();
    });
    this.root.querySelector('#btn-oauth-apple')?.addEventListener('click', () => {
      this.oauthModalProvider = 'apple';
      this.authError = null;
      this.renderAuth();
    });

    this.root.querySelector('#btn-oauth-cancel')?.addEventListener('click', () => {
      this.oauthModalProvider = null;
      this.renderAuth();
    });
    this.root.querySelector('#oauth-modal-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'oauth-modal-overlay') return;
      this.oauthModalProvider = null;
      this.renderAuth();
    });

    this.root.querySelector('#oauth-provider-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.oauthModalProvider) return;
      const email = this.root.querySelector<HTMLInputElement>('#oauth-email-input')?.value ?? '';
      const res = loginOrCreateOAuthAccount(this.oauthModalProvider, email);
      if (!res.ok || !res.account) {
        const box = this.root.querySelector('#oauth-error-box');
        if (box) box.innerHTML = `<div class="auth-error">${escapeHtml(res.error ?? 'Erro ao autenticar.')}</div>`;
        return;
      }
      this.oauthModalProvider = null;
      this.currentAccountId = res.account.id;
      this.selectedLobbyCharId = res.account.characters[0]?.characterId ?? null;
      this.showLobby();
    });
  }

  private renderLobby(): void {
    const account: AccountRecord | null = this.currentAccountId
      ? getAccountById(this.currentAccountId)
      : null;
    if (!account) {
      this.showAuth();
      return;
    }

    const chars = account.characters;
    if (chars.length > 0 && !chars.some((c) => c.characterId === this.selectedLobbyCharId)) {
      this.selectedLobbyCharId = chars[0].characterId;
    }
    if (chars.length === 0) {
      this.selectedLobbyCharId = null;
    }

    const selectedChar: CharacterRecord | null =
      chars.find((c) => c.characterId === this.selectedLobbyCharId) ?? null;

    const providerBadge: Record<AuthProvider, string> = {
      email: '✉️ E-mail',
      google: '🔵 Google',
      apple: ' Apple',
    };

    const legacySave = chars.length < MAX_CHARACTERS_PER_ACCOUNT ? getLegacyImportableSave() : null;
    const legacyClass = legacySave ? CLASSES[legacySave.player.classId] : null;
    const offlineImportChars =
      account.isCloud && chars.length < MAX_CHARACTERS_PER_ACCOUNT
        ? getOfflineImportableCharacters(account.id)
        : [];
    const charToDelete = this.confirmDeleteCharId
      ? chars.find((c) => c.characterId === this.confirmDeleteCharId) ?? null
      : null;

    const slotsHtml = Array.from({ length: MAX_CHARACTERS_PER_ACCOUNT }, (_, idx) => {
      const char = chars[idx];
      if (!char) {
        return `
          <button class="char-slot-card empty" data-create-slot="${idx}">
            ＋ Criar Personagem (${idx + 1}/${MAX_CHARACTERS_PER_ACCOUNT})
          </button>
        `;
      }
      const cls = CLASSES[char.player.classId];
      const isSelected = char.characterId === this.selectedLobbyCharId;
      const isCharHeroic = Boolean(char.awakenedMode && char.defeatedFinalBoss);
      const hasNormalAch = Boolean(char.defeatedFinalBoss || char.achievements?.includes('campaign_normal'));
      const hasHeroicAch = Boolean(char.achievements?.includes('campaign_heroic') || char.heroicProgress?.defeatedFinalBoss);
      const charMapId = isCharHeroic ? (char.heroicProgress?.mapId ?? 'forest_bosque') : char.mapId;
      const modeClearBadge = isCharHeroic
        ? hasHeroicAch
          ? ' • <span style="color:#f97316;font-weight:700;">🏅 Conquistador</span>'
          : ''
        : hasNormalAch
          ? ' • <span style="color:#fde047;">★ Guardião</span>'
          : '';
      return `
        <div class="char-slot-card ${isSelected ? 'selected' : ''}" data-select-char="${char.characterId}">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <canvas class="char-slot-thumb" data-lobby-thumb="${char.characterId}" width="44" height="50"></canvas>
            <div style="min-width:0;">
              <div style="font-family:'Cinzel',serif;font-weight:700;color:#fef08a;font-size:0.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${escapeHtml(char.player.name)}
              </div>
              <div style="font-size:0.74rem;color:var(--text-muted);">
                <span style="color:${cls.primaryColor};font-weight:700;">${cls.name}</span> • Nv.${char.player.level}${modeClearBadge}${isCharHeroic ? ' • <span style="color:#fb923c;font-weight:700;">🔥 Heroico</span>' : ''}
              </div>
              <div style="font-size:0.7rem;color:#fbbf24;">🪙 ${char.player.gold} Ouro · ${getMapById(charMapId).name}</div>
            </div>
          </div>
          <button class="btn btn-sm btn-danger" data-del-char="${char.characterId}" title="Excluir personagem">🗑️</button>
        </div>
      `;
    }).join('');

    const centerStageHtml = selectedChar
      ? (() => {
          const cls = CLASSES[selectedChar.player.classId];
          const isSelHeroic = Boolean(selectedChar.awakenedMode && selectedChar.defeatedFinalBoss);
          const selMapId = isSelHeroic
            ? (selectedChar.heroicProgress?.mapId ?? 'forest_bosque')
            : selectedChar.mapId;
          const currentMapName = getMapById(selMapId).name;
          const hasNormalAch = Boolean(
            selectedChar.defeatedFinalBoss || selectedChar.achievements?.includes('campaign_normal')
          );
          const hasHeroicAch = Boolean(
            selectedChar.achievements?.includes('campaign_heroic') || selectedChar.heroicProgress?.defeatedFinalBoss
          );
          const activeModeCleared = isSelHeroic ? hasHeroicAch : hasNormalAch;
          const achPillsHtml = activeModeCleared
            ? `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:2px 0 4px;">
                 ${
                   isSelHeroic
                     ? `<span style="font-size:0.68rem;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(234,88,12,0.24);border:1px solid rgba(251,146,60,0.65);color:#fed7aa;">🏅 Conquistador Heroico</span>`
                     : `<span style="font-size:0.68rem;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(250,204,21,0.16);border:1px solid rgba(250,204,21,0.5);color:#fde047;">★ Guardião de Aethelgard</span>`
                 }
               </div>`
            : '';
          const stageCrownIcon = activeModeCleared
            ? isSelHeroic
              ? ' <span style="color:#fb923c;font-size:0.95rem;">🏅</span>'
              : ' <span style="color:#fde047;font-size:0.95rem;">★</span>'
            : '';
          return `
            <div class="mmorpg-center-stage">
              <div class="hero-spotlight-wrap">
                <div class="hero-spotlight-aura" style="background:${cls.primaryColor};"></div>
                <div class="hero-spotlight-ring" style="border-color:${cls.primaryColor};"></div>
                <canvas class="hero-spotlight-canvas" id="lobby-main-preview" width="220" height="244"></canvas>
              </div>
              <h2 class="hero-stage-name">${escapeHtml(selectedChar.player.name)}${stageCrownIcon}</h2>
              <div class="hero-stage-sub">
                <strong style="color:${cls.primaryColor};">${cls.name}</strong> •
                ${selectedChar.player.gender === 'male' ? 'Masculino' : 'Feminino'} •
                Nível <strong>${selectedChar.player.level}</strong> •
                ${currentMapName}
              </div>
              ${achPillsHtml}
              <div class="stat-pills" style="justify-content:center;margin:4px 0 6px;">
                <span class="stat-pill">🪙 <strong>${selectedChar.player.gold}</strong> Ouro</span>
                <span class="stat-pill">🎒 <strong>${selectedChar.player.inventory.length}/${selectedChar.player.bagCapacity ?? 40}</strong> slots</span>
                <span class="stat-pill">🔒 Itens individuais</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;gap:5px;margin:4px 0 6px;">
                <div style="display:inline-flex;gap:6px;padding:4px;border-radius:10px;background:rgba(15,23,42,0.75);border:1px solid ${isSelHeroic ? 'rgba(249,115,22,0.6)' : 'rgba(148,163,184,0.22)'};">
                  <button
                    type="button"
                    class="btn btn-sm ${!isSelHeroic ? 'btn-primary' : ''}"
                    id="btn-lobby-mode-normal"
                    style="padding:5px 12px;font-size:0.74rem;"
                  >⚔️ Normal</button>
                  <button
                    type="button"
                    class="btn btn-sm ${isSelHeroic ? 'btn-primary' : ''}"
                    id="btn-lobby-mode-heroic"
                    style="padding:5px 12px;font-size:0.74rem;${isSelHeroic ? 'background:linear-gradient(180deg,#ea580c,#9a3412);border-color:#fb923c;color:#fff;' : ''}"
                    title="${selectedChar.defeatedFinalBoss ? 'Campanha Heroica separada: Monstros +10 Nv., Chefes Nv. 80, Nulívoro Nv. 100, itens exclusivos de bioma/classe com trade-offs, missões maiores e economia mais cara' : 'Derrote Nulívoro no Modo Normal para desbloquear o Modo Heroico'}"
                    ${selectedChar.defeatedFinalBoss ? '' : 'disabled'}
                  >${selectedChar.defeatedFinalBoss ? '🔥 Modo Heroico' : '🔒 Modo Heroico'}</button>
                </div>
              </div>
              <button class="btn btn-primary mmorpg-enter-btn" id="btn-play-selected" style="${isSelHeroic ? 'background:linear-gradient(180deg,#ea580c,#9a3412);border-color:#fb923c;color:#fff;' : ''}">
                ${isSelHeroic ? '🔥 Entrar no Modo Heroico' : '▶ Entrar no Mundo'}
              </button>
            </div>
          `;
        })()
      : `
        <div class="mmorpg-center-stage">
          <div style="font-size:3.2rem;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.8));">⚔️</div>
          <h2 class="hero-stage-name">Bem-vindo a Aethelgard</h2>
          <div class="hero-stage-sub" style="max-width:420px;">
            Crie até <strong>${MAX_CHARACTERS_PER_ACCOUNT} personagens</strong> independentes nesta conta — todos iguais ou de classes diferentes.
          </div>
          <button class="btn btn-primary mmorpg-enter-btn" id="btn-create-first" style="margin-top:8px;">
            ✨ Criar Meu Primeiro Personagem
          </button>
        </div>
      `;

    this.root.innerHTML = `
      <div class="mmorpg-screen">
        <div class="mmorpg-topbar">
          <div>
            <h1 class="mmorpg-crest-title">AETHELGARD</h1>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <span class="account-pill">
                ${account.isCloud ? '<span style="color:#38bdf8;font-weight:700;">☁️ Nuvem</span>' : '<span style="color:#94a3b8;">💻 Local</span>'}
                • ${providerBadge[account.provider]} • ${escapeHtml(account.displayName || account.email)}
              </span>
              ${
                this.cloudSyncNotice
                  ? `<span style="font-size:0.72rem;color:#86efac;font-weight:600;">${escapeHtml(this.cloudSyncNotice)}</span>`
                  : ''
              }
              ${
                offlineImportChars.length > 0
                  ? `<div class="legacy-import-banner">
                       <span>☁️ ${offlineImportChars.length} herói(s) local(is) encontrado(s)</span>
                       <button class="btn btn-sm btn-primary" id="btn-import-offline-cloud">Importar p/ Nuvem</button>
                     </div>`
                  : ''
              }
              ${
                legacySave && legacyClass
                  ? `<div class="legacy-import-banner">
                       <span>📥 Save anterior: <strong>${escapeHtml(legacySave.player.name)}</strong> (${legacyClass.name} Nv.${legacySave.player.level})</span>
                       <button class="btn btn-sm btn-primary" id="btn-import-legacy">Importar</button>
                     </div>`
                  : ''
              }
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" id="btn-toggle-top5">🏆 Ranking</button>
            <button class="btn btn-sm" id="btn-toggle-controls">📖 Controles</button>
            <button class="btn btn-sm btn-danger" id="btn-logout-account">🚪 Sair da Conta</button>
          </div>
        </div>

        <div class="mmorpg-body">
          ${centerStageHtml}

          <div class="mmorpg-drawer">
            <div class="mmorpg-drawer-title">
              <span>👥 Seus Personagens</span>
              <span style="font-size:0.74rem;color:var(--text-muted);font-family:'Inter',sans-serif;">
                ${chars.length} / ${MAX_CHARACTERS_PER_ACCOUNT}
              </span>
            </div>
            <div class="lobby-slots-list">
              ${slotsHtml}
            </div>
            ${
              chars.length < MAX_CHARACTERS_PER_ACCOUNT
                ? `<button class="btn btn-primary" id="btn-drawer-create" style="width:100%;margin-top:4px;">
                     ⚔️ Criar Novo Personagem
                   </button>`
                : `<div style="text-align:center;font-size:0.74rem;color:var(--text-muted);padding:4px 0;">
                     Limite máximo de ${MAX_CHARACTERS_PER_ACCOUNT} personagens atingido
                   </div>`
            }
          </div>
        </div>

        ${
          this.showControlsOnLobby
            ? `<div class="fantasy-card controls-list" style="margin:0;z-index:3;">
                <div><span class="kbd">↑↓←→</span> ou <strong>Clique no chão</strong>: Mover &nbsp;•&nbsp; <strong>Clique</strong> no alvo: Atacar / NPC / Baú / Loot &nbsp;•&nbsp; <span class="kbd">ESPAÇO</span>: Catar loot</div>
                <div><span class="kbd">W</span> <span class="kbd">A</span> <span class="kbd">S</span> <span class="kbd">D</span>: Magias &nbsp;•&nbsp; <span class="kbd">Q</span>/<span class="kbd">E</span>: Poções &nbsp;•&nbsp; <span class="kbd">I</span> Bolsa &nbsp;•&nbsp; <span class="kbd">C</span> Ficha &nbsp;•&nbsp; <span class="kbd">L</span> Missões &nbsp;•&nbsp; <span class="kbd">B</span> Bestiário</div>
              </div>`
            : `<div style="text-align:center;font-size:0.72rem;color:rgba(226,232,240,0.65);text-shadow:0 1px 4px #000;z-index:2;">
                 Reino de Aethelgard • Nível Máximo ${MAX_PLAYER_LEVEL} • Clique duplo no personagem para entrar rápido
               </div>`
        }

        ${
          this.showTop5OnLobby
            ? this.renderLobbyTop5Overlay(account.id)
            : ''
        }

        ${
          charToDelete
            ? `<div class="confirm-overlay" id="confirm-del-char-overlay">
                 <div class="fantasy-card confirm-dialog">
                   <h3 style="font-family:'Cinzel',serif;margin:0 0 8px;color:#fca5a5;font-size:1.08rem;">
                     🗑️ Excluir Personagem?
                   </h3>
                   <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">
                     Tem certeza que deseja excluir permanentemente <strong>${escapeHtml(charToDelete.player.name)}</strong> (Nv.${charToDelete.player.level} • 🪙 ${charToDelete.player.gold})? Todos os itens e ouro dele serão perdidos.
                   </div>
                   <div style="display:flex;gap:8px;justify-content:center;">
                     <button class="btn btn-sm" id="btn-cancel-del-char">Cancelar</button>
                     <button class="btn btn-sm btn-danger" id="btn-confirm-del-char">Excluir Permanentemente</button>
                   </div>
                 </div>
               </div>`
            : ''
        }
      </div>
    `;

    // Render mini thumbnails for each filled character slot
    this.root.querySelectorAll<HTMLCanvasElement>('[data-lobby-thumb]').forEach((c) => {
      const charId = c.dataset.lobbyThumb!;
      const char = chars.find((ch) => ch.characterId === charId);
      if (!char) return;
      renderHeroPreview(c, char.player.classId, char.player.gender, 0, 0.9, char.player.equipment);
    });
    this.drawLobbyMainPreview();
    if (selectedChar) {
      const backdropMapId =
        selectedChar.awakenedMode && selectedChar.defeatedFinalBoss
          ? (selectedChar.heroicProgress?.mapId ?? 'forest_bosque')
          : selectedChar.mapId;
      this.engine.startScenicBackdrop(backdropMapId);
    }

    this.root.querySelector('#btn-toggle-top5')?.addEventListener('click', () => {
      this.showTop5OnLobby = !this.showTop5OnLobby;
      if (this.showTop5OnLobby) {
        this.leaderboardScope = isCloudConfigured() ? 'global' : 'personal';
        if (this.leaderboardScope === 'global') {
          void this.refreshGlobalLeaderboard();
        }
      }
      this.renderLobby();
    });
    this.root.querySelector('#btn-close-lobby-top5')?.addEventListener('click', () => {
      this.showTop5OnLobby = false;
      this.renderLobby();
    });
    this.root.querySelector('#lobby-top5-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'lobby-top5-overlay') return;
      this.showTop5OnLobby = false;
      this.renderLobby();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-lb-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextScope = btn.dataset.lbScope as 'global' | 'personal';
        this.leaderboardScope = nextScope;
        if (nextScope === 'global') {
          void this.refreshGlobalLeaderboard();
        }
        this.renderLobby();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-lb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.leaderboardTab = btn.dataset.lbTab as GlobalLeaderboardTab;
        void this.refreshGlobalLeaderboard();
        this.renderLobby();
      });
    });
    this.root.querySelector('#btn-lb-refresh')?.addEventListener('click', () => {
      void this.refreshGlobalLeaderboard();
    });
    this.root.querySelector('#btn-import-offline-cloud')?.addEventListener('click', async () => {
      if (!this.currentAccountId) return;
      const count = await importOfflineCharactersToCloud(this.currentAccountId);
      this.cloudSyncNotice =
        count > 0 ? `✓ ${count} personagem(ns) sincronizado(s) com a nuvem!` : 'Nenhum personagem novo para importar.';
      const updated = getAccountById(this.currentAccountId);
      if (updated && updated.characters.length > 0 && !this.selectedLobbyCharId) {
        this.selectedLobbyCharId = updated.characters[0].characterId;
      }
      this.renderLobby();
    });
    this.root.querySelector('#btn-toggle-controls')?.addEventListener('click', () => {
      this.showControlsOnLobby = !this.showControlsOnLobby;
      this.renderLobby();
    });
    this.root.querySelector('#btn-logout-account')?.addEventListener('click', () => {
      logoutSession();
      this.showAuth();
    });
    this.root.querySelector('#btn-import-legacy')?.addEventListener('click', () => {
      if (!this.currentAccountId) return;
      const imported = importLegacySaveToAccount(this.currentAccountId);
      if (imported) {
        this.selectedLobbyCharId = imported.characterId;
      }
      this.renderLobby();
    });
    this.root.querySelector('#btn-create-first')?.addEventListener('click', () => this.showCreate());
    this.root.querySelector('#btn-drawer-create')?.addEventListener('click', () => this.showCreate());
    this.root.querySelector('#btn-lobby-mode-normal')?.addEventListener('click', () => {
      if (!this.currentAccountId || !selectedChar || !selectedChar.awakenedMode) return;
      setCharacterHeroicMode(this.currentAccountId, selectedChar.characterId, false);
      this.renderLobby();
    });
    this.root.querySelector('#btn-lobby-mode-heroic')?.addEventListener('click', () => {
      if (!this.currentAccountId || !selectedChar || !selectedChar.defeatedFinalBoss || selectedChar.awakenedMode) return;
      setCharacterHeroicMode(this.currentAccountId, selectedChar.characterId, true);
      this.renderLobby();
    });
    this.root.querySelector('#btn-play-selected')?.addEventListener('click', () => {
      if (!selectedChar) return;
      this.startPlaying();
      this.engine.loadFromSave(selectedChar);
    });

    this.root.querySelectorAll<HTMLElement>('[data-create-slot]').forEach((btn) => {
      btn.addEventListener('click', () => this.showCreate());
    });

    this.root.querySelectorAll<HTMLElement>('[data-select-char]').forEach((card) => {
      const charId = card.dataset.selectChar!;
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        this.selectedLobbyCharId = charId;
        this.renderLobby();
      });
      card.addEventListener('dblclick', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        const ch = chars.find((c) => c.characterId === charId);
        if (!ch) return;
        this.startPlaying();
        this.engine.loadFromSave(ch);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-del-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.confirmDeleteCharId = btn.dataset.delChar ?? null;
        this.renderLobby();
      });
    });

    this.root.querySelector('#btn-cancel-del-char')?.addEventListener('click', () => {
      this.confirmDeleteCharId = null;
      this.renderLobby();
    });
    this.root.querySelector('#confirm-del-char-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'confirm-del-char-overlay') return;
      this.confirmDeleteCharId = null;
      this.renderLobby();
    });
    this.root.querySelector('#btn-confirm-del-char')?.addEventListener('click', () => {
      if (!this.currentAccountId || !this.confirmDeleteCharId) return;
      deleteCharacterFromAccount(this.currentAccountId, this.confirmDeleteCharId);
      if (this.selectedLobbyCharId === this.confirmDeleteCharId) {
        this.selectedLobbyCharId = null;
      }
      this.confirmDeleteCharId = null;
      this.renderLobby();
    });
  }

  private drawLobbyMainPreview(): void {
    const canvas = this.root.querySelector<HTMLCanvasElement>('#lobby-main-preview');
    if (!canvas || !this.currentAccountId || !this.selectedLobbyCharId) return;
    const acc = getAccountById(this.currentAccountId);
    const ch = acc?.characters.find((c) => c.characterId === this.selectedLobbyCharId);
    if (!ch) return;
    renderHeroPreview(canvas, ch.player.classId, ch.player.gender, this.previewStep, 3.6, ch.player.equipment);
  }

  private getMissingCreationFields(): string[] {
    const missing: string[] = [];
    if (this.draftName.trim().length === 0) missing.push('Nome');
    if (!this.draftGender) missing.push('Sexo');
    if (!this.draftClass) missing.push('Classe');
    return missing;
  }

  private renderCreate(): void {
    const cls = this.draftClass ? CLASSES[this.draftClass] : CLASSES.warrior;
    const missing = this.getMissingCreationFields();
    const canStart = missing.length === 0;

    const renderBar = (label: string, value: number, max: number, color: string, display?: string): string => {
      const pct = Math.min(100, Math.round((value / max) * 100));
      return `
        <div class="creator-stat-bar-row">
          <span style="color:var(--text-muted);">${label}</span>
          <div class="creator-stat-track">
            <div class="creator-stat-fill" style="width:${pct}%;background:${color};"></div>
          </div>
          <strong style="text-align:right;color:#fef08a;">${display ?? value}</strong>
        </div>
      `;
    };

    this.root.innerHTML = `
      <div class="mmorpg-screen">
        <div class="mmorpg-topbar">
          <div>
            <h1 class="mmorpg-crest-title">CRIAÇÃO DE PERSONAGEM</h1>
            <div class="mmorpg-crest-sub">Forje seu herói para explorar Aethelgard</div>
          </div>
          <button class="btn btn-sm" id="btn-back-menu">← Voltar aos Personagens</button>
        </div>

        <div class="mmorpg-body create-mode">
          <!-- Left Drawer: Gender + 5 Classes -->
          <div class="mmorpg-drawer">
            <div class="mmorpg-drawer-title">
              <span>⚔️ Origem & Classe</span>
            </div>

            <div class="field-group">
              <label>Sexo</label>
              <div class="gender-toggle">
                <button class="gender-btn ${this.draftGender === 'male' ? 'active' : ''}" data-gender="male">♂ Masculino</button>
                <button class="gender-btn ${this.draftGender === 'female' ? 'active' : ''}" data-gender="female">♀ Feminino</button>
              </div>
            </div>

            <div class="field-group">
              <label>Classe</label>
              <div class="creator-class-list">
                ${CLASS_LIST.map(
                  (c) => `
                  <button class="creator-class-row ${c.id === this.draftClass ? 'active' : ''}" data-class="${c.id}">
                    <span style="font-size:1.45rem;width:28px;text-align:center;">${c.skills[0].icon}</span>
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;color:${c.primaryColor};">${c.name}</div>
                      <div style="font-size:0.7rem;color:var(--text-muted);">${c.roleTag}</div>
                    </div>
                  </button>`
                ).join('')}
              </div>
            </div>
          </div>

          <!-- Center Open Stage: Giant Hero Spotlight -->
          <div class="mmorpg-center-stage">
            <div class="hero-spotlight-wrap">
              <div class="hero-spotlight-aura" style="background:${cls.primaryColor};"></div>
              <div class="hero-spotlight-ring" style="border-color:${cls.primaryColor};"></div>
              <canvas class="hero-spotlight-canvas" id="creator-preview-canvas" width="220" height="244"></canvas>
            </div>
            <h2 class="hero-stage-name" style="color:${cls.primaryColor};">${cls.name}</h2>
            <div class="hero-stage-sub">${cls.title} • ${this.draftGender === 'female' ? 'Feminino' : 'Masculino'}</div>
          </div>

          <!-- Right Drawer: Lore, Stat Bars & 4 Skills -->
          <div class="mmorpg-drawer">
            <div class="mmorpg-drawer-title">
              <span>📜 Atributos & Magias</span>
              <span style="font-size:0.7rem;color:${cls.primaryColor};font-family:'Inter',sans-serif;">${cls.roleTag}</span>
            </div>

            <div style="font-size:0.82rem;color:#cbd5e1;line-height:1.45;">${cls.description}</div>

            <div style="display:flex;flex-direction:column;gap:5px;margin:2px 0 4px;">
              ${renderBar('❤️ HP', cls.baseStats.maxHp, 170, '#ef4444')}
              ${renderBar('💧 MP', cls.baseStats.maxMp, 150, '#3b82f6')}
              ${renderBar('⚔️ ATK', cls.baseStats.atk, 24, '#f97316')}
              ${renderBar('✨ MATK', cls.baseStats.matk, 24, '#a855f7')}
              ${renderBar('🛡️ DEF', cls.baseStats.def, 14, '#38bdf8')}
              ${renderBar('🎯 CRIT', Math.round(cls.baseStats.critChance * 100), 35, '#eab308', `${Math.round(cls.baseStats.critChance * 100)}%`)}
            </div>

            <div style="font-size:0.74rem;color:#fef08a;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;margin-top:4px;">
              Habilidades (W / A / S / D)
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${cls.skills
                .map(
                  (sk) => `
                  <div class="skill-preview-item">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">
                      <strong style="font-size:0.8rem;">${sk.icon} ${sk.name}</strong>
                      <span class="kbd">${sk.key}</span>
                    </div>
                    <div style="color:var(--text-muted);font-size:0.71rem;line-height:1.3;">${sk.description}</div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <!-- Bottom Center WoW Name + Enter World Dock -->
        <div class="mmorpg-bottom-dock">
          <div class="creator-name-dock">
            <input
              id="input-hero-name"
              class="text-input"
              style="width:230px;"
              type="text"
              maxlength="18"
              placeholder="Nome do personagem..."
              value="${escapeHtml(this.draftName)}"
            />
            <span
              id="creator-missing-hint"
              style="font-size:0.76rem;color:#fca5a5;${canStart ? 'display:none;' : ''}"
            >
              Obrigatório: <strong>${missing.join(' • ')}</strong>
            </span>
            <button
              class="btn btn-primary mmorpg-enter-btn"
              id="btn-start-adventure"
              style="padding:10px 24px;font-size:0.92rem;"
              ${canStart ? '' : 'disabled'}
            >
              ⚔️ Criar & Entrar
            </button>
          </div>
        </div>
      </div>
    `;

    this.drawCreatorPreview();

    const nameInput = this.root.querySelector<HTMLInputElement>('#input-hero-name');
    const startBtn = this.root.querySelector<HTMLButtonElement>('#btn-start-adventure');
    const missingHint = this.root.querySelector<HTMLElement>('#creator-missing-hint');

    const syncValidationUi = (): void => {
      const m = this.getMissingCreationFields();
      const ok = m.length === 0;
      if (startBtn) startBtn.disabled = !ok;
      if (missingHint) {
        missingHint.style.display = ok ? 'none' : 'inline';
        missingHint.innerHTML = `Obrigatório: <strong>${m.join(' • ')}</strong>`;
      }
    };

    nameInput?.addEventListener('input', () => {
      this.draftName = nameInput.value;
      syncValidationUi();
    });

    this.root.querySelector('#btn-back-menu')?.addEventListener('click', () => {
      this.showLobby();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.draftGender = btn.dataset.gender as Gender;
        this.renderCreate();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-class]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.draftClass = btn.dataset.class as ClassId;
        this.renderCreate();
      });
    });

    startBtn?.addEventListener('click', () => {
      const chosenName = this.draftName.trim();
      if (!this.currentAccountId || !chosenName || !this.draftGender || !this.draftClass) {
        syncValidationUi();
        return;
      }
      const started = this.engine.startNewGame(
        this.currentAccountId,
        chosenName,
        this.draftGender,
        this.draftClass
      );
      if (!started) {
        syncValidationUi();
        return;
      }
      this.startPlaying();
      this.engine.notifyUi();
    });
  }

  private drawCreatorPreview(): void {
    const canvas = this.root.querySelector<HTMLCanvasElement>('#creator-preview-canvas');
    if (!canvas) return;
    const previewClass = this.draftClass ?? 'warrior';
    const previewGender = this.draftGender ?? 'male';
    renderHeroPreview(canvas, previewClass, previewGender, this.previewStep, 3.6);
  }

  private startPreviewAnim(): void {
    this.stopPreviewAnim();
    this.previewAnimTimer = window.setInterval(() => {
      this.previewStep = (this.previewStep + 1) % 28;
      if (this.screen === 'create') {
        this.drawCreatorPreview();
      } else if (this.screen === 'lobby') {
        this.drawLobbyMainPreview();
      }
    }, 145);
  }

  private stopPreviewAnim(): void {
    if (this.previewAnimTimer !== null) {
      clearInterval(this.previewAnimTimer);
      this.previewAnimTimer = null;
    }
  }

  private mountHudSkeleton(): void {
    this.root.innerHTML = `
      <div class="fantasy-card hud-top-left" id="hud-hero"></div>
      <div class="fantasy-card hud-boss-bar" id="hud-boss-bar" style="display:none;"></div>
      <div class="fantasy-card hud-target" id="hud-target" style="display:none;"></div>
      <div class="hud-top-right">
        <div class="fantasy-card map-badge" id="hud-map-badge"></div>
        <div class="fantasy-card hud-cores-pill" id="hud-cores-pill"></div>
        <div class="hud-menu-buttons">
          <button class="btn btn-sm" id="hud-btn-inv" title="Bolsa [I]"><span>🎒<span class="hud-btn-label"> Bolsa [I]</span></span></button>
          <button class="btn btn-sm" id="hud-btn-char" title="Ficha [C]"><span>📜<span class="hud-btn-label"> Ficha [C]</span></span></button>
          <button class="btn btn-sm" id="hud-btn-quests" title="Missões [L]"><span>📋<span class="hud-btn-label"> Missões [L]</span></span></button>
          <button class="btn btn-sm" id="hud-btn-bestiary" title="Bestiário [B]"><span>📖<span class="hud-btn-label"> Bestiário [B]</span></span></button>
          <button class="btn btn-sm" id="hud-btn-save" title="Salvar"><span>💾<span class="hud-btn-label"> Salvar</span></span></button>
          <button class="btn btn-sm" id="hud-btn-mute" title="Som">🔊</button>
          <button class="btn btn-sm" id="hud-btn-pause" title="Menu [Esc]"><span>☰<span class="hud-btn-label"> [Esc]</span></span></button>
        </div>
        <div class="fantasy-card quest-tracker collapsed" id="hud-quest" style="display:none;"></div>
      </div>

      <button class="fantasy-card hud-mobile-space-btn" id="hud-btn-mobile-space" type="button" title="Alvo / Catar Loot">
        🎯 <span>Loot</span>
      </button>

      <div class="fantasy-card hud-controls-hint ${this.hudControlsHidden ? 'collapsed' : ''}" id="hud-controls-box">
        <button
          class="hud-controls-toggle"
          id="hud-controls-toggle"
          type="button"
          title="${this.hudControlsHidden ? 'Mostrar controles' : 'Ocultar controles'}"
        >
          ${this.hudControlsHidden ? '⌨️ Controles' : '✕'}
        </button>
        <div class="hud-controls-body">
          <div><span class="kbd">↑↓←→</span> / <strong>Clique</strong>: Mover · <span class="kbd">ESPAÇO</span>: Alvo / Loot</div>
          <div><span class="kbd">WASD</span>: Magias · <span class="kbd">L</span>: Missões · <span class="kbd">B</span>: Bestiário</div>
        </div>
      </div>

      <div class="fantasy-card hud-bottom" id="hud-skills"></div>
      <div class="fantasy-card hud-zoom-pill" id="hud-zoom">
        <button class="hud-zoom-btn" id="hud-zoom-out" title="Afastar câmera (-)">−</button>
        <button class="hud-zoom-val" id="hud-zoom-reset" title="Resetar zoom para 1.0× (Tecla 0)">1.0×</button>
        <button class="hud-zoom-btn" id="hud-zoom-in" title="Aproximar câmera (+)">+</button>
      </div>
      <div class="toast-banner" id="hud-toast" style="display:none;"></div>
      <div id="hud-modal-slot"></div>
      <div class="wow-hover-tooltip" id="wow-hover-tooltip"></div>
    `;

    this.root.querySelector('#hud-boss-bar')?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('#btn-rematch-final-boss');
      if (!btn) return;
      this.engine.challengePacifiedFinalBoss();
    });

    this.root.querySelector('#hud-btn-inv')?.addEventListener('click', () => this.engine.toggleModal('inventory'));
    this.root.querySelector('#hud-btn-char')?.addEventListener('click', () => this.engine.toggleModal('character'));
    this.root.querySelector('#hud-btn-quests')?.addEventListener('click', () => this.engine.toggleModal('quests'));
    this.root.querySelector('#hud-btn-bestiary')?.addEventListener('click', () => this.engine.toggleModal('bestiary'));
    this.root.querySelector('#hud-btn-save')?.addEventListener('click', () => this.engine.saveGame(true));
    this.root.querySelector('#hud-btn-mute')?.addEventListener('click', () => this.engine.toggleMute());
    this.root.querySelector('#hud-btn-pause')?.addEventListener('click', () => this.engine.toggleModal('pause'));
    this.root.querySelector('#hud-btn-mobile-space')?.addEventListener('click', () => this.engine.handleSpaceAction());
    this.root.querySelector('#hud-zoom-out')?.addEventListener('click', () => this.engine.adjustZoom(-0.2));
    this.root.querySelector('#hud-zoom-in')?.addEventListener('click', () => this.engine.adjustZoom(0.2));
    this.root.querySelector('#hud-zoom-reset')?.addEventListener('click', () => this.engine.setZoom(1.0));
    this.root.querySelector('#hud-controls-toggle')?.addEventListener('click', () => {
      this.hudControlsHidden = !this.hudControlsHidden;
      try {
        localStorage.setItem('aethelgard_hud_controls_hidden', this.hudControlsHidden ? '1' : '0');
      } catch {
        // Ignore storage quota errors
      }
      const box = this.root.querySelector<HTMLElement>('#hud-controls-box');
      const btn = this.root.querySelector<HTMLButtonElement>('#hud-controls-toggle');
      if (box) box.classList.toggle('collapsed', this.hudControlsHidden);
      if (btn) {
        btn.textContent = this.hudControlsHidden ? '⌨️ Controles' : '✕';
        btn.title = this.hudControlsHidden ? 'Mostrar controles' : 'Ocultar controles';
      }
    });

    // Delegated click & WoW hover tooltips for the bottom skill & potion bar (zero flicker on cooldown ticks)
    const skillBar = this.root.querySelector<HTMLElement>('#hud-skills');
    skillBar?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-skill-key], [data-quick-pot]');
      if (!btn) return;
      if (btn.dataset.skillKey) {
        this.engine.castSkillByKey(btn.dataset.skillKey as 'W' | 'A' | 'S' | 'D');
        return;
      }
      if (btn.dataset.quickPot) {
        this.engine.useQuickPotion(btn.dataset.quickPot as 'hp' | 'mp');
      }
    });
    skillBar?.addEventListener('contextmenu', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-quick-pot]');
      if (!btn?.dataset.quickPot) return;
      e.preventDefault();
      this.engine.cycleQuickPotion(btn.dataset.quickPot as 'hp' | 'mp');
    });
    skillBar?.addEventListener('mousemove', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-skill-key], [data-quick-pot]');
      if (!btn) {
        if (this.hoveredSkillBarKey) {
          this.hoveredSkillBarKey = null;
          this.hideHoverTooltip();
        }
        return;
      }
      const nextKey = btn.dataset.skillKey ? `skill:${btn.dataset.skillKey}` : `pot:${btn.dataset.quickPot}`;
      this.hoveredSkillBarKey = nextKey;
      this.showSkillBarTooltip(btn, nextKey);
    });
    skillBar?.addEventListener('mouseleave', () => {
      if (!this.hoveredSkillBarKey) return;
      this.hoveredSkillBarKey = null;
      this.hideHoverTooltip();
    });

    this.lastSkillBarKey = '';
    this.hoveredSkillBarKey = null;
    this.hudMounted = true;
  }

  public updateHud(snap: GameSnapshot): void {
    if (this.screen !== 'playing') return;
    if (!this.hudMounted) this.mountHudSkeleton();
    this.latestSnap = snap;

    this.updateHeroPanel(snap);
    this.updateTargetPanel(snap);
    this.updateMapAndQuest(snap);
    this.updateSkillBar(snap);
    this.updateToast(snap);
    this.updateModal(snap);
  }

  private updateHeroPanel(snap: GameSnapshot): void {
    const el = this.root.querySelector('#hud-hero');
    if (!el) return;

    const { player, stats } = snap;
    const cls = CLASSES[player.classId];
    const hpPct = Math.max(0, Math.min(100, (player.hp / stats.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (player.mp / stats.maxMp) * 100));
    const xpPct = Math.max(0, Math.min(100, (player.xp / player.xpToNext) * 100));

    const buffs: string[] = [];
    if (player.buffs.shieldTimer > 0) buffs.push(`🛡️ DEF+ ${Math.ceil(player.buffs.shieldTimer)}s`);
    if (player.buffs.stealthTimer > 0) buffs.push(`🌫️ Furtivo ${Math.ceil(player.buffs.stealthTimer)}s`);
    if (player.buffs.hasteTimer > 0) buffs.push(`💨 Vel+ ${Math.ceil(player.buffs.hasteTimer)}s`);
    if (player.buffs.regenTimer > 0) buffs.push(`🌟 Regen ${Math.ceil(player.buffs.regenTimer)}s`);

    el.innerHTML = `
      <div class="hero-hud-row">
        <canvas class="hero-avatar-mini" id="hud-hero-mini" width="48" height="56"></canvas>
        <div style="flex:1;min-width:0;">
          <div class="hero-meta-name">${escapeHtml(player.name)}</div>
          <div class="hero-meta-sub">
            <span>${cls.name} • Nv.${player.level}</span>
            <span style="color:#fbbf24;font-weight:700;">🪙 ${player.gold}</span>
          </div>
        </div>
      </div>

      <div class="bar-wrap">
        <div class="bar-label"><span>HP</span><span>${Math.ceil(player.hp)} / ${stats.maxHp}</span></div>
        <div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
      </div>

      <div class="bar-wrap">
        <div class="bar-label"><span>MP</span><span>${Math.floor(player.mp)} / ${stats.maxMp}</span></div>
        <div class="bar-track"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>
      </div>

      <div class="bar-wrap" style="margin-bottom:0;">
        <div class="bar-label"><span>XP</span><span>${player.xp} / ${player.xpToNext}</span></div>
        <div class="bar-track" style="height:6px;"><div class="bar-fill xp" style="width:${xpPct}%"></div></div>
      </div>

      ${
        buffs.length > 0
          ? `<div class="buff-row">${buffs.map((b) => `<span class="buff-chip">${b}</span>`).join('')}</div>`
          : ''
      }
    `;

    const mini = el.querySelector<HTMLCanvasElement>('#hud-hero-mini');
    if (mini) {
      renderHeroPreview(mini, player.classId, player.gender, 0, 1, player.equipment);
    }
  }

  private updateTargetPanel(snap: GameSnapshot): void {
    const el = this.root.querySelector<HTMLElement>('#hud-target');
    if (!el) return;
    el.style.top = snap.activeBoss ? '74px' : '14px';

    if (snap.selectedMonster) {
      const m = snap.selectedMonster;
      const def = MONSTERS[m.defId];
      if (def.isBoss && snap.activeBoss) {
        el.style.display = 'none';
        return;
      }
      const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
      const shownLevel = m.heroicLevel ?? m.riftLevel ?? def.level;
      const heroicPrefix = m.isAwakened ? '🔥 ' : '';
      el.style.display = 'block';
      el.innerHTML = `
        <div class="target-title" style="color:#fca5a5;">${heroicPrefix}${def.name} <span style="font-size:0.76rem;color:#fde047;">Nv.${shownLevel}</span></div>
        <div class="target-sub">${def.title}</div>
        <div class="bar-track"><div class="bar-fill hp" style="width:${pct}%"></div></div>
        <div style="font-size:0.7rem;margin-top:2px;color:var(--text-muted);">${Math.ceil(m.hp)} / ${m.maxHp} HP</div>
      `;
      return;
    }

    if (snap.selectedNpc) {
      el.style.display = 'block';
      el.innerHTML = `
        <div class="target-title" style="color:#fde047;">${snap.selectedNpc.name}</div>
        <div class="target-sub">${snap.selectedNpc.title} • Clique para conversar</div>
      `;
      return;
    }

    if (snap.selectedChest) {
      el.style.display = 'block';
      el.innerHTML = `
        <div class="target-title" style="color:#fbbf24;">${snap.selectedChest.name}</div>
        <div class="target-sub">${snap.selectedChest.opened ? 'Baú já aberto' : 'Aproxime-se para abrir'}</div>
      `;
      return;
    }

    if (snap.selectedDrop) {
      el.style.display = 'block';
      el.innerHTML = `
        <div class="target-title" style="color:${snap.selectedDrop.color};">${snap.selectedDrop.label}</div>
        <div class="target-sub">Item no chão • Aproxime-se para recolher</div>
      `;
      return;
    }

    if (snap.selectedPortal) {
      const p = snap.selectedPortal;
      el.style.display = 'block';
      el.innerHTML = `
        <div class="target-title" style="color:${p.accentColor};">🌀 ${p.name}</div>
        <div class="target-sub">${p.subtitle} • Aproxime-se para interagir</div>
      `;
      return;
    }

    el.style.display = 'none';
  }

  private findNpcName(npcId: string): string {
    for (const map of ALL_MAPS) {
      const found = map.npcs.find((n) => n.id === npcId);
      if (found) return found.name;
    }
    return 'NPC';
  }

  private biomeLabel(biome: GameSnapshot['map']['biome']): string {
    if (biome === 'fire') return '🔥 Fogo (Cratera Cinzenta)';
    if (biome === 'water') return '💧 Água (Lagoa Abissal)';
    if (biome === 'ice') return '❄️ Gelo (Pico Glacial)';
    if (biome === 'air') return '🌪️ Ar (Santuário das Nuvens)';
    if (biome === 'rift') return '🌀 A Fenda Infinita (Endgame)';
    return '🌲 Floresta (Bosque de Viridiana)';
  }

  private biomeCreaturesLabel(biome: GameSnapshot['map']['biome']): string {
    if (biome === 'fire') return 'Criaturas de Fogo';
    if (biome === 'water') return 'Criaturas da Água';
    if (biome === 'ice') return 'Criaturas do Gelo';
    if (biome === 'air') return 'Criaturas do Ar';
    return 'Criaturas da Floresta';
  }

  private updateMapAndQuest(snap: GameSnapshot): void {
    const mapEl = this.root.querySelector('#hud-map-badge');
    if (mapEl) {
      const biomeIcons: Record<GameSnapshot['map']['biome'], string> = {
        forest: '🌲',
        fire: '🔥',
        water: '💧',
        ice: '❄️',
        air: '🌪️',
        rift: '🌀',
      };
      const riftMinLvl = (Math.max(1, snap.riftFloor) - 1) * 10 + 1;
      const riftMaxLvl = Math.max(1, snap.riftFloor) * 10;
      const riftSecs = Math.ceil(snap.riftFloorTimer);
      const isHighlander = snap.riftMode === 'highlander';
      const timerColor = isHighlander ? '#fb923c' : riftSecs <= 10 ? '#f87171' : '#fde047';
      const activeRec = isHighlander ? snap.bestHighlanderFloor : snap.bestRiftFloor;
      const mapTitle =
        snap.map.biome === 'rift'
          ? isHighlander
            ? '⚔️ Fenda Highlander'
            : '🌀 Fenda Cronometrada'
          : `${biomeIcons[snap.map.biome]} ${snap.map.name}`;
      const sub =
        snap.map.biome === 'rift'
          ? `Andar ${snap.riftFloor} (Nv.${riftMinLvl}–${riftMaxLvl}) • <strong style="color:${timerColor};">${isHighlander ? 'Próx:' : '⏱️'} ${riftSecs}s</strong> • 👾 ${snap.riftWaveRemaining} • 🏆 Rec: ${activeRec}`
          : snap.map.subtitle ?? this.biomeLabel(snap.map.biome);
      mapEl.innerHTML = `
        <div class="map-badge-name">${mapTitle}</div>
        <div class="map-badge-sub">${sub}</div>
      `;
    }

    // 5 Elemental Cores tracker + Guardian Crown + Awakened Mode toggle
    const coresEl = this.root.querySelector<HTMLElement>('#hud-cores-pill');
    if (coresEl) {
      const coreIcons: Array<{ id: 'forest' | 'fire' | 'water' | 'ice' | 'air'; icon: string; name: string }> = [
        { id: 'forest', icon: '🌿', name: 'Núcleo da Floresta' },
        { id: 'fire', icon: '🔥', name: 'Núcleo do Fogo' },
        { id: 'water', icon: '💧', name: 'Núcleo da Água' },
        { id: 'ice', icon: '❄️', name: 'Núcleo do Gelo' },
        { id: 'air', icon: '🌪️', name: 'Núcleo do Ar' },
      ];
      const coreBadges = coreIcons
        .map((c) => {
          const has = snap.collectedCores.includes(c.id);
          return `<span class="core-pip ${has ? 'lit' : ''}" title="${c.name}${has ? ' (Purificado)' : ' (Pendente)'}">${c.icon}</span>`;
        })
        .join('');
      const modeChampHtml = snap.awakenedMode
        ? snap.defeatedFinalBoss
          ? `<span style="font-size:0.65rem;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(245,158,11,0.25);border:1px solid rgba(251,191,36,0.75);color:#fef08a;" title="Conquista: concluiu toda a Campanha no Modo Heroico (Nulívoro Nv. 100)!">🏅 Conquistador</span>`
          : ''
        : snap.defeatedFinalBoss
          ? `<span class="champion-badge" title="Conquista: derrotou Nulívoro no Modo Normal!">★ Guardião</span>`
          : '';
      const heroicBadge = snap.awakenedMode
        ? `<span style="font-size:0.65rem;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(234,88,12,0.28);border:1px solid rgba(251,146,60,0.7);color:#fed7aa;" title="Modo Heroico ativo (para alternar para Normal, volte ao Lobby)">🔥 Modo Heroico</span>`
        : '';
      coresEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
          <span style="font-size:0.68rem;color:var(--text-muted);">Núcleos ${snap.collectedCores.length}/5:</span>
          <span style="display:inline-flex;gap:3px;">${coreBadges}</span>
          ${modeChampHtml}
          ${heroicBadge}
        </div>
      `;
    }

    // Dramatic top-center Boss HP bar when fighting or near a Guardian Boss / Final Boss
    const bossEl = this.root.querySelector<HTMLElement>('#hud-boss-bar');
    if (bossEl) {
      const b = snap.activeBoss;
      if (!b) {
        bossEl.style.display = 'none';
      } else if (b.pacified) {
        bossEl.style.display = 'block';
        bossEl.style.borderColor = b.awakened ? 'rgba(251,146,60,0.7)' : 'rgba(125,211,252,0.6)';
        const desiredMode = b.awakened ? 'heroic_pacified' : 'normal_pacified';
        if (bossEl.dataset.bossBarMode !== desiredMode) {
          bossEl.dataset.bossBarMode = desiredMode;
          bossEl.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="font-family:'Cinzel',serif;font-weight:700;color:${b.awakened ? '#fed7aa' : '#7dd3fc'};font-size:0.86rem;">
                ✨ ${b.name}${b.awakened ? ' Heroico' : ''} — <span style="color:#4ade80;">SUPERADO</span>
              </span>
              ${
                b.awakened
                  ? `<button type="button" class="btn btn-sm" id="btn-rematch-final-boss" style="pointer-events:auto;padding:3px 10px;font-size:0.72rem;background:linear-gradient(180deg,#ea580c,#9a3412);border-color:#fb923c;color:#fff;">🔥 Desafiar Novamente</button>`
                  : `<span style="font-size:0.72rem;color:#fde047;font-weight:600;">Ative o 🔥 Modo Heroico no Lobby para a revanche</span>`
              }
            </div>
          `;
        }
      } else {
        bossEl.dataset.bossBarMode = 'combat';
        const pct = Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100));
        const tags: string[] = [];
        if (b.sealed) tags.push(`<span style="color:#94a3b8;font-size:0.68rem;">🔒 SELADO (Requer 5/5 Núcleos)</span>`);
        if (b.isFinal && !b.sealed) tags.push('<span style="color:#e9d5ff;font-size:0.68rem;">⚡ CHEFE FINAL</span>');
        if (b.awakened) tags.push('<span style="color:#fb923c;font-size:0.68rem;">🔥 HEROICO</span>');
        if (b.enraged) tags.push('<span style="color:#f87171;font-size:0.68rem;font-weight:800;">💢 FASE 2 — FÚRIA</span>');
        const barFill = b.enraged
          ? 'linear-gradient(90deg,#7f1d1d,#dc2626,#f87171)'
          : 'linear-gradient(90deg,#b91c1c,#f97316,#facc15)';
        bossEl.style.display = 'block';
        bossEl.style.borderColor = b.enraged ? 'rgba(239,68,68,0.85)' : 'rgba(250,204,21,0.55)';
        bossEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px;flex-wrap:wrap;">
            <span style="font-family:'Cinzel',serif;font-weight:700;color:${b.enraged ? '#fca5a5' : '#fef08a'};font-size:0.86rem;">
              👑 ${b.name} <span style="font-family:'Inter',sans-serif;font-weight:500;color:#cbd5e1;font-size:0.72rem;">— ${b.title}</span>
              ${tags.length ? ` ${tags.join(' ')}` : ''}
            </span>
            <span style="font-size:0.72rem;color:#fca5a5;font-weight:700;">Nv.${b.level} · ${Math.ceil(b.hp)} / ${b.maxHp}</span>
          </div>
          <div style="height:9px;background:rgba(0,0,0,0.65);border-radius:4px;overflow:hidden;border:1px solid ${b.enraged ? 'rgba(239,68,68,0.75)' : 'rgba(250,204,21,0.4)'};">
            <div style="height:100%;width:${pct.toFixed(1)}%;background:${barFill};transition:width 0.12s;"></div>
          </div>
        `;
      }
    }

    const muteBtn = this.root.querySelector('#hud-btn-mute');
    if (muteBtn) muteBtn.textContent = snap.muted ? '🔇' : '🔊';

    const zoomVal = this.root.querySelector('#hud-zoom-reset');
    if (zoomVal) zoomVal.textContent = `${snap.zoom.toFixed(1)}×`;

    const charBtn = this.root.querySelector('#hud-btn-char');
    if (charBtn) {
      const pts = snap.player.unspentAttributePoints;
      charBtn.innerHTML =
        pts > 0
          ? `<span>📜<span class="hud-btn-label"> Ficha [C]</span></span> <span class="hud-pts-badge">+${pts}</span>`
          : '<span>📜<span class="hud-btn-label"> Ficha [C]</span></span>';
    }

    const questBtn = this.root.querySelector('#hud-btn-quests');
    const activeQuests = snap.quests.filter((q) => q.status === 'active');
    const airBossDone = snap.quests.some((q) => q.questId === 'quest_air_boss' && q.status === 'completed');
    const availableQuests = snap.quests.filter((q) => {
      if (q.status !== 'available') return false;
      if (q.questId === 'quest_final_nulivoro' && !airBossDone) return false;
      const def = getQuestDef(q.questId, snap.awakenedMode);
      return def?.biome === snap.map.biome;
    });
    const readyCount = activeQuests.filter((q) => {
      const def = getQuestDef(q.questId, snap.awakenedMode);
      return def ? isQuestReadyToTurnIn(def, q) : false;
    }).length;

    if (questBtn) {
      questBtn.innerHTML =
        readyCount > 0
          ? `<span>📋<span class="hud-btn-label"> Missões [L]</span></span> <span class="hud-pts-badge" style="background:#4ade80;" title="${readyCount} missão(ões) pronta(s) para entregar">✓ ${readyCount}</span>`
          : '<span>📋<span class="hud-btn-label"> Missões [L]</span></span>';
    }

    const questEl = this.root.querySelector<HTMLElement>('#hud-quest');
    if (!questEl) return;

    const pendingTotal = activeQuests.length + availableQuests.length;
    const trackerKey = JSON.stringify({
      map: snap.map.id,
      heroic: snap.awakenedMode,
      exp: this.questTrackerExpanded,
      a: activeQuests,
      av: availableQuests.map((q) => q.questId),
    });
    if (trackerKey === this.lastQuestTrackerKey) return;
    this.lastQuestTrackerKey = trackerKey;

    // Never show completed quests on the main HUD; hide completely if none active/available
    if (pendingTotal === 0) {
      questEl.style.display = 'none';
      questEl.innerHTML = '';
      return;
    }

    questEl.style.display = 'block';
    questEl.classList.toggle('collapsed', !this.questTrackerExpanded);

    const headerSummary =
      activeQuests.length > 0
        ? `📋 Missões (${activeQuests.length} ativa${activeQuests.length > 1 ? 's' : ''}${availableQuests.length > 0 ? ` · ${availableQuests.length} disp.` : ''})`
        : `❗ Missões (${availableQuests.length} ${availableQuests.length > 1 ? 'disponíveis' : 'disponível'})`;

    const expandedBody = this.questTrackerExpanded
      ? `
        <div class="quest-tracker-body">
          ${activeQuests
            .map((qp) => {
              const def = getQuestDef(qp.questId, snap.awakenedMode);
              if (!def) return '';
              const ready = isQuestReadyToTurnIn(def, qp);
              const giver = this.findNpcName(def.giverNpcId);
              const monsterLabel = def.targetMonsterSpecies
                ? MONSTERS[def.targetMonsterSpecies].name
                : 'Criaturas';
              return `
                <div class="quest-tracker-item">
                  <div style="font-weight:700;color:${ready ? '#4ade80' : '#93c5fd'};">
                    ${ready ? '✔' : def.kind === 'main' ? '★' : '▸'} ${def.title}
                  </div>
                  ${
                    def.monstersRequired > 0
                      ? `<div>• ${monsterLabel}: <strong>${qp.monstersDefeated}/${def.monstersRequired}</strong></div>`
                      : ''
                  }
                  ${
                    def.chestsRequired > 0
                      ? `<div>• Baús: <strong>${qp.chestsOpened}/${def.chestsRequired}</strong></div>`
                      : ''
                  }
                  ${
                    ready
                      ? `<div style="color:#4ade80;font-weight:700;margin-top:2px;">Entregar para ${giver}!</div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}

          ${availableQuests
            .map((qp) => {
              const def = getQuestDef(qp.questId, snap.awakenedMode);
              if (!def) return '';
              const giver = this.findNpcName(def.giverNpcId);
              return `
                <div class="quest-tracker-item">
                  <div style="color:#fde047;font-weight:700;">${def.kind === 'main' ? '★' : '❗'} ${def.title}</div>
                  <div style="color:var(--text-muted);font-size:0.7rem;">Fale com <strong>${giver}</strong></div>
                </div>
              `;
            })
            .join('')}

          <button class="btn btn-sm" id="btn-tracker-open-log" style="width:100%;margin-top:2px;">
            Abrir Diário [L]
          </button>
        </div>
      `
      : '';

    questEl.innerHTML = `
      <button class="quest-tracker-toggle" id="btn-toggle-quest-tracker" title="Expandir ou encolher missões">
        <span>${headerSummary}</span>
        <span>${this.questTrackerExpanded ? '▾' : '▸'}</span>
      </button>
      ${expandedBody}
    `;

    questEl.querySelector('#btn-toggle-quest-tracker')?.addEventListener('click', () => {
      this.questTrackerExpanded = !this.questTrackerExpanded;
      this.lastQuestTrackerKey = '';
      if (this.latestSnap) this.updateMapAndQuest(this.latestSnap);
    });
    questEl.querySelector('#btn-tracker-open-log')?.addEventListener('click', () => {
      this.engine.toggleModal('quests');
    });
  }

  private showSkillBarTooltip(anchorEl: HTMLElement, hoverKey: string): void {
    const snap = this.latestSnap;
    const tooltipEl = this.root.querySelector<HTMLElement>('#wow-hover-tooltip');
    if (!snap || !tooltipEl) return;

    const { player, stats } = snap;
    let html = '';

    if (hoverKey.startsWith('skill:')) {
      const key = hoverKey.slice(6);
      const cls = CLASSES[player.classId];
      const sk = cls.skills.find((s) => s.key === key);
      if (!sk) return;

      const cd = player.skillCooldowns[sk.id] ?? 0;
      const effectiveMana = Math.max(1, Math.round(sk.manaCost * stats.manaCostMult));
      const effectiveCd = Math.max(0.5, Number((sk.cooldown * stats.cooldownMult).toFixed(1)));
      const hasMana = player.mp >= effectiveMana;
      const rangeText = sk.range > 0 ? `🎯 Alcance ${sk.range}` : '✨ Uso pessoal';
      const statusText =
        cd > 0
          ? `<span style="color:#fca5a5;">Em recarga (${cd.toFixed(1)}s)</span>`
          : !hasMana
            ? `<span style="color:#60a5fa;">Mana insuficiente</span>`
            : `<span style="color:#86efac;">Pronta · Tecla ${sk.key} / ${sk.altKey}</span>`;

      html = `
        <div class="wow-tt-card" style="width:248px;">
          <div class="wow-tt-name" style="color:#fef08a;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span>${sk.icon} ${sk.name}</span>
            <span class="kbd">${sk.key}</span>
          </div>
          <div class="wow-tt-meta" style="margin-top:2px;">
            <span style="color:#93c5fd;">💧 ${effectiveMana} MP</span>
            <span>⏱️ ${effectiveCd}s</span>
            <span>${rangeText}</span>
          </div>
          <div class="wow-tt-desc" style="font-style:normal;color:#e2e8f0;margin-top:4px;">${sk.description}</div>
          <div class="wow-tt-footer" style="margin-top:6px;">
            ${statusText}
          </div>
        </div>
      `;
    } else if (hoverKey.startsWith('pot:')) {
      const kind = hoverKey.slice(4) as 'hp' | 'mp';
      const available = this.engine.getAvailableQuickPotionIds(kind);
      const activeId = this.engine.getResolvedQuickPotionId(kind);
      const activeItem = activeId ? ITEMS[activeId] : null;
      const activeCount = activeId
        ? player.inventory.filter((s) => s.itemId === activeId).reduce((acc, s) => acc + s.quantity, 0)
        : 0;
      const keyLabel = kind === 'hp' ? 'Q / 5' : 'E / 6';
      const title = activeItem
        ? `${activeItem.icon} ${activeItem.name}`
        : kind === 'hp'
          ? '🧪 Poção de Vida'
          : '💧 Poção de Mana';
      const accent = activeItem ? activeItem.color : kind === 'hp' ? '#fca5a5' : '#93c5fd';
      const swapHint =
        available.length > 1
          ? `<div style="margin-top:4px;font-size:0.68rem;color:#fde047;">⇄ Clique direito no atalho para trocar (${available.length} tipos na bolsa)</div>`
          : `<div style="margin-top:4px;font-size:0.68rem;color:#94a3b8;">Dica: você também pode escolher a poção na Mochila [I]</div>`;

      html = `
        <div class="wow-tt-card" style="width:254px;">
          <div class="wow-tt-name" style="color:${accent};display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span>${title}</span>
            <span class="kbd">${kind === 'hp' ? 'Q' : 'E'}</span>
          </div>
          <div class="wow-tt-desc" style="font-style:normal;color:#e2e8f0;margin-top:4px;">
            ${
              activeItem
                ? activeItem.description
                : kind === 'hp'
                  ? 'Nenhuma poção de Vida usável na mochila.'
                  : 'Nenhuma poção de Mana usável na mochila.'
            }
          </div>
          ${swapHint}
          <div class="wow-tt-footer" style="margin-top:6px;">
            <span style="color:${activeCount > 0 ? '#86efac' : '#f87171'};">Quantidade: ${activeCount}×</span>
            <span>Atalho ${keyLabel}</span>
          </div>
        </div>
      `;
    }

    if (!html) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.add('visible');

    // Position cleanly centered above the hovered action bar slot
    const btnRect = anchorEl.getBoundingClientRect();
    const ttRect = tooltipEl.getBoundingClientRect();
    const x = Math.max(
      8,
      Math.min(window.innerWidth - ttRect.width - 8, btnRect.left + btnRect.width / 2 - ttRect.width / 2)
    );
    const y = Math.max(8, btnRect.top - ttRect.height - 10);
    tooltipEl.style.left = `${Math.round(x)}px`;
    tooltipEl.style.top = `${Math.round(y)}px`;
  }

  private updateSkillBar(snap: GameSnapshot): void {
    const bar = this.root.querySelector('#hud-skills');
    if (!bar) return;

    const cls = CLASSES[snap.player.classId];
    const hpAvailable = this.engine.getAvailableQuickPotionIds('hp');
    const mpAvailable = this.engine.getAvailableQuickPotionIds('mp');
    const activeHpId = this.engine.getResolvedQuickPotionId('hp');
    const activeMpId = this.engine.getResolvedQuickPotionId('mp');
    const activeHpItem = activeHpId ? ITEMS[activeHpId] : null;
    const activeMpItem = activeMpId ? ITEMS[activeMpId] : null;
    const hpPotCount = activeHpId
      ? snap.player.inventory.filter((s) => s.itemId === activeHpId).reduce((acc, s) => acc + s.quantity, 0)
      : 0;
    const mpPotCount = activeMpId
      ? snap.player.inventory.filter((s) => s.itemId === activeMpId).reduce((acc, s) => acc + s.quantity, 0)
      : 0;

    const shortPotLabel = (itemId: string | null, fallback: string): string => {
      if (itemId === 'potion_hp_supreme') return 'Supremo';
      if (itemId === 'potion_hp_large') return 'Elixir';
      if (itemId === 'potion_hp_small') return 'Vida';
      if (itemId === 'potion_mp_large') return 'Safira';
      if (itemId === 'potion_mp_small') return 'Mana';
      return fallback;
    };

    const skillBarSig = JSON.stringify({
      c: snap.player.classId,
      hpId: activeHpId,
      hp: hpPotCount,
      hpN: hpAvailable.length,
      mpId: activeMpId,
      mp: mpPotCount,
      mpN: mpAvailable.length,
      cds: cls.skills.map((sk) => Number((snap.player.skillCooldowns[sk.id] ?? 0).toFixed(1))),
      manaCostMult: Number(snap.stats.manaCostMult.toFixed(2)),
    });
    if (skillBarSig === this.lastSkillBarKey) return;
    this.lastSkillBarKey = skillBarSig;

    const rarityBorder = (rarity?: string): string => {
      if (rarity === 'rare') return 'border-color:rgba(96,165,250,0.75);';
      if (rarity === 'uncommon') return 'border-color:rgba(74,222,128,0.68);';
      return '';
    };

    bar.innerHTML = `
      ${cls.skills
        .map((sk) => {
          const cd = snap.player.skillCooldowns[sk.id] ?? 0;
          const onCd = cd > 0;
          const effMana = Math.max(1, Math.round(sk.manaCost * snap.stats.manaCostMult));
          return `
            <button
              class="skill-slot ${onCd ? 'on-cd' : ''}"
              data-skill-key="${sk.key}"
            >
              <span class="skill-key-badge">${sk.key}</span>
              <span class="skill-mana-badge">${effMana}</span>
              <span class="skill-icon">${sk.icon}</span>
              <span class="skill-label">${sk.name}</span>
              ${onCd ? `<div class="skill-cd-overlay">${cd.toFixed(1)}</div>` : ''}
            </button>
          `;
        })
        .join('')}
      <div class="divider-v"></div>
      <button class="skill-slot" data-quick-pot="hp" style="${rarityBorder(activeHpItem?.rarity)}">
        <span class="skill-key-badge">Q${hpAvailable.length > 1 ? '⇄' : ''}</span>
        <span class="skill-mana-badge" style="color:#fca5a5;">x${hpPotCount}</span>
        <span class="skill-icon">${activeHpItem?.icon ?? '🧪'}</span>
        <span class="skill-label">${shortPotLabel(activeHpId, 'Vida')}</span>
      </button>
      <button class="skill-slot" data-quick-pot="mp" style="${rarityBorder(activeMpItem?.rarity)}">
        <span class="skill-key-badge">E${mpAvailable.length > 1 ? '⇄' : ''}</span>
        <span class="skill-mana-badge" style="color:#93c5fd;">x${mpPotCount}</span>
        <span class="skill-icon">${activeMpItem?.icon ?? '💧'}</span>
        <span class="skill-label">${shortPotLabel(activeMpId, 'Mana')}</span>
      </button>
    `;

    // Refresh live tooltip content if user is currently hovering a skill/potion slot
    if (this.hoveredSkillBarKey && snap.openModal === 'none') {
      const sel = this.hoveredSkillBarKey.startsWith('skill:')
        ? `[data-skill-key="${this.hoveredSkillBarKey.slice(6)}"]`
        : `[data-quick-pot="${this.hoveredSkillBarKey.slice(4)}"]`;
      const activeBtn = bar.querySelector<HTMLElement>(sel);
      if (activeBtn) this.showSkillBarTooltip(activeBtn, this.hoveredSkillBarKey);
    }
  }

  private updateToast(snap: GameSnapshot): void {
    const el = this.root.querySelector<HTMLElement>('#hud-toast');
    if (!el) return;
    if (!snap.toast) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    el.textContent = snap.toast;
  }

  private updateModal(snap: GameSnapshot): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (!slot) return;

    if (snap.openModal === 'npc' && this.lastOpenModal !== 'npc' && snap.activeNpc) {
      const hasReadyQuest = snap.quests.some((qp) => {
        const def = getQuestDef(qp.questId, snap.awakenedMode);
        return def?.giverNpcId === snap.activeNpc!.id && isQuestReadyToTurnIn(def, qp);
      });
      this.shopTab = hasReadyQuest ? 'quest' : 'buy';
      this.buyCategoryFilter = 'all';
      this.buyRarityFilter = 'all';
      this.buyUsableOnly = true;
    }
    this.lastOpenModal = snap.openModal;

    const modalSig = JSON.stringify({
      m: snap.openModal,
      map: snap.map.id,
      npc: snap.activeNpc?.id ?? null,
      portal: snap.activePortal?.id ?? null,
      uportals: snap.unlockedPortalIds,
      gold: snap.player.gold,
      inv: snap.player.inventory,
      qhp: snap.player.quickHpPotionId ?? null,
      qmp: snap.player.quickMpPotionId ?? null,
      bagCap: snap.player.bagCapacity,
      eq: snap.player.equipment,
      q: snap.quests,
      qtab: this.questLogTab,
      confAbandon: this.confirmAbandonQuestId,
      best: snap.bestiary,
      bsel: this.selectedBestiarySpecies,
      lvl: snap.player.level,
      attrs: snap.player.attributes,
      pts: snap.player.unspentAttributePoints,
      respec: snap.player.respecCount,
      sel: this.selectedInvSelection,
      pend: this.pendingAttrs,
      step: this.attrStep,
      ctab: this.charModalTab,
      confBag: this.confirmBagExpandOpen,
      stab: this.shopTab,
      bcat: this.buyCategoryFilter,
      brfilt: this.buyRarityFilter,
      busable: this.buyUsableOnly,
      bpqty: this.buyPotionQtyByItem,
      sfilt: this.sellRarityFilter,
      bulkSell: this.confirmBulkSellRarity,
      singleLegSell: this.confirmSingleLegendarySell,
      rmode: this.selectedRiftMode,
      vic: snap.victorySummary?.record.id ?? null,
    });

    if (modalSig === this.lastModalKey) return;
    this.lastModalKey = modalSig;

    if (snap.openModal !== 'inventory' && snap.openModal !== 'character' && snap.openModal !== 'bestiary' && snap.openModal !== 'npc') {
      this.stopPaperDollAnim();
      this.hideHoverTooltip();
    }
    if (snap.openModal !== 'inventory') {
      this.confirmBagExpandOpen = false;
    }
    if (snap.openModal !== 'quests' && snap.openModal !== 'npc') {
      this.confirmAbandonQuestId = null;
    }
    if (snap.openModal !== 'npc') {
      this.shopTab = 'buy';
      this.buyPotionQtyByItem = {};
      this.sellRarityFilter = 'all';
      this.confirmBulkSellRarity = null;
      this.confirmSingleLegendarySell = null;
    }
    if (snap.openModal !== 'character') {
      this.pendingAttrs = { ...EMPTY_ATTRIBUTES };
      this.charModalTab = 'attributes';
    }

    if (snap.openModal === 'none') {
      slot.innerHTML = '';
      return;
    }

    if (snap.openModal === 'inventory') {
      this.renderInventoryModal(slot, snap);
      this.startPaperDollAnim();
      return;
    }
    if (snap.openModal === 'character') {
      this.renderCharacterModal(slot, snap);
      this.startPaperDollAnim();
      return;
    }
    if (snap.openModal === 'quests') {
      this.renderQuestsModal(slot, snap);
      return;
    }
    if (snap.openModal === 'bestiary') {
      this.renderBestiaryModal(slot, snap);
      this.startPaperDollAnim();
      return;
    }
    if (snap.openModal === 'npc' && snap.activeNpc) {
      this.renderNpcModal(slot, snap);
      return;
    }
    if (snap.openModal === 'portal' && snap.activePortal) {
      this.renderPortalModal(slot, snap);
      return;
    }
    if (snap.openModal === 'victory' && snap.victorySummary) {
      this.renderVictoryModal(slot, snap);
      return;
    }
    if (snap.openModal === 'pause') {
      this.renderPauseModal(slot);
    }
  }

  private formatRunTime(totalSeconds: number): string {
    const secs = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const pad = (n: number): string => String(n).padStart(2, '0');
    if (h > 0) return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
    return `${pad(m)}m ${pad(s)}s`;
  }

  private renderTop5RowsHtml(top5: CampaignRunRecord[], highlightRunId?: string): string {
    if (top5.length === 0) {
      return `
        <div style="text-align:center;color:var(--text-muted);font-size:0.82rem;padding:18px 8px;">
          Nenhuma finalização registrada ainda.<br />
          Derrote <strong>Nulívoro</strong> no Santuário das Nuvens para inaugurar o Top 5 da sua conta!
        </div>
      `;
    }

    const medals = ['🥇', '🥈', '🥉', '#4', '#5'];
    return top5
      .map((run, idx) => {
        const cls = CLASSES[run.classId];
        const isCurrent = Boolean(highlightRunId && run.id === highlightRunId);
        const modeBadge =
          run.mode === 'awakened'
            ? `<span style="font-size:0.64rem;font-weight:800;padding:1px 6px;border-radius:999px;background:rgba(249,115,22,0.2);color:#fb923c;border:1px solid rgba(249,115,22,0.5);">🔥 Heroico</span>`
            : `<span style="font-size:0.64rem;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.4);">⚔️ Normal</span>`;
        const dateStr = new Date(run.completedAt).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        });
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:8px;border:1px solid ${isCurrent ? 'rgba(250,204,21,0.75)' : 'rgba(255,255,255,0.08)'};background:${isCurrent ? 'rgba(250,204,21,0.12)' : 'rgba(15,23,42,0.55)'};">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <span style="width:24px;text-align:center;font-weight:800;color:${idx === 0 ? '#fde047' : '#cbd5e1'};font-size:${idx < 3 ? '0.96rem' : '0.78rem'};">${medals[idx] ?? `#${idx + 1}`}</span>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="color:#f8fafc;font-size:0.84rem;">${escapeHtml(run.characterName)}</strong>
                  <span style="color:${cls.primaryColor};font-size:0.72rem;font-weight:700;">${cls.name} Nv.${run.level}</span>
                  ${modeBadge}
                  ${isCurrent ? `<span style="font-size:0.62rem;font-weight:800;color:#fde047;">★ ESTA RUN</span>` : ''}
                </div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              <span style="font-size:0.68rem;color:var(--text-muted);">${dateStr}</span>
              <span style="font-family:'JetBrains Mono',monospace;font-weight:800;color:#fef08a;font-size:0.9rem;">⏱️ ${this.formatRunTime(run.totalSeconds)}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  private async refreshGlobalLeaderboard(): Promise<void> {
    if (!isCloudConfigured()) return;
    this.leaderboardLoading = true;
    this.leaderboardError = null;
    if (this.screen === 'lobby' && this.showTop5OnLobby) {
      this.renderLobby();
    }

    if (this.leaderboardTab === 'campaign_normal' || this.leaderboardTab === 'campaign_awakened') {
      const mode = this.leaderboardTab === 'campaign_awakened' ? 'awakened' : 'normal';
      const res = await cloudFetchGlobalCampaignLeaderboard(mode, 20);
      this.leaderboardLoading = false;
      this.leaderboardError = res.ok ? null : (res.error ?? 'Erro ao carregar ranking.');
      this.globalCampaignEntries = res.entries;
    } else {
      const mode: RiftMode = this.leaderboardTab === 'rift_highlander' ? 'highlander' : 'timed';
      const res = await cloudFetchGlobalRiftLeaderboard(mode, 20);
      this.leaderboardLoading = false;
      this.leaderboardError = res.ok ? null : (res.error ?? 'Erro ao carregar ranking.');
      this.globalRiftEntries = res.entries;
    }

    if (this.screen === 'lobby' && this.showTop5OnLobby) {
      this.renderLobby();
    }
  }

  private renderGlobalLeaderboardRowsHtml(currentAccountId: string): string {
    if (this.leaderboardLoading) {
      return `<div style="padding:22px;text-align:center;color:#94a3b8;font-size:0.82rem;">⏳ Carregando ranking global...</div>`;
    }
    if (this.leaderboardError) {
      return `<div style="padding:16px;text-align:center;color:#fca5a5;font-size:0.8rem;line-height:1.45;">${escapeHtml(this.leaderboardError)}</div>`;
    }

    const medals = ['🥇', '🥈', '🥉'];
    const isCampaign =
      this.leaderboardTab === 'campaign_normal' || this.leaderboardTab === 'campaign_awakened';

    if (isCampaign) {
      if (this.globalCampaignEntries.length === 0) {
        return `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.8rem;">
          Nenhum jogador completou este modo ainda.<br/>Seja o primeiro a derrotar <strong>Nulívoro</strong> e liderar o ranking global!
        </div>`;
      }
      return this.globalCampaignEntries
        .map((entry, idx) => {
          const cls = CLASSES[entry.classId] ?? CLASSES.warrior;
          const isMine = entry.userId === currentAccountId;
          const badge = medals[idx] ?? `#${idx + 1}`;
          const dateStr = new Date(entry.completedAt).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
          });
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:8px;background:${isMine ? 'rgba(250,204,21,0.14)' : 'rgba(15,23,42,0.68)'};border:1px solid ${isMine ? 'rgba(250,204,21,0.55)' : 'rgba(255,255,255,0.08)'};">
              <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                <span style="min-width:26px;text-align:center;font-weight:800;font-size:0.88rem;color:${idx < 3 ? '#fde047' : '#94a3b8'};">${badge}</span>
                <div style="min-width:0;">
                  <div style="font-weight:700;color:#f8fafc;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${escapeHtml(entry.characterName)}
                    <span style="font-size:0.7rem;color:#94a3b8;font-weight:500;">(${escapeHtml(entry.playerName)}${isMine ? ' • Você' : ''})</span>
                  </div>
                  <div style="font-size:0.7rem;color:var(--text-muted);">
                    <span style="color:${cls.primaryColor};font-weight:700;">${cls.name}</span> • Nv.${entry.level} • ${dateStr}
                  </div>
                </div>
              </div>
              <span style="font-family:'JetBrains Mono',monospace;font-weight:800;color:#fef08a;font-size:0.9rem;flex-shrink:0;">
                ⏱️ ${this.formatRunTime(entry.totalSeconds)}
              </span>
            </div>
          `;
        })
        .join('');
    }

    if (this.globalRiftEntries.length === 0) {
      return `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.8rem;">
        Nenhum recorde da Fenda registrado ainda neste modo.<br/>Entre na <strong>Fenda Infinita</strong> para conquistar o topo!
      </div>`;
    }

    return this.globalRiftEntries
      .map((entry, idx) => {
        const cls = CLASSES[entry.classId] ?? CLASSES.warrior;
        const isMine = entry.userId === currentAccountId;
        const badge = medals[idx] ?? `#${idx + 1}`;
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:8px;background:${isMine ? 'rgba(250,204,21,0.14)' : 'rgba(15,23,42,0.68)'};border:1px solid ${isMine ? 'rgba(250,204,21,0.55)' : 'rgba(255,255,255,0.08)'};">
            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
              <span style="min-width:26px;text-align:center;font-weight:800;font-size:0.88rem;color:${idx < 3 ? '#fde047' : '#94a3b8'};">${badge}</span>
              <div style="min-width:0;">
                <div style="font-weight:700;color:#f8fafc;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(entry.characterName)}
                  <span style="font-size:0.7rem;color:#94a3b8;font-weight:500;">(${escapeHtml(entry.playerName)}${isMine ? ' • Você' : ''})</span>
                </div>
                <div style="font-size:0.7rem;color:var(--text-muted);">
                  <span style="color:${cls.primaryColor};font-weight:700;">${cls.name}</span> • Nv.${entry.level}
                </div>
              </div>
            </div>
            <span style="font-family:'JetBrains Mono',monospace;font-weight:800;color:#c084fc;font-size:0.9rem;flex-shrink:0;">
              🌀 Andar ${entry.bestFloor}
            </span>
          </div>
        `;
      })
      .join('');
  }

  private renderLobbyTop5Overlay(accountId: string): string {
    const top5 = getAccountTopCampaignRuns(accountId, 5);
    const cloudAvailable = isCloudConfigured();
    const showingGlobal = cloudAvailable && this.leaderboardScope === 'global';

    return `
      <div class="confirm-overlay" id="lobby-top5-overlay">
        <div class="fantasy-card" style="width:min(620px,94vw);max-height:84vh;display:flex;flex-direction:column;padding:18px 22px;">
          <div class="modal-header" style="margin-bottom:10px;padding-bottom:8px;">
            <h3 style="color:#fef08a;">🏆 Ranking de Aethelgard</h3>
            <div style="display:flex;align-items:center;gap:6px;">
              ${showingGlobal ? `<button class="btn btn-sm" id="btn-lb-refresh" title="Atualizar">↻</button>` : ''}
              <button class="btn btn-sm" id="btn-close-lobby-top5">✕</button>
            </div>
          </div>

          <div style="display:flex;gap:8px;margin-bottom:10px;">
            ${
              cloudAvailable
                ? `<button class="btn btn-sm ${showingGlobal ? 'btn-primary' : ''}" data-lb-scope="global" style="flex:1;">
                     🌐 Ranking Global
                   </button>`
                : ''
            }
            <button class="btn btn-sm ${!showingGlobal ? 'btn-primary' : ''}" data-lb-scope="personal" style="flex:1;">
              👤 Meus Recordes (Top 5)
            </button>
          </div>

          ${
            showingGlobal
              ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px;">
                   <button class="btn btn-sm ${this.leaderboardTab === 'campaign_normal' ? 'btn-primary' : ''}" data-lb-tab="campaign_normal" style="font-size:0.7rem;padding:6px 4px;">⚔️ Campanha</button>
                   <button class="btn btn-sm ${this.leaderboardTab === 'campaign_awakened' ? 'btn-primary' : ''}" data-lb-tab="campaign_awakened" style="font-size:0.7rem;padding:6px 4px;">🔥 Heroico</button>
                   <button class="btn btn-sm ${this.leaderboardTab === 'rift_timed' ? 'btn-primary' : ''}" data-lb-tab="rift_timed" style="font-size:0.7rem;padding:6px 4px;">⏱️ Fenda</button>
                   <button class="btn btn-sm ${this.leaderboardTab === 'rift_highlander' ? 'btn-primary' : ''}" data-lb-tab="rift_highlander" style="font-size:0.7rem;padding:6px 4px;">⚔️ Highlander</button>
                 </div>`
              : ''
          }

          <div style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;padding-right:2px;flex:1;">
            ${showingGlobal ? this.renderGlobalLeaderboardRowsHtml(accountId) : this.renderTop5RowsHtml(top5)}
          </div>

          <div style="margin-top:12px;font-size:0.7rem;color:var(--text-muted);text-align:center;">
            ${
              showingGlobal
                ? 'Jogue conectado para registrar seus recordes no Ranking Global!'
                : 'Os tempos da campanha são registrados em sigilo durante a jornada e revelados ao derrotar Nulívoro.'
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderVictoryModal(slot: Element, snap: GameSnapshot): void {
    const summary = snap.victorySummary;
    if (!summary) return;
    const { record, rank, top5 } = summary;
    const cls = CLASSES[record.classId];
    const isAwakened = record.mode === 'awakened';

    const coreMeta: Array<{ id: 'forest' | 'fire' | 'water' | 'ice' | 'air'; icon: string; name: string }> = [
      { id: 'forest', icon: '🌿', name: 'Floresta' },
      { id: 'fire', icon: '🔥', name: 'Fogo' },
      { id: 'water', icon: '💧', name: 'Água' },
      { id: 'ice', icon: '❄️', name: 'Gelo' },
      { id: 'air', icon: '🌪️', name: 'Ar' },
    ];
    const splitChips = coreMeta
      .filter((c) => record.coreSplits[c.id] !== undefined)
      .map(
        (c) =>
          `<span class="stat-pill" style="font-size:0.7rem;">${c.icon} ${c.name}: <strong>${this.formatRunTime(record.coreSplits[c.id]!)}</strong></span>`
      )
      .join('');
    const questsTimedCount = Object.keys(record.questSplits).length;

    const rankBanner =
      rank === 1
        ? `<div style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.65);color:#fde047;font-size:0.74rem;font-weight:800;margin-top:6px;">🥇 NOVO RECORDE DA CONTA!</div>`
        : rank <= 5
          ? `<div style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(74,222,128,0.16);border:1px solid rgba(74,222,128,0.5);color:#86efac;font-size:0.74rem;font-weight:700;margin-top:6px;">🏅 #${rank} Melhor Tempo da Conta!</div>`
          : '';

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card" style="width:min(580px,94vw);max-height:88vh;overflow-y:auto;padding:20px 22px;border-color:rgba(250,204,21,0.7);">
          <div style="text-align:center;margin-bottom:14px;">
            <div style="font-size:2rem;line-height:1;">🏆</div>
            <h3 style="font-family:'Cinzel',serif;margin:6px 0 2px;color:#fef08a;font-size:1.28rem;">
              NULÍVORO DERROTADO!
            </h3>
            <div style="font-size:0.78rem;color:#cbd5e1;">
              <strong>${escapeHtml(record.characterName)}</strong> (<span style="color:${cls.primaryColor};font-weight:700;">${cls.name} Nv.${record.level}</span>) •
              ${isAwakened ? '<span style="color:#fb923c;font-weight:700;">🔥 Modo Heroico — Campanha Concluída</span>' : '<span style="color:#7dd3fc;font-weight:700;">⚔️ Modo Normal — Campanha Concluída</span>'}
            </div>
            <div style="margin-top:6px;">
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:0.72rem;font-weight:800;${
                isAwakened
                  ? 'background:rgba(234,88,12,0.24);border:1px solid rgba(251,146,60,0.7);color:#fed7aa;'
                  : 'background:rgba(250,204,21,0.2);border:1px solid rgba(250,204,21,0.6);color:#fde047;'
              }">
                🏅 Conquista: ${isAwakened ? '🔥 Conquistador Heroico' : '★ Guardião de Aethelgard'}
              </span>
            </div>

            <div style="margin:12px auto 4px;padding:10px 16px;border-radius:10px;background:rgba(15,23,42,0.78);border:1px solid rgba(250,204,21,0.45);display:inline-block;">
              <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;">
                ${isAwakened ? 'Tempo Total da Campanha Heroica' : 'Tempo Total da Jornada'}
              </div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:1.55rem;font-weight:800;color:#fde047;margin-top:2px;">
                ⏱️ ${this.formatRunTime(record.totalSeconds)}
              </div>
              ${rankBanner}
            </div>
          </div>

          ${
            splitChips || questsTimedCount > 0
              ? `<div style="margin-bottom:14px;padding:9px 11px;border-radius:8px;background:rgba(15,23,42,0.5);border:1px solid rgba(255,255,255,0.08);">
                   <div style="font-size:0.7rem;color:#94a3b8;font-weight:700;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">
                     📜 Marcos da Jornada ${questsTimedCount > 0 ? `• ${questsTimedCount} missões cronometradas` : ''}
                   </div>
                   <div class="stat-pills" style="gap:5px;">
                     ${splitChips || `<span style="font-size:0.72rem;color:var(--text-muted);">Todos os 5 Núcleos purificados</span>`}
                   </div>
                 </div>`
              : ''
          }

          <div style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
              <span style="font-family:'Cinzel',serif;font-weight:700;color:#fef08a;font-size:0.9rem;">
                🏆 Top 5 Melhores Tempos da Conta
              </span>
              <span style="font-size:0.68rem;color:${this.currentAccountId && getAccountById(this.currentAccountId)?.isCloud ? '#38bdf8' : 'var(--text-muted)'};">
                ${this.currentAccountId && getAccountById(this.currentAccountId)?.isCloud ? '☁️ Enviado ao Ranking Global!' : '💻 Modo Local'}
              </span>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${this.renderTop5RowsHtml(top5, record.id)}
            </div>
          </div>

          <div style="display:flex;justify-content:center;">
            <button class="btn btn-primary" id="btn-close-victory" style="min-width:220px;">
              ⚔️ Continuar em Aethelgard
            </button>
          </div>
        </div>
      </div>
    `;

    this.wireModalDismiss(slot);
    slot.querySelector('#btn-close-victory')?.addEventListener('click', () => this.engine.closeModal());
  }

  private drawPaperDollAvatar(): void {
    if (!this.latestSnap) return;
    const { player } = this.latestSnap;
    const invCanvas = this.root.querySelector<HTMLCanvasElement>('#wow-paperdoll-canvas');
    if (invCanvas) {
      renderHeroPreview(invCanvas, player.classId, player.gender, this.paperDollStep, 2.2, player.equipment);
    }
    const charCanvas = this.root.querySelector<HTMLCanvasElement>('#char-sheet-avatar');
    if (charCanvas) {
      renderHeroPreview(charCanvas, player.classId, player.gender, this.paperDollStep, 2.2, player.equipment);
    }
    const bestiaryCanvas = this.root.querySelector<HTMLCanvasElement>('#bestiary-main-preview');
    if (bestiaryCanvas) {
      const entry = this.latestSnap.bestiary[this.selectedBestiarySpecies];
      renderMonsterPreview(
        bestiaryCanvas,
        this.selectedBestiarySpecies,
        this.paperDollStep,
        Boolean(entry?.seen),
        2
      );
    }
  }

  private showCustomTooltip(html: string, clientX: number, clientY: number): void {
    const el = this.root.querySelector<HTMLElement>('#wow-hover-tooltip');
    if (!el) return;
    el.innerHTML = html;
    el.classList.add('visible');
    this.positionHoverTooltip(clientX, clientY);
  }

  private showHoverTooltip(
    item: ItemDef,
    source: 'equip' | 'bag' | 'shop',
    clientX: number,
    clientY: number
  ): void {
    const el = this.root.querySelector<HTMLElement>('#wow-hover-tooltip');
    if (!el || !this.latestSnap) return;

    const { player } = this.latestSnap;
    const equippedEquivalent =
      (source === 'bag' || source === 'shop') && item.category !== 'consumable'
        ? this.getEquippedForCategory(item.category)
        : null;

    const primaryCard = buildFloatingWowTooltipCard(
      item,
      source,
      player.level,
      player.classId,
      equippedEquivalent
    );
    const compareCard = equippedEquivalent
      ? buildFloatingWowTooltipCard(equippedEquivalent, 'equip', player.level, player.classId, null, true)
      : '';

    el.innerHTML = `${primaryCard}${compareCard}`;
    el.classList.add('visible');
    this.positionHoverTooltip(clientX, clientY);
  }

  private getEquippedForCategory(category: ItemDef['category']): ItemDef | null {
    if (!this.latestSnap || category === 'consumable') return null;
    const eqId = this.latestSnap.player.equipment[category as EquipmentSlotKey];
    if (!eqId) return null;
    return ITEMS[eqId] ?? null;
  }

  private positionHoverTooltip(clientX: number, clientY: number): void {
    const el = this.root.querySelector<HTMLElement>('#wow-hover-tooltip');
    if (!el || !el.classList.contains('visible')) return;

    const pad = 12;
    const rect = el.getBoundingClientRect();
    let x = clientX + pad;
    let y = clientY + pad;

    if (x + rect.width > window.innerWidth - 8) {
      x = clientX - rect.width - pad;
    }
    if (x < 8) {
      x = Math.max(8, Math.min(window.innerWidth - rect.width - 8, (window.innerWidth - rect.width) / 2));
    }
    if (y + rect.height > window.innerHeight - 8) {
      y = Math.max(8, window.innerHeight - rect.height - 8);
    }

    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
  }

  private hideHoverTooltip(): void {
    const el = this.root.querySelector<HTMLElement>('#wow-hover-tooltip');
    if (!el) return;
    el.classList.remove('visible');
  }

  private startPaperDollAnim(): void {
    this.stopPaperDollAnim();
    this.drawPaperDollAvatar();
    this.paperDollTimer = window.setInterval(() => {
      this.paperDollStep = (this.paperDollStep + 1) % 28;
      this.drawPaperDollAvatar();
    }, 150);
  }

  private stopPaperDollAnim(): void {
    if (this.paperDollTimer !== null) {
      clearInterval(this.paperDollTimer);
      this.paperDollTimer = null;
    }
  }

  private renderInventoryModal(slot: Element, snap: GameSnapshot): void {
    const { player, stats } = snap;
    const cls = CLASSES[player.classId];
    const eq = player.equipment;

    // Validate or auto-select an item for the WoW tooltip inspector
    if (this.selectedInvSelection?.source === 'bag' && !player.inventory[this.selectedInvSelection.index]) {
      this.selectedInvSelection = null;
    }
    if (this.selectedInvSelection?.source === 'equip' && !eq[this.selectedInvSelection.slot]) {
      this.selectedInvSelection = null;
    }
    if (!this.selectedInvSelection) {
      if (player.inventory.length > 0) {
        this.selectedInvSelection = { source: 'bag', index: 0 };
      } else if (eq.weapon) {
        this.selectedInvSelection = { source: 'equip', slot: 'weapon' };
      }
    }

    const slotMeta: Record<EquipmentSlotKey, { label: string; ghost: string }> = {
      helm: { label: 'Cabeça', ghost: '🪖' },
      armor: { label: 'Peito', ghost: '🛡️' },
      boots: { label: 'Botas', ghost: '👢' },
      weapon: { label: 'Arma', ghost: '⚔️' },
      cloak: { label: 'Capa', ghost: '🧣' },
      accessory: { label: 'Anel', ghost: '💍' },
    };

    const renderEquipSquare = (key: EquipmentSlotKey): string => {
      const itemId = eq[key];
      const item = itemId ? ITEMS[itemId] : null;
      const meta = slotMeta[key];
      const isSelected =
        this.selectedInvSelection?.source === 'equip' && this.selectedInvSelection.slot === key;
      const rarityClass = item ? `rarity-${item.rarity}` : '';

      return `
        <button
          class="wow-slot ${rarityClass} ${isSelected ? 'selected' : ''}"
          data-equip-slot="${key}"
          data-hover-item="${item ? item.id : ''}"
          data-hover-source="equip"
        >
          ${
            item
              ? `<span class="wow-slot-item-icon">${renderItemIconHtml(item, 34)}</span>`
              : `<span class="wow-slot-empty-icon">${meta.ghost}</span>`
          }
          <span class="wow-slot-caption">${meta.label}</span>
        </button>
      `;
    };

    const activeQuickHpId = this.engine.getResolvedQuickPotionId('hp');
    const activeQuickMpId = this.engine.getResolvedQuickPotionId('mp');
    const bagCapacity = player.bagCapacity;
    const expandCost = getNextBagExpansionCost(bagCapacity);
    const renderedSlots = Math.max(bagCapacity, player.inventory.length);
    const bagCells = Array.from({ length: renderedSlots }, (_, idx) => {
      const entry = player.inventory[idx];
      if (!entry) {
        return `<div class="wow-slot" style="cursor:default;opacity:0.5;"></div>`;
      }
      const item = ITEMS[entry.itemId];
      if (!item) return `<div class="wow-slot"></div>`;
      const isSelected =
        this.selectedInvSelection?.source === 'bag' && this.selectedInvSelection.index === idx;
      const locked = Boolean(item.requiredLevel && player.level < item.requiredLevel);
      const wrongClass = Boolean(
        item.allowedClasses && !item.allowedClasses.includes(player.classId)
      );
      const isOverflow = idx >= bagCapacity;
      const quickTag =
        entry.itemId === activeQuickHpId
          ? `<span class="wow-slot-req-lock" style="background:rgba(220,38,38,0.85);color:#fef08a;">Q</span>`
          : entry.itemId === activeQuickMpId
            ? `<span class="wow-slot-req-lock" style="background:rgba(37,99,235,0.85);color:#e0f2fe;">E</span>`
            : '';
      return `
        <button
          class="wow-slot rarity-${item.rarity} ${isSelected ? 'selected' : ''} ${isOverflow ? 'overflow-slot' : ''}"
          data-bag-idx="${idx}"
          data-hover-item="${item.id}"
          data-hover-source="bag"
        >
          ${wrongClass ? `<span class="wow-slot-req-lock">✕</span>` : locked ? `<span class="wow-slot-req-lock">Nv${item.requiredLevel}</span>` : quickTag}
          <span class="wow-slot-item-icon">${renderItemIconHtml(item, 32)}</span>
          ${entry.quantity > 1 ? `<span class="wow-slot-qty">${entry.quantity}</span>` : ''}
        </button>
      `;
    }).join('');

    let inspectedItem: ItemDef | null = null;
    let inspectedSource: 'equip' | 'bag' | null = null;
    let inspectedEquipSlot: EquipmentSlotKey | null = null;

    if (this.selectedInvSelection?.source === 'equip') {
      const id = eq[this.selectedInvSelection.slot];
      if (id && ITEMS[id]) {
        inspectedItem = ITEMS[id];
        inspectedSource = 'equip';
        inspectedEquipSlot = this.selectedInvSelection.slot;
      }
    } else if (this.selectedInvSelection?.source === 'bag') {
      const entry = player.inventory[this.selectedInvSelection.index];
      if (entry && ITEMS[entry.itemId]) {
        inspectedItem = ITEMS[entry.itemId];
        inspectedSource = 'bag';
      }
    }

    const reqLocked = Boolean(
      (inspectedItem?.requiredLevel && player.level < inspectedItem.requiredLevel) ||
        (inspectedItem?.allowedClasses && !inspectedItem.allowedClasses.includes(player.classId))
    );

    const bestUpgrades = this.engine.getBestEquipmentUpgrades();
    const bestUpgradeCount = bestUpgrades.length;
    const bestUpgradeTooltip =
      bestUpgradeCount > 0
        ? `Equipar automaticamente ${bestUpgradeCount} item(ns) melhor(es) disponível(is) para o seu nível e classe`
        : 'Você já está com os melhores equipamentos disponíveis na mochila para o seu nível';

    const inspectedPotKind: 'hp' | 'mp' | null =
      inspectedSource === 'bag' && inspectedItem?.category === 'consumable'
        ? inspectedItem.stats.healHp
          ? 'hp'
          : inspectedItem.stats.restoreMp
            ? 'mp'
            : null
        : null;
    const isAlreadyQuick =
      (inspectedPotKind === 'hp' && inspectedItem?.id === activeQuickHpId) ||
      (inspectedPotKind === 'mp' && inspectedItem?.id === activeQuickMpId);

    const actionBarHtml = inspectedItem
      ? `
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span style="font-size:1.2rem;display:inline-flex;align-items:center;">${renderItemIconHtml(inspectedItem, 28)}</span>
            <div style="min-width:0;">
              <div class="item-rarity-${inspectedItem.rarity}" style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${inspectedItem.name}
              </div>
              <div style="font-size:0.68rem;color:var(--text-muted);">
                ${inspectedItem.itemLevel ? `Nv.Item ${inspectedItem.itemLevel} • ` : ''}Requer Nv.${inspectedItem.requiredLevel ?? 1}
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            ${
              inspectedPotKind
                ? `<button
                     class="btn btn-sm"
                     data-set-quick-pot="${inspectedPotKind}"
                     data-set-quick-id="${inspectedItem.id}"
                     style="${isAlreadyQuick ? 'border-color:#4ade80;color:#86efac;' : ''}"
                     ${reqLocked || isAlreadyQuick ? 'disabled' : ''}
                   >${isAlreadyQuick ? `✓ Atalho [${inspectedPotKind === 'hp' ? 'Q' : 'E'}]` : `⚡ Atalho [${inspectedPotKind === 'hp' ? 'Q' : 'E'}]`}</button>`
                : ''
            }
            ${
              inspectedSource === 'equip' && inspectedEquipSlot
                ? `<button class="btn btn-sm" data-tooltip-unequip="${inspectedEquipSlot}">Desequipar</button>`
                : `<button class="btn btn-sm btn-primary" data-tooltip-use="${inspectedItem.id}" ${reqLocked ? 'disabled' : ''}>
                    ${inspectedItem.category === 'consumable' ? 'Usar' : 'Equipar'}
                  </button>`
            }
          </div>
        `
      : `<span style="color:var(--text-muted);font-size:0.75rem;">Passe o mouse sobre um item para ver detalhes • Clique direito ou duplo para equipar/usar.</span>`;

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card wow-modal">
          <div class="modal-header" style="margin-bottom:10px;padding-bottom:8px;">
            <h3>⚔️ Personagem & Mochila</h3>
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="color:#fbbf24;font-weight:700;font-size:0.88rem;">🪙 ${player.gold} Ouro</span>
              <button class="btn btn-sm" id="btn-close-modal">✕</button>
            </div>
          </div>

          <div class="wow-layout">
            <div class="wow-paperdoll-panel">
              <div class="wow-hero-banner">
                <div class="wow-hero-banner-name">${escapeHtml(player.name)}</div>
                <div class="wow-hero-banner-sub">${cls.name} • Nv.${player.level} • ${player.gender === 'male' ? 'Masc.' : 'Fem.'}</div>
              </div>

              <div class="wow-doll-grid">
                <div class="wow-equip-col">
                  ${renderEquipSquare('helm')}
                  ${renderEquipSquare('armor')}
                  ${renderEquipSquare('boots')}
                </div>

                <div class="wow-avatar-stage">
                  <canvas class="wow-avatar-canvas" id="wow-paperdoll-canvas" width="124" height="144"></canvas>
                </div>

                <div class="wow-equip-col">
                  ${renderEquipSquare('weapon')}
                  ${renderEquipSquare('cloak')}
                  ${renderEquipSquare('accessory')}
                </div>
              </div>

              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:9px;padding-top:7px;border-top:1px solid rgba(255,255,255,0.08);margin-bottom:5px;">
                <span style="font-size:0.64rem;font-weight:700;color:var(--text-muted);letter-spacing:0.05em;text-transform:uppercase;">Atributos Atuais</span>
                <span
                  class="attr-help-dot"
                  id="inv-stats-info"
                  style="font-family:Georgia,serif;font-style:italic;font-weight:700;color:#fde047;border-color:rgba(250,204,21,0.5);"
                  aria-label="Como funcionam os stats e itens"
                >i</span>
              </div>
              <div class="wow-stats-strip" style="margin-top:0;padding-top:0;border-top:none;">
                <div class="wow-stat-cell"><span>ATK</span><strong>${stats.atk}</strong></div>
                <div class="wow-stat-cell"><span>MATK</span><strong>${stats.matk}</strong></div>
                <div class="wow-stat-cell"><span>DEF</span><strong>${stats.def}</strong></div>
                <div class="wow-stat-cell"><span>HP</span><strong>${stats.maxHp}</strong></div>
                <div class="wow-stat-cell"><span>MP</span><strong>${stats.maxMp}</strong></div>
                <div class="wow-stat-cell"><span>CRIT</span><strong>${Math.round(stats.critChance * 100)}%</strong></div>
              </div>
              ${
                player.unspentAttributePoints > 0
                  ? `<button class="btn btn-sm btn-primary" id="btn-open-char-from-inv" style="width:100%;margin-top:8px;">
                       ✨ +${player.unspentAttributePoints} Pontos de Atributo [C]
                     </button>`
                  : ''
              }
            </div>

            <div class="wow-bag-panel">
              <div class="wow-bag-header" style="gap:8px;flex-wrap:nowrap;">
                <span style="white-space:nowrap;">🎒 Mochila (${player.inventory.length}/${bagCapacity})</span>
                <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                  <button
                    class="btn btn-sm ${bestUpgradeCount > 0 ? 'btn-primary' : ''}"
                    id="btn-equip-best-inv"
                    style="padding:4px 8px;font-size:0.7rem;line-height:1.1;white-space:nowrap;"
                    title="${bestUpgradeTooltip}"
                    ${bestUpgradeCount > 0 ? '' : 'disabled'}
                  >⚡ Melhores${bestUpgradeCount > 0 ? ` (${bestUpgradeCount})` : ''}</button>
                  ${
                    expandCost !== null
                      ? `<button
                           class="btn btn-sm"
                           id="btn-expand-bag-inv"
                           style="padding:4px 7px;font-size:0.7rem;line-height:1.1;white-space:nowrap;"
                           title="Expandir mochila em +${BAG_EXPANSION_STEP} slots (Máx. ${MAX_BAG_SLOTS})"
                         >+${BAG_EXPANSION_STEP}</button>`
                      : `<span style="color:#4ade80;font-size:0.7rem;white-space:nowrap;">Máx. (${MAX_BAG_SLOTS})</span>`
                  }
                </div>
              </div>

              <div class="wow-bag-grid">
                ${bagCells}
              </div>

              <div class="wow-action-bar">
                ${actionBarHtml}
              </div>
            </div>
          </div>
        </div>
        ${
          this.confirmBagExpandOpen && expandCost !== null
            ? `<div class="confirm-overlay" id="confirm-bag-overlay">
                 <div class="fantasy-card confirm-dialog">
                   <h3 style="font-family:'Cinzel',serif;margin:0 0 6px;color:#fef08a;font-size:1.08rem;">
                     🎒 Expandir Mochila
                   </h3>
                   <div style="font-size:0.82rem;color:var(--text-muted);">
                     Deseja comprar <strong>+${BAG_EXPANSION_STEP} slots permanentes</strong> para sua mochila?
                   </div>
                   <div class="confirm-summary">
                     <div class="confirm-row">
                       <span style="color:var(--text-muted);">Capacidade</span>
                       <strong>${bagCapacity} → ${bagCapacity + BAG_EXPANSION_STEP} slots</strong>
                     </div>
                     <div class="confirm-row">
                       <span style="color:var(--text-muted);">Preço</span>
                       <strong style="color:#fbbf24;">🪙 ${expandCost} Ouro</strong>
                     </div>
                     <div class="confirm-row">
                       <span style="color:var(--text-muted);">Seu saldo</span>
                       <span>🪙 ${player.gold} Ouro</span>
                     </div>
                     <div class="confirm-row" style="border-top:1px solid rgba(255,255,255,0.08);padding-top:6px;">
                       <span style="color:var(--text-muted);">Saldo após compra</span>
                       <strong style="color:${player.gold >= expandCost ? '#4ade80' : '#f87171'};">
                         ${player.gold >= expandCost ? `🪙 ${player.gold - expandCost} Ouro` : 'Ouro insuficiente'}
                       </strong>
                     </div>
                   </div>
                   <div style="display:flex;gap:8px;justify-content:center;">
                     <button class="btn btn-sm" id="btn-cancel-expand">Cancelar</button>
                     <button
                       class="btn btn-sm btn-primary"
                       id="btn-confirm-expand"
                       ${player.gold >= expandCost ? '' : 'disabled'}
                     >Confirmar Compra</button>
                   </div>
                 </div>
               </div>`
            : ''
        }
      </div>
    `;

    this.drawPaperDollAvatar();
    this.wireModalDismiss(slot);

    // Floating WoW hover tooltip listeners on all item squares
    slot.querySelectorAll<HTMLElement>('[data-hover-item]').forEach((el) => {
      const itemId = el.dataset.hoverItem;
      if (!itemId || !ITEMS[itemId]) return;
      const source = (el.dataset.hoverSource as 'equip' | 'bag') ?? 'bag';
      el.addEventListener('mouseenter', (e) => {
        this.showHoverTooltip(ITEMS[itemId], source, e.clientX, e.clientY);
      });
      el.addEventListener('mousemove', (e) => {
        this.positionHoverTooltip(e.clientX, e.clientY);
      });
      el.addEventListener('mouseleave', () => {
        this.hideHoverTooltip();
      });
    });

    // Click, double-click & right-click on equipped slots
    slot.querySelectorAll<HTMLButtonElement>('[data-equip-slot]').forEach((btn) => {
      const eqKey = btn.dataset.equipSlot as EquipmentSlotKey;
      btn.addEventListener('click', () => {
        if (!eq[eqKey]) return;
        this.selectedInvSelection = { source: 'equip', slot: eqKey };
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
      btn.addEventListener('dblclick', () => {
        if (!eq[eqKey]) return;
        this.hideHoverTooltip();
        this.engine.unequipSlot(eqKey);
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!eq[eqKey]) return;
        this.hideHoverTooltip();
        this.engine.unequipSlot(eqKey);
      });
    });

    // Click, double-click & right-click on bag grid squares
    slot.querySelectorAll<HTMLButtonElement>('[data-bag-idx]').forEach((btn) => {
      const idx = Number(btn.dataset.bagIdx);
      btn.addEventListener('click', () => {
        this.selectedInvSelection = { source: 'bag', index: idx };
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
      btn.addEventListener('dblclick', () => {
        const entry = this.engine.player.inventory[idx];
        if (!entry) return;
        this.hideHoverTooltip();
        this.engine.useInventoryItem(entry.itemId);
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const entry = this.engine.player.inventory[idx];
        if (!entry) return;
        this.hideHoverTooltip();
        this.engine.useInventoryItem(entry.itemId);
      });
    });

    const statsInfoDot = slot.querySelector<HTMLElement>('#inv-stats-info');
    if (statsInfoDot) {
      const classFocusLabel: Record<ClassId, string> = {
        warrior: 'DEF · HP · ATK',
        mage: 'MATK · Crítico · MP',
        archer: 'ATK · Crítico · Velocidade',
        assassin: 'ATK · Crítico · Velocidade',
        healer: 'MATK · MP · DEF · HP',
      };
      const infoHtml = `
        <div class="wow-tt-card" style="width:276px;">
          <div class="wow-tt-name" style="color:#fef08a;">ⓘ Lógica de Stats & Itens</div>
          <div style="font-size:0.72rem;color:#e2e8f0;line-height:1.45;display:flex;flex-direction:column;gap:4px;margin-top:4px;">
            <div><strong style="color:#86efac;">ATK / MATK:</strong> dano físico / mágico (classe + atributos + itens).</div>
            <div><strong style="color:#93c5fd;">DEF:</strong> reduz % do dano recebido (teto <strong>68%</strong>).</div>
            <div><strong style="color:#fde047;">CRIT:</strong> chance de golpe crítico 1,65× (teto <strong>85%</strong>).</div>
            <div><strong style="color:#fb923c;">Sets Heroicos:</strong> bônus fortes no foco do bioma com penalidade leve em vermelho.</div>
            <div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:4px;color:#cbd5e1;">
              <strong style="color:#fde047;">⚡ Melhores (${cls.name}):</strong> prioriza <strong>${classFocusLabel[player.classId]}</strong>.
            </div>
          </div>
        </div>
      `;
      statsInfoDot.addEventListener('mouseenter', (e) => {
        this.showCustomTooltip(infoHtml, e.clientX, e.clientY);
      });
      statsInfoDot.addEventListener('mousemove', (e) => {
        this.positionHoverTooltip(e.clientX, e.clientY);
      });
      statsInfoDot.addEventListener('mouseleave', () => {
        this.hideHoverTooltip();
      });
    }

    // Action bar buttons
    slot.querySelector('#btn-equip-best-inv')?.addEventListener('click', () => {
      this.hideHoverTooltip();
      this.selectedInvSelection = null;
      this.engine.equipBestItems();
    });
    slot.querySelector('#btn-expand-bag-inv')?.addEventListener('click', () => {
      this.hideHoverTooltip();
      this.confirmBagExpandOpen = true;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#btn-cancel-expand')?.addEventListener('click', () => {
      this.confirmBagExpandOpen = false;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#confirm-bag-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'confirm-bag-overlay') return;
      this.confirmBagExpandOpen = false;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#btn-confirm-expand')?.addEventListener('click', () => {
      this.confirmBagExpandOpen = false;
      this.engine.expandBag();
    });
    slot.querySelector('#btn-open-char-from-inv')?.addEventListener('click', () => {
      this.hideHoverTooltip();
      this.engine.toggleModal('character');
    });
    slot.querySelector<HTMLButtonElement>('[data-tooltip-use]')?.addEventListener('click', (e) => {
      const itemId = (e.currentTarget as HTMLButtonElement).dataset.tooltipUse!;
      this.hideHoverTooltip();
      this.engine.useInventoryItem(itemId);
    });
    slot.querySelector<HTMLButtonElement>('[data-set-quick-pot]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const kind = btn.dataset.setQuickPot as 'hp' | 'mp';
      const itemId = btn.dataset.setQuickId!;
      this.hideHoverTooltip();
      this.engine.setQuickPotion(kind, itemId);
    });
    slot.querySelector<HTMLButtonElement>('[data-tooltip-unequip]')?.addEventListener('click', (e) => {
      const eqKey = (e.currentTarget as HTMLButtonElement).dataset.tooltipUnequip as EquipmentSlotKey;
      this.hideHoverTooltip();
      this.engine.unequipSlot(eqKey);
    });
  }

  private renderCharacterModal(slot: Element, snap: GameSnapshot): void {
    const { player, stats: currentStats } = snap;
    const cls = CLASSES[player.classId];

    // Clamp pending points safely if unspent points changed
    const totalPending = totalSpentAttributePoints(this.pendingAttrs);
    if (totalPending > player.unspentAttributePoints) {
      this.pendingAttrs = { ...EMPTY_ATTRIBUTES };
    }
    const pendingTotal = totalSpentAttributePoints(this.pendingAttrs);
    const remainingPts = Math.max(0, player.unspentAttributePoints - pendingTotal);

    const previewAttrs: AttributePoints = {
      strength: player.attributes.strength + this.pendingAttrs.strength,
      agility: player.attributes.agility + this.pendingAttrs.agility,
      intellect: player.attributes.intellect + this.pendingAttrs.intellect,
      stamina: player.attributes.stamina + this.pendingAttrs.stamina,
      spirit: player.attributes.spirit + this.pendingAttrs.spirit,
    };

    const previewStats = computePlayerStats({
      ...player,
      attributes: previewAttrs,
    });

    // Combat power score (Aethelgard rating)
    const calcPower = (s: typeof currentStats): number =>
      Math.round(s.maxHp * 0.6 + s.maxMp * 0.4 + (s.atk + s.matk) * 4.5 + s.def * 4 + s.critChance * 250);
    const curPower = calcPower(currentStats);
    const prevPower = calcPower(previewStats);
    const powerDelta = prevPower - curPower;

    // Newly unlocked passive milestones in this preview
    const newMilestones: string[] = [];
    for (const area of ATTRIBUTE_AREAS) {
      const baseVal = player.attributes[area.key];
      const nextVal = previewAttrs[area.key];
      for (const ms of area.milestones) {
        if (baseVal < ms.threshold && nextVal >= ms.threshold) {
          newMilestones.push(`${area.icon} ${ms.name} (${ms.description})`);
        }
      }
    }

    const renderStatLine = (
      label: string,
      curVal: number,
      nextVal: number,
      fmt: (v: number) => string,
      invertDelta = false
    ): string => {
      const diff = nextVal - curVal;
      const changed = Math.abs(diff) > 0.001;
      const shownDiff = invertDelta ? -diff : diff;
      const diffText = changed
        ? `<span class="combat-stat-delta">(${shownDiff > 0 ? '+' : ''}${fmt(shownDiff)})</span>`
        : '';
      return `
        <div class="combat-stat-line ${changed ? 'changed' : ''}">
          <span class="combat-stat-label">${label}</span>
          <span class="combat-stat-val">${fmt(nextVal)}${diffText}</span>
        </div>
      `;
    };

    const curAtkSec = 1 / currentStats.attackCooldown;
    const prevAtkSec = 1 / previewStats.attackCooldown;
    const curManaRed = Math.round((1 - currentStats.manaCostMult) * 100);
    const prevManaRed = Math.round((1 - previewStats.manaCostMult) * 100);
    const curCdRed = Math.round((1 - currentStats.cooldownMult) * 100);
    const prevCdRed = Math.round((1 - previewStats.cooldownMult) * 100);

    const attributesTabHtml = `
      <div class="char-layout">
        <div class="char-panel char-hero-col">
          <div class="char-hero-card">
            <div style="font-size:0.72rem;color:var(--text-muted);width:100%;display:flex;justify-content:space-between;">
              <span>Nv. ${player.level}</span>
              <span>${player.gender === 'male' ? '♂ Masc.' : '♀ Fem.'}</span>
            </div>
            <div class="char-hero-avatar-box">
              <canvas id="char-sheet-avatar" width="124" height="144" style="width:124px;height:144px;image-rendering:pixelated;"></canvas>
            </div>
            <div>
              <div style="font-family:'Cinzel',serif;font-weight:700;color:#fef08a;font-size:1rem;">${escapeHtml(player.name)}</div>
              <div style="font-size:0.74rem;color:var(--text-muted);">${cls.name} • ${cls.title}</div>
            </div>
            <div class="char-power-box">
              <span>⚔️ Poder</span>
              <strong>${prevPower}${powerDelta > 0 ? ` <span class="combat-stat-delta">+${powerDelta}</span>` : ''}</strong>
            </div>
            <div style="width:100%;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.55);border:1px solid rgba(255,255,255,0.08);text-align:left;">
              <div style="font-size:0.64rem;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;">🏅 Conquistas</div>
              <div style="display:flex;flex-direction:column;gap:3px;font-size:0.68rem;">
                <span style="color:${snap.achievements.includes('campaign_normal') ? '#fde047' : '#64748b'};">
                  ${snap.achievements.includes('campaign_normal') ? '✔ ★ Guardião de Aethelgard (Normal)' : '🔒 Guardião de Aethelgard (Normal)'}
                </span>
                <span style="color:${snap.achievements.includes('campaign_heroic') ? '#fb923c' : '#64748b'};">
                  ${snap.achievements.includes('campaign_heroic') ? '✔ 🔥 Conquistador Heroico' : '🔒 Conquistador Heroico'}
                </span>
              </div>
            </div>
            <div style="font-size:0.68rem;color:var(--text-muted);line-height:1.4;">
              +1 pt/nível • +10 pts nos níveis 5, 10, 15...<br/>
              Reset de pontos no <strong>Ancião Eldrin</strong>.
            </div>
          </div>
        </div>

        <div class="char-panel">
          <div class="char-panel-head">
            <span class="char-panel-title">✨ Atributos</span>
            <span class="char-pts-pill ${remainingPts === 0 ? 'empty' : ''}">
              ${remainingPts} ponto${remainingPts === 1 ? '' : 's'} livre${remainingPts === 1 ? '' : 's'}
            </span>
          </div>

          <div class="char-step-bar">
            <span>Por clique:</span>
            <div class="char-step-btns">
              <button class="step-chip ${this.attrStep === 1 ? 'active' : ''}" data-attr-step="1">+1</button>
              <button class="step-chip ${this.attrStep === 5 ? 'active' : ''}" data-attr-step="5">+5</button>
              <button class="step-chip ${this.attrStep === 'max' ? 'active' : ''}" data-attr-step="max">Máx.</button>
            </div>
          </div>

          <div class="attr-compact-list">
            ${ATTRIBUTE_AREAS.map((area) => {
              const baseVal = player.attributes[area.key];
              const pendVal = this.pendingAttrs[area.key];
              const nextVal = baseVal + pendVal;
              const isRec = area.recommendedFor.includes(player.classId);

              return `
                <div class="attr-compact-row ${pendVal > 0 ? 'has-pending' : ''}" style="border-left:3px solid ${area.color};">
                  <div class="attr-compact-left">
                    <div class="attr-compact-name">
                      <span>${area.icon}</span>
                      <span>${area.name}</span>
                      ${isRec ? `<span class="attr-rec-dot" title="Recomendado para ${cls.name}">★</span>` : ''}
                      <span class="attr-help-dot" data-attr-help="${area.key}">?</span>
                    </div>
                    <div class="attr-gem-row">
                      ${area.milestones
                        .map((ms) => {
                          const already = baseVal >= ms.threshold;
                          const previewHit = !already && nextVal >= ms.threshold;
                          const gemClass = already ? 'unlocked' : previewHit ? 'preview-unlock' : '';
                          return `<span class="attr-gem ${gemClass}" data-attr-help="${area.key}">${ms.threshold}</span>`;
                        })
                        .join('')}
                    </div>
                  </div>

                  <div class="attr-compact-right">
                    <span class="attr-num-display">
                      ${baseVal}${pendVal > 0 ? `<span class="attr-num-delta">+${pendVal}</span>` : ''}
                    </span>
                    <button
                      class="attr-pm-btn"
                      data-sim-attr="${area.key}"
                      data-sim-dir="-1"
                      ${pendVal <= 0 ? 'disabled' : ''}
                    >−</button>
                    <button
                      class="attr-pm-btn plus"
                      data-sim-attr="${area.key}"
                      data-sim-dir="1"
                      ${remainingPts <= 0 ? 'disabled' : ''}
                    >+</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          ${
            newMilestones.length > 0
              ? `<div class="char-milestone-banner">
                   <strong>★ Marco desbloqueado na prévia:</strong><br/>
                   ${newMilestones.join('<br/>')}
                 </div>`
              : ''
          }

          <div class="char-commit-bar">
            <span style="font-size:0.7rem;color:var(--text-muted);">
              ${pendingTotal > 0 ? `Simulando +${pendingTotal} pt${pendingTotal > 1 ? 's' : ''}` : 'Use + para simular ao vivo'}
            </span>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm" id="btn-clear-pending" ${pendingTotal <= 0 ? 'disabled' : ''}>Limpar</button>
              <button class="btn btn-sm btn-primary" id="btn-confirm-pending" ${pendingTotal <= 0 ? 'disabled' : ''}>
                Confirmar${pendingTotal > 0 ? ` (+${pendingTotal})` : ''}
              </button>
            </div>
          </div>
        </div>

        <div class="char-panel">
          <div class="char-panel-head">
            <span class="char-panel-title">⚔️ Combate</span>
            <span style="font-size:0.68rem;color:${pendingTotal > 0 ? '#4ade80' : 'var(--text-muted)'};font-weight:700;">
              ${pendingTotal > 0 ? 'Prévia ao vivo' : 'Atual'}
            </span>
          </div>

          <div class="combat-group">
            <div class="combat-group-title">❤️ Sobrevivência</div>
            ${renderStatLine('Vida máxima', currentStats.maxHp, previewStats.maxHp, (v) => String(Math.round(v)))}
            ${renderStatLine('Defesa', currentStats.def, previewStats.def, (v) => String(Math.round(v)))}
          </div>

          <div class="combat-group">
            <div class="combat-group-title">⚔️ Ofensiva</div>
            ${renderStatLine('Dano físico (ATK)', currentStats.atk, previewStats.atk, (v) => String(Math.round(v)))}
            ${renderStatLine('Dano mágico (MATK)', currentStats.matk, previewStats.matk, (v) => String(Math.round(v)))}
            ${renderStatLine('Ataques / seg', curAtkSec, prevAtkSec, (v) => v.toFixed(2))}
          </div>

          <div class="combat-group">
            <div class="combat-group-title">🎯 Crítico & Agilidade</div>
            ${renderStatLine('Chance crítica', Math.round(currentStats.critChance * 100), Math.round(previewStats.critChance * 100), (v) => `${Math.round(v)}%`)}
            ${renderStatLine('Velocidade', currentStats.speed, previewStats.speed, (v) => v.toFixed(2))}
            ${renderStatLine('Redução recarga', curCdRed, prevCdRed, (v) => `${Math.round(v)}%`)}
          </div>

          <div class="combat-group">
            <div class="combat-group-title">✨ Magia & Regen</div>
            ${renderStatLine('Mana máxima', currentStats.maxMp, previewStats.maxMp, (v) => String(Math.round(v)))}
            ${renderStatLine('Economia mana', curManaRed, prevManaRed, (v) => `${Math.round(v)}%`)}
            ${renderStatLine('Regen HP / seg', currentStats.hpRegenBonus, previewStats.hpRegenBonus, (v) => v.toFixed(1))}
            ${renderStatLine('Regen MP / seg', 2.6 + currentStats.mpRegenBonus, 2.6 + previewStats.mpRegenBonus, (v) => v.toFixed(1))}
          </div>
        </div>
      </div>
    `;

    const biomesTabHtml = `
      <div class="char-panel">
        <div class="char-panel-head">
          <span class="char-panel-title">🗺️ Biomas Elementais de Aethelgard</span>
          <span style="font-size:0.74rem;color:var(--text-muted);">Portal Elemental a leste do Bosque</span>
        </div>
        <div class="biome-chip-list">
          ${BIOME_ROADMAP.map(
            (b) => `
            <div class="biome-chip" style="border-left:3px solid ${b.color};">
              <div style="font-weight:700;">${b.name}</div>
              <div style="font-size:0.72rem;color:${b.status === 'Disponível' ? '#4ade80' : 'var(--text-muted)'};">
                ${b.status}
              </div>
            </div>
          `
          ).join('')}
        </div>
      </div>
    `;

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card char-sheet-modal">
          <div class="char-sheet-header">
            <h3>📜 Personagem — ${escapeHtml(player.name)} <span style="font-size:0.8rem;color:var(--text-muted);font-family:'Inter',sans-serif;">(${cls.name} • Nv.${player.level})</span></h3>
            <div class="char-tab-group">
              <button class="btn btn-sm ${this.charModalTab === 'attributes' ? 'btn-primary' : ''}" data-char-tab="attributes">✨ Atributos</button>
              <button class="btn btn-sm ${this.charModalTab === 'biomes' ? 'btn-primary' : ''}" data-char-tab="biomes">🗺️ Biomas</button>
              <button class="btn btn-sm" id="btn-switch-to-inv">🎒 Mochila [I]</button>
              <button class="btn btn-sm" id="btn-close-modal">✕</button>
            </div>
          </div>

          ${this.charModalTab === 'attributes' ? attributesTabHtml : biomesTabHtml}
        </div>
      </div>
    `;

    this.drawPaperDollAvatar();
    this.wireModalDismiss(slot);

    // Tab switchers
    slot.querySelectorAll<HTMLButtonElement>('[data-char-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.charModalTab = btn.dataset.charTab as 'attributes' | 'biomes';
        this.hideHoverTooltip();
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelector('#btn-switch-to-inv')?.addEventListener('click', () => {
      this.hideHoverTooltip();
      this.engine.toggleModal('inventory');
    });

    // Step selector (+1 / +5 / Máx.)
    slot.querySelectorAll<HTMLButtonElement>('[data-attr-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.attrStep;
        this.attrStep = raw === 'max' ? 'max' : (Number(raw) as 1 | 5);
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    // Simulate + / - buttons
    slot.querySelectorAll<HTMLButtonElement>('[data-sim-attr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.simAttr as AttributeKey;
        const dir = Number(btn.dataset.simDir);
        const curPendTotal = totalSpentAttributePoints(this.pendingAttrs);
        const rem = Math.max(0, this.engine.player.unspentAttributePoints - curPendTotal);

        if (dir > 0) {
          const stepAmt = this.attrStep === 'max' ? rem : Math.min(this.attrStep, rem);
          if (stepAmt <= 0) return;
          this.pendingAttrs = { ...this.pendingAttrs, [key]: this.pendingAttrs[key] + stepAmt };
        } else {
          const stepAmt =
            this.attrStep === 'max'
              ? this.pendingAttrs[key]
              : Math.min(this.attrStep, this.pendingAttrs[key]);
          if (stepAmt <= 0) return;
          this.pendingAttrs = { ...this.pendingAttrs, [key]: this.pendingAttrs[key] - stepAmt };
        }

        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    // Clear & Confirm buttons
    slot.querySelector('#btn-clear-pending')?.addEventListener('click', () => {
      this.pendingAttrs = { ...EMPTY_ATTRIBUTES };
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });

    slot.querySelector('#btn-confirm-pending')?.addEventListener('click', () => {
      const toCommit = { ...this.pendingAttrs };
      this.pendingAttrs = { ...EMPTY_ATTRIBUTES };
      this.hideHoverTooltip();
      this.engine.commitAttributePoints(toCommit);
    });

    // Hover tooltips for ? and milestone gems
    slot.querySelectorAll<HTMLElement>('[data-attr-help]').forEach((el) => {
      const key = el.dataset.attrHelp as AttributeKey;
      const area = ATTRIBUTE_AREAS.find((a) => a.key === key);
      if (!area) return;

      el.addEventListener('mouseenter', (e) => {
        const curVal = player.attributes[key];
        const nextVal = curVal + this.pendingAttrs[key];
        const html = `
          <div class="wow-tt-card">
            <div class="wow-tt-name" style="color:${area.color};">${area.icon} ${area.name} (${nextVal})</div>
            <div class="wow-tt-desc" style="font-style:normal;color:#e2e8f0;">${area.perPointSummary}</div>
            <div class="wow-tt-diff-section">
              <div style="color:#fef08a;font-size:0.68rem;font-weight:700;margin-bottom:2px;">Marcos Passivos:</div>
              ${area.milestones
                .map((ms) => {
                  const ok = nextVal >= ms.threshold;
                  return `<div style="color:${ok ? '#4ade80' : '#94a3b8'};">
                    ${ok ? '✔' : '🔒'} <strong>${ms.threshold} pts:</strong> ${ms.name} — ${ms.description}
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        `;
        this.showCustomTooltip(html, e.clientX, e.clientY);
      });
      el.addEventListener('mousemove', (e) => this.positionHoverTooltip(e.clientX, e.clientY));
      el.addEventListener('mouseleave', () => this.hideHoverTooltip());
    });
  }

  private renderBestiaryModal(slot: Element, snap: GameSnapshot): void {
    const seenCount = ALL_MONSTER_SPECIES.filter((s) => snap.bestiary[s]?.seen).length;
    const totalTiers = ALL_MONSTER_SPECIES.reduce(
      (acc, s) => acc + getBestiaryTierLevel(snap.bestiary[s]?.kills ?? 0),
      0
    );
    const maxTiers = ALL_MONSTER_SPECIES.length * BESTIARY_TIERS.length;

    const selectedSpecies = this.selectedBestiarySpecies;
    const def = MONSTERS[selectedSpecies];
    const entry = snap.bestiary[selectedSpecies];
    const currentTier = getBestiaryTierLevel(entry.kills);
    const currentTierDef = getBestiaryTierDef(currentTier);
    const nextTierDef = getNextBestiaryTierDef(entry.kills);
    const mastery = getSpeciesMasteryBonuses(entry.kills);

    const progressPct = nextTierDef
      ? Math.min(100, Math.round((entry.kills / nextTierDef.killsRequired) * 100))
      : 100;

    const attackStyleLabels: Record<typeof def.attackStyle, string> = {
      melee: 'Corpo a Corpo Veloz',
      ranged: 'Projéteis à Distância',
      heavy_aoe: 'Impacto Pesado em Área',
    };

    const indexHtml = ALL_MONSTER_SPECIES.map((sp) => {
      const mDef = MONSTERS[sp];
      const mEntry = snap.bestiary[sp];
      const tierLvl = getBestiaryTierLevel(mEntry.kills);
      const tDef = getBestiaryTierDef(tierLvl);
      const nextT = getNextBestiaryTierDef(mEntry.kills);
      const badgeColor = tDef ? tDef.color : mEntry.seen ? '#86efac' : '#64748b';
      const badgeLabel = tDef
        ? `Nv.${tDef.tier} (${tDef.grade})`
        : mEntry.seen
          ? 'Avistado'
          : 'Não avistado';

      return `
        <button class="bestiary-entry-btn ${sp === selectedSpecies ? 'active' : ''}" data-bestiary-sp="${sp}">
          <canvas class="bestiary-thumb" data-thumb-sp="${sp}" width="44" height="44"></canvas>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${mDef.biome === 'fire' ? '🔥 ' : '🌿 '}${mEntry.seen ? mDef.name : '???'}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;">
              <span style="font-size:0.66rem;font-weight:700;color:${badgeColor};">${badgeLabel}</span>
              <span style="font-size:0.68rem;color:var(--text-muted);">
                ${mEntry.seen ? (nextT ? `${mEntry.kills}/${nextT.killsRequired}` : `${mEntry.kills} ★`) : '—'}
              </span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    const rightPageHtml = !entry.seen
      ? `
        <div class="bestiary-page">
          <div class="bestiary-page-hero">
            <div class="bestiary-preview-box">
              <canvas id="bestiary-main-preview" width="112" height="112" style="width:112px;height:112px;image-rendering:pixelated;"></canvas>
            </div>
            <div style="flex:1;min-width:180px;">
              <div style="font-family:'Cinzel',serif;font-size:1.2rem;font-weight:700;color:#94a3b8;">??? Criatura Desconhecida</div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin:4px 0 10px;">Bioma: ${this.biomeLabel(def.biome)}</div>
              <div style="font-size:0.84rem;color:#cbd5e1;line-height:1.5;">
                Explore o mapa e aproxime-se desta criatura para avistá-la e destravar sua página no Bestiário!
              </div>
            </div>
          </div>
        </div>
      `
      : `
        <div class="bestiary-page">
          <div class="bestiary-page-hero">
            <div class="bestiary-preview-box">
              <canvas id="bestiary-main-preview" width="112" height="112" style="width:112px;height:112px;image-rendering:pixelated;"></canvas>
            </div>
            <div style="flex:1;min-width:200px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-family:'Cinzel',serif;font-size:1.2rem;font-weight:700;color:#fef08a;">${def.name}</span>
                <span class="bestiary-grade-pill" style="color:${currentTierDef?.color ?? '#86efac'};">
                  ${currentTierDef ? `Nv.${currentTierDef.tier} ${currentTierDef.name} (${currentTierDef.grade})` : 'Avistado'}
                </span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin:2px 0 6px;">
                ${def.title} • ${this.biomeLabel(def.biome)} • Nível ${def.level}
              </div>
              <div style="font-size:0.8rem;color:#cbd5e1;line-height:1.4;margin-bottom:8px;">${def.description}</div>

              <div class="bar-label">
                <span>Abates: <strong>${entry.kills}</strong></span>
                <span>${nextTierDef ? `Próximo: Nv.${nextTierDef.tier} (${nextTierDef.killsRequired} abates)` : '★ Bestiário Completo (Mestre!)'}</span>
              </div>
              <div class="bar-track" style="height:8px;">
                <div class="bar-fill xp" style="width:${progressPct}%;background:linear-gradient(90deg, #f59e0b, #4ade80);"></div>
              </div>
            </div>
          </div>

          ${
            entry.kills > 0
              ? `
                <div>
                  <div style="font-size:0.76rem;color:#fef08a;font-weight:700;margin-bottom:6px;text-transform:uppercase;">
                    📊 Atributos & Drops Conhecidos
                  </div>
                  <div class="stat-pills" style="margin:0 0 8px;">
                    <span class="stat-pill">❤️ HP: <strong>${def.maxHp}</strong></span>
                    <span class="stat-pill">⚔️ ATK: <strong>${def.atk}</strong></span>
                    <span class="stat-pill">🛡️ DEF: <strong>${def.def}</strong></span>
                    <span class="stat-pill">🎯 Estilo: <strong>${attackStyleLabels[def.attackStyle]}</strong></span>
                    <span class="stat-pill">✨ XP: <strong>${def.xpReward}</strong></span>
                    <span class="stat-pill">🪙 Ouro: <strong>${def.goldMin}–${def.goldMax}</strong></span>
                  </div>
                  <div class="bestiary-drops-grid">
                    ${def.drops
                      .map((d) => {
                        const it = ITEMS[d.itemId];
                        if (!it) return '';
                        const basePct = Math.round(d.chance * 100);
                        const effPct = Math.min(95, Math.round(d.chance * (1 + mastery.dropChanceBonus) * 100));
                        const rateText =
                          currentTier >= 1
                            ? mastery.dropChanceBonus > 0
                              ? `<strong style="color:#4ade80;">${effPct}%</strong>`
                              : `<strong>${basePct}%</strong>`
                            : `<span style="color:var(--text-muted);">???%</span>`;
                        return `<span class="bestiary-drop-chip item-rarity-${it.rarity}">${it.icon} ${it.name} (${rateText})</span>`;
                      })
                      .join('')}
                  </div>
                  ${
                    currentTier < 1
                      ? `<div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px;">Chegue ao Nível 1 (10 abates) para revelar as taxas de drop (%).</div>`
                      : ''
                  }
                </div>
              `
              : `<div style="font-size:0.8rem;color:var(--text-muted);background:#101916;border:1px solid rgba(255,255,255,0.08);border-radius:7px;padding:9px 11px;">
                   Derrote pelo menos <strong>1 ${def.name}</strong> para registrar seus atributos e itens dropados no livro.
                 </div>`
          }

          <div>
            <div style="font-size:0.76rem;color:#fef08a;font-weight:700;margin-bottom:6px;text-transform:uppercase;">
              🏆 Níveis de Bestiário (10 · 50 · 100 · 250 · 500)
            </div>
            <div class="bestiary-tier-list">
              ${BESTIARY_TIERS.map((t) => {
                const unlocked = entry.kills >= t.killsRequired;
                const ptReward = t.rewardAttrPoints > 0 ? ` · +${t.rewardAttrPoints} Pt Atrib.` : '';
                return `
                  <div class="bestiary-tier-row ${unlocked ? 'unlocked' : ''}">
                    <div>
                      <strong style="color:${t.color};">${unlocked ? '✔' : '🔒'} Nv.${t.tier} ${t.name} (${t.grade}) — ${t.killsRequired} abates</strong>
                      <div style="font-size:0.71rem;color:#cbd5e1;margin-top:1px;">${t.summary}</div>
                    </div>
                    <div style="font-size:0.7rem;color:#fde047;text-align:right;white-space:nowrap;">
                      +${t.rewardXp} XP · +${t.rewardGold} Ouro${ptReward}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card bestiary-modal">
          <div class="modal-header" style="margin-bottom:12px;">
            <h3>📖 Bestiário de Aethelgard</h3>
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="font-size:0.78rem;color:var(--text-muted);">
                Avistadas: <strong style="color:#86efac;">${seenCount}/${ALL_MONSTER_SPECIES.length}</strong> •
                Domínio: <strong style="color:#fde047;">${totalTiers}/${maxTiers}</strong>
              </span>
              <button class="btn btn-sm" id="btn-close-modal">✕</button>
            </div>
          </div>

          <div class="bestiary-layout">
            <div class="bestiary-index">${indexHtml}</div>
            ${rightPageHtml}
          </div>
        </div>
      </div>
    `;

    // Render small thumbnails for each creature in the left index
    slot.querySelectorAll<HTMLCanvasElement>('[data-thumb-sp]').forEach((c) => {
      const sp = c.dataset.thumbSp as MonsterSpecies;
      renderMonsterPreview(c, sp, 0, Boolean(snap.bestiary[sp]?.seen), 0.78);
    });

    this.drawPaperDollAvatar();
    this.wireModalDismiss(slot);

    slot.querySelectorAll<HTMLButtonElement>('[data-bestiary-sp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedBestiarySpecies = btn.dataset.bestiarySp as MonsterSpecies;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });
  }

  private renderQuestsModal(slot: Element, snap: GameSnapshot): void {
    const airBossDone = snap.quests.some((q) => q.questId === 'quest_air_boss' && q.status === 'completed');
    const activeList = snap.quests.filter((q) => q.status === 'active');
    const availableList = snap.quests.filter(
      (q) => q.status === 'available' && (q.questId !== 'quest_final_nulivoro' || airBossDone)
    );
    const completedList = snap.quests.filter((q) => q.status === 'completed');

    const shownList =
      this.questLogTab === 'active'
        ? activeList
        : this.questLogTab === 'available'
          ? availableList
          : completedList;

    const emptyLabel =
      this.questLogTab === 'active'
        ? 'Nenhuma missão em execução no momento. Confira a aba "Para Fazer"!'
        : this.questLogTab === 'available'
          ? 'Todas as missões disponíveis deste bioma já foram aceitas ou concluídas!'
          : 'Você ainda não concluiu nenhuma missão.';

    const renderQuestCard = (qp: QuestProgress): string => {
      const def = getQuestDef(qp.questId, snap.awakenedMode);
      if (!def) return '';
      const giver = this.findNpcName(def.giverNpcId);
      const ready = isQuestReadyToTurnIn(def, qp);
      const monsterLabel = def.targetMonsterSpecies
        ? MONSTERS[def.targetMonsterSpecies].name
        : this.biomeCreaturesLabel(def.biome);
      const rewardItem = def.rewardItemId ? ITEMS[def.rewardItemId] : null;
      const rewardParts = [`${def.rewardXp} XP`, `${def.rewardGold} Ouro`];
      if (rewardItem) {
        const qty = def.rewardItemQty ?? 1;
        rewardParts.push(`${rewardItem.icon} ${rewardItem.name}${qty > 1 ? ` ×${qty}` : ''}`);
      }

      const statusBadge =
        qp.status === 'completed'
          ? `<span class="quest-status-pill completed">✔ Concluída</span>`
          : ready
            ? `<span class="quest-status-pill ready">✔ Pronta para Entregar</span>`
            : qp.status === 'active'
              ? `<span class="quest-status-pill active">Em Execução</span>`
              : `<span class="quest-status-pill available">Para Fazer</span>`;

      const kindBadge =
        def.kind === 'main'
          ? `<span style="font-size:0.64rem;font-weight:800;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);color:#fde047;border:1px solid rgba(250,204,21,0.45);margin-left:6px;">★ PRINCIPAL</span>`
          : `<span style="font-size:0.64rem;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(148,163,184,0.14);color:#cbd5e1;border:1px solid rgba(148,163,184,0.3);margin-left:6px;">SECUNDÁRIA</span>`;

      return `
        <div class="quest-card ${ready ? 'ready' : qp.status === 'completed' ? 'done' : ''}">
          <div class="quest-card-top">
            <div style="font-weight:700;color:#fef08a;font-size:0.94rem;">${def.title}${kindBadge}</div>
            ${statusBadge}
          </div>
          <div style="font-size:0.74rem;color:var(--text-muted);">
            NPC: <strong style="color:#e2e8f0;">${giver}</strong> • ${this.biomeLabel(def.biome)}
          </div>
          <div style="font-size:0.82rem;line-height:1.45;color:#cbd5e1;">${def.description}</div>
          <div style="font-size:0.8rem;display:flex;gap:14px;flex-wrap:wrap;">
            ${
              def.monstersRequired > 0
                ? `<span>• ${monsterLabel}: <strong>${qp.monstersDefeated}/${def.monstersRequired}</strong></span>`
                : ''
            }
            ${
              def.chestsRequired > 0
                ? `<span>• Baús Antigos: <strong>${qp.chestsOpened}/${def.chestsRequired}</strong></span>`
                : ''
            }
          </div>
          <div style="font-size:0.76rem;color:#86efac;">
            Recompensa: ${rewardParts.join(' • ')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px;">
            <div style="font-size:0.74rem;">
              ${
                qp.status === 'available'
                  ? `<span style="color:#fde047;">Fale com <strong>${giver}</strong> no acampamento para aceitar.</span>`
                  : ready
                    ? `<span style="color:#4ade80;font-weight:700;">Volte até ${giver} para receber a recompensa!</span>`
                    : ''
              }
            </div>
            ${
              qp.status === 'active'
                ? `<button class="btn btn-sm btn-danger" data-abandon-quest="${def.id}" style="padding:4px 9px;font-size:0.72rem;">🗑️ Abandonar</button>`
                : ''
            }
          </div>
        </div>
      `;
    };

    const abandonQuestDef = this.confirmAbandonQuestId
      ? getQuestDef(this.confirmAbandonQuestId, snap.awakenedMode)
      : null;

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card modal-window">
          <div class="modal-header">
            <h3>📋 Diário de Missões</h3>
            <button class="btn btn-sm" id="btn-close-modal">✕</button>
          </div>

          <div class="quest-log-tabs">
            <button class="btn btn-sm ${this.questLogTab === 'active' ? 'btn-primary' : ''}" data-qlog-tab="active">
              🔵 Em Execução (${activeList.length})
            </button>
            <button class="btn btn-sm ${this.questLogTab === 'available' ? 'btn-primary' : ''}" data-qlog-tab="available">
              🟡 Para Fazer (${availableList.length})
            </button>
            <button class="btn btn-sm ${this.questLogTab === 'completed' ? 'btn-primary' : ''}" data-qlog-tab="completed">
              🟢 Concluídas (${completedList.length})
            </button>
          </div>

          <div class="item-list">
            ${
              shownList.length === 0
                ? `<div style="color:var(--text-muted);font-size:0.86rem;padding:18px 8px;text-align:center;">${emptyLabel}</div>`
                : shownList.map(renderQuestCard).join('')
            }
          </div>
        </div>
        ${
          abandonQuestDef
            ? `<div class="confirm-overlay" id="confirm-abandon-quest-overlay">
                 <div class="fantasy-card confirm-dialog">
                   <h3 style="font-family:'Cinzel',serif;margin:0 0 8px;color:#fca5a5;font-size:1.06rem;">
                     🗑️ Abandonar Missão?
                   </h3>
                   <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;line-height:1.45;">
                     Deseja abandonar <strong style="color:#fef08a;">${abandonQuestDef.title}</strong>?<br/>
                     A contagem de abates desta missão será zerada, mas você poderá aceitá-la novamente com <strong>${this.findNpcName(abandonQuestDef.giverNpcId)}</strong>.
                   </div>
                   <div style="display:flex;gap:8px;justify-content:center;">
                     <button class="btn btn-sm" id="btn-cancel-abandon-quest">Cancelar</button>
                     <button class="btn btn-sm btn-danger" id="btn-confirm-abandon-quest">Abandonar Missão</button>
                   </div>
                 </div>
               </div>`
            : ''
        }
      </div>
    `;

    this.wireModalDismiss(slot);
    slot.querySelectorAll<HTMLButtonElement>('[data-qlog-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.questLogTab = btn.dataset.qlogTab as QuestStatus;
        this.confirmAbandonQuestId = null;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-abandon-quest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.confirmAbandonQuestId = btn.dataset.abandonQuest ?? null;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });
    slot.querySelector('#btn-cancel-abandon-quest')?.addEventListener('click', () => {
      this.confirmAbandonQuestId = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#confirm-abandon-quest-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'confirm-abandon-quest-overlay') return;
      this.confirmAbandonQuestId = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#btn-confirm-abandon-quest')?.addEventListener('click', () => {
      const qid = this.confirmAbandonQuestId;
      this.confirmAbandonQuestId = null;
      if (!qid) return;
      this.engine.abandonQuest(qid);
    });
  }

  private renderNpcQuestCards(npcId: string, snap: GameSnapshot): string {
    const airBossDone = snap.quests.some((q) => q.questId === 'quest_air_boss' && q.status === 'completed');
    const npcQuests = snap.quests
      .map((qp) => ({ qp, def: getQuestDef(qp.questId, snap.awakenedMode) }))
      .filter((entry): entry is { qp: QuestProgress; def: QuestDef } => {
        if (!entry.def || entry.def.giverNpcId !== npcId) return false;
        if (entry.qp.questId === 'quest_final_nulivoro' && entry.qp.status === 'available' && !airBossDone) {
          return false;
        }
        return entry.qp.status !== 'completed';
      });

    if (npcQuests.length === 0) return '';

    return npcQuests
      .map(({ qp, def }) => {
        const ready = isQuestReadyToTurnIn(def, qp);
        const monsterLabel = def.targetMonsterSpecies
          ? MONSTERS[def.targetMonsterSpecies].name
          : this.biomeCreaturesLabel(def.biome);
        const rewardItem = def.rewardItemId ? ITEMS[def.rewardItemId] : null;
        const rewardParts = [`${def.rewardXp} XP`, `${def.rewardGold} Ouro`];
        if (rewardItem) {
          const qty = def.rewardItemQty ?? 1;
          rewardParts.push(`${rewardItem.name}${qty > 1 ? ` ×${qty}` : ''}`);
        }

        const kindTag =
          def.kind === 'main'
            ? `<span style="font-size:0.64rem;font-weight:800;padding:1px 6px;border-radius:999px;background:rgba(250,204,21,0.18);color:#fde047;border:1px solid rgba(250,204,21,0.45);margin-left:6px;">★ PRINCIPAL</span>`
            : `<span style="font-size:0.64rem;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(148,163,184,0.14);color:#cbd5e1;border:1px solid rgba(148,163,184,0.3);margin-left:6px;">SECUNDÁRIA</span>`;

        return `
          <div style="background:#13201b;border:1px solid ${ready ? 'rgba(74,222,128,0.6)' : 'var(--border-subtle)'};border-radius:8px;padding:11px 12px;margin:10px 0;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;">
              <strong style="color:#fde047;">📜 ${def.title}${kindTag}</strong>
              <span class="quest-status-pill ${ready ? 'ready' : qp.status}">${
                ready ? 'Pronta!' : qp.status === 'active' ? 'Em Execução' : 'Disponível'
              }</span>
            </div>
            <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:6px;">${def.description}</div>
            <div style="font-size:0.8rem;">
              ${def.monstersRequired > 0 ? `${monsterLabel}: <strong>${qp.monstersDefeated}/${def.monstersRequired}</strong>` : ''}
              ${def.monstersRequired > 0 && def.chestsRequired > 0 ? ' • ' : ''}
              ${def.chestsRequired > 0 ? `Baús: <strong>${qp.chestsOpened}/${def.chestsRequired}</strong>` : ''}
            </div>
            <div style="font-size:0.76rem;color:#86efac;margin-top:5px;">
              Recompensa: ${rewardParts.join(' • ')}
            </div>
            <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:8px;">
              ${
                qp.status === 'available'
                  ? `<button class="btn btn-sm btn-primary" data-accept-quest="${def.id}">Aceitar Missão</button>`
                  : ready
                    ? `<button class="btn btn-sm btn-primary" data-complete-quest="${def.id}">Receber Recompensa!</button>`
                    : `<span style="color:var(--text-muted);font-size:0.78rem;">Em andamento...</span>
                       <button class="btn btn-sm btn-danger" data-abandon-quest-npc="${def.id}" style="padding:4px 9px;font-size:0.72rem;">🗑️ Abandonar</button>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  private renderNpcModal(slot: Element, snap: GameSnapshot): void {
    const npc = snap.activeNpc!;
    const npcQuestsHtml = this.renderNpcQuestCards(npc.id, snap);

    if (npc.role === 'quest') {
      const spentPts = totalSpentAttributePoints(snap.player.attributes);
      const respecCost = computeRespecCost(snap.player.level, snap.player.respecCount);
      const canRespec = spentPts > 0 && snap.player.gold >= respecCost;

      slot.innerHTML = `
        <div class="modal-backdrop" id="modal-backdrop">
          <div class="fantasy-card modal-window">
            <div class="modal-header">
              <h3>🧙 ${npc.name} — ${npc.title}</h3>
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="color:#fbbf24;font-weight:700;font-size:0.88rem;">🪙 ${snap.player.gold} Ouro</span>
                <button class="btn btn-sm" id="btn-close-modal">✕</button>
              </div>
            </div>

            <p style="line-height:1.55;margin-top:0;">
              "${escapeHtml(snap.player.name)}, ${npc.greeting}"
            </p>

            ${
              npcQuestsHtml ||
              `<div style="background:#13201b;border:1px solid var(--border-subtle);border-radius:8px;padding:11px;margin:10px 0;color:#86efac;font-size:0.84rem;">
                 ✔ Você concluiu todas as minhas missões em ${snap.map.name}!
               </div>`
            }

            <div class="respec-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="font-weight:700;color:#d8b4fe;font-size:0.9rem;">🔄 Redistribuir Atributos (Respec)</div>
                  <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">
                    Devolve todos os <strong>${spentPts} pontos distribuídos</strong> para você montar uma nova build.
                    ${snap.player.respecCount > 0 ? `(Resets feitos: ${snap.player.respecCount})` : ''}
                  </div>
                </div>
                <button class="btn btn-sm btn-primary" id="btn-respec-attrs" ${canRespec ? '' : 'disabled'}>
                  Resetar • 🪙 ${respecCost} Ouro
                </button>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button class="btn" id="btn-close-modal-footer">Fechar</button>
            </div>
          </div>
        </div>
      `;

      this.wireModalDismiss(slot);
      slot.querySelector('#btn-close-modal-footer')?.addEventListener('click', () => this.engine.closeModal());
      slot.querySelectorAll<HTMLButtonElement>('[data-accept-quest]').forEach((btn) => {
        btn.addEventListener('click', () => this.engine.acceptQuest(btn.dataset.acceptQuest!));
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-complete-quest]').forEach((btn) => {
        btn.addEventListener('click', () => this.engine.completeQuest(btn.dataset.completeQuest!));
      });
      slot.querySelectorAll<HTMLButtonElement>('[data-abandon-quest-npc]').forEach((btn) => {
        btn.addEventListener('click', () => this.engine.abandonQuest(btn.dataset.abandonQuestNpc!));
      });
      slot.querySelector('#btn-respec-attrs')?.addEventListener('click', () => this.engine.respecAttributes());
      return;
    }

    // Merchant shop modal (WoW-style biome vendor window — defaults to 'buy')
    const shopIds = npc.shopLevelRange
      ? getShopCatalogItemIds(npc.shopLevelRange)
      : npc.shopItemIds ?? [];
    const biomeIcon = snap.map.biome === 'fire' ? '🔥' : '🌿';
    const shopBiomeTag = npc.shopLevelRange
      ? `${biomeIcon} ${snap.map.name.split(' ')[0]} · Nv.${npc.shopLevelRange[0]}–${npc.shopLevelRange[1]}`
      : '';
    const bagExpandCost = getNextBagExpansionCost(snap.player.bagCapacity);
    const npcQuestList = snap.quests.filter(
      (qp) => getQuestDef(qp.questId, snap.awakenedMode)?.giverNpcId === npc.id && qp.status !== 'completed'
    );
    const hasReadyNpcQuest = npcQuestList.some((qp) => {
      const def = getQuestDef(qp.questId, snap.awakenedMode);
      return def ? isQuestReadyToTurnIn(def, qp) : false;
    });
    const hasAvailableNpcQuest = npcQuestList.some((qp) => qp.status === 'available');
    const questTabBadge = hasReadyNpcQuest
      ? `<span class="hud-pts-badge" style="background:#4ade80;">?</span>`
      : hasAvailableNpcQuest
        ? `<span class="hud-pts-badge">!</span>`
        : '';
    const hasNpcQuests = npcQuestList.length > 0;
    if (this.shopTab === 'quest' && !hasNpcQuests) {
      this.shopTab = 'buy';
    }

    const matchesCategory = (item: ItemDef): boolean => {
      if (this.buyCategoryFilter === 'all') return true;
      if (this.buyCategoryFilter === 'consumable') return item.category === 'consumable';
      if (this.buyCategoryFilter === 'weapon') return item.category === 'weapon';
      if (this.buyCategoryFilter === 'accessory') return item.category === 'accessory';
      return (
        item.category === 'helm' ||
        item.category === 'armor' ||
        item.category === 'cloak' ||
        item.category === 'boots'
      );
    };

    const filteredBuyItems = shopIds
      .map((id) => ITEMS[id])
      .filter((it): it is ItemDef => {
        if (!it) return false;
        if (!matchesCategory(it)) return false;
        if (this.buyRarityFilter !== 'all' && it.rarity !== this.buyRarityFilter) return false;
        if (this.buyUsableOnly) {
          const req = it.requiredLevel ?? 1;
          if (snap.player.level < req) return false;
          if (it.allowedClasses && !it.allowedClasses.includes(snap.player.classId)) return false;
        }
        return true;
      });

    // Group items cleanly by Consumables and Equipment Level (WoW vendor organization)
    const groupedBuySections: Array<{ title: string; items: ItemDef[] }> = [];
    const potionItems = filteredBuyItems.filter((it) => it.category === 'consumable');
    if (potionItems.length > 0) {
      groupedBuySections.push({ title: '🧪 Poções & Consumíveis', items: potionItems });
    }
    const equipLevels = Array.from(
      new Set(filteredBuyItems.filter((it) => it.category !== 'consumable').map((it) => it.requiredLevel ?? 1))
    ).sort((a, b) => a - b);
    for (const lvl of equipLevels) {
      const itemsForLvl = filteredBuyItems.filter(
        (it) => it.category !== 'consumable' && (it.requiredLevel ?? 1) === lvl
      );
      if (itemsForLvl.length > 0) {
        groupedBuySections.push({ title: `${biomeIcon} Equipamentos — Nível ${lvl}`, items: itemsForLvl });
      }
    }

    const renderBuyCard = (item: ItemDef): string => {
      const isConsumable = item.category === 'consumable';
      const qty: 1 | 5 | 10 | 50 = isConsumable ? (this.buyPotionQtyByItem[item.id] ?? 1) : 1;
      const unitBuyPrice = this.engine.getEffectiveBuyPrice(item);
      const totalPrice = unitBuyPrice * qty;
      const canAfford = snap.player.gold >= totalPrice;
      const reqLvl = item.requiredLevel ?? 1;
      const levelMet = snap.player.level >= reqLvl;
      const classAllowed = !item.allowedClasses || item.allowedClasses.includes(snap.player.classId);
      const classTag = item.allowedClasses
        ? ` · <span style="${classAllowed ? '' : 'color:#fca5a5;'}">${item.allowedClasses.map((c) => CLASSES[c].name).join('/')}</span>`
        : '';
      const reqHtml = `<span style="${levelMet ? '' : 'color:#fca5a5;font-weight:700;'}">Req. Nv.${reqLvl}</span>`;
      const subtitle = isConsumable
        ? `${item.stats.healHp ? `+${item.stats.healHp} HP` : `+${item.stats.restoreMp} MP`} · ${reqHtml}`
        : `${reqHtml}${classTag}`;

      const qtySelectorHtml = isConsumable
        ? `<div style="display:flex;align-items:center;gap:3px;">
             ${([1, 5, 10, 50] as const)
               .map(
                 (q) => `<button
                   class="filter-pill-btn ${qty === q ? 'active' : ''}"
                   data-potion-item="${item.id}"
                   data-potion-qty="${q}"
                   style="padding:1px 5px;font-size:0.63rem;line-height:1.25;"
                 >${q}×</button>`
               )
               .join('')}
           </div>`
        : '';

      return `
        <div class="shop-item-card ${!levelMet || !classAllowed ? 'unusable' : ''}" data-shop-hover="${item.id}">
          <div class="shop-item-left">
            <div class="shop-item-icon-box rarity-${item.rarity}">${renderItemIconHtml(item, 30)}</div>
            <div class="shop-item-meta">
              <div class="shop-item-name item-rarity-${item.rarity}">${item.name}</div>
              <div class="shop-item-sub">${subtitle}</div>
            </div>
          </div>
          <div class="shop-item-actions" style="${isConsumable ? 'display:flex;flex-direction:column;align-items:flex-end;gap:4px;' : ''}">
            ${qtySelectorHtml}
            <button
              class="btn btn-sm btn-primary"
              data-buy-item="${item.id}"
              data-buy-qty="${qty}"
              style="white-space:nowrap;${isConsumable ? 'width:100%;' : ''}"
              ${canAfford ? '' : 'disabled'}
            >
              ${qty > 1 ? `${qty}× · ` : ''}🪙 ${totalPrice}
            </button>
          </div>
        </div>
      `;
    };

    const buyCategories: Array<{ key: ShopBuyCategory; label: string }> = [
      { key: 'all', label: 'Todos' },
      { key: 'consumable', label: '🧪 Poções' },
      { key: 'weapon', label: '⚔️ Armas' },
      { key: 'armor', label: '🛡️ Armaduras' },
      { key: 'accessory', label: '💍 Acessórios' },
    ];

    const buyGridHtml = `
      <div class="shop-filter-panel">
        <div class="shop-cat-strip">
          ${buyCategories
            .map(
              (cat) => `
              <button
                class="filter-pill-btn ${this.buyCategoryFilter === cat.key ? 'active' : ''}"
                data-buy-cat="${cat.key}"
              >${cat.label}</button>`
            )
            .join('')}
        </div>

        <div class="shop-subfilter-row">
          <div class="bulk-sell-btns">
            <button class="filter-pill-btn ${this.buyRarityFilter === 'all' ? 'active' : ''}" data-buy-rarity="all">Todas</button>
            <button class="filter-pill-btn rarity-common ${this.buyRarityFilter === 'common' ? 'active' : ''}" data-buy-rarity="common">Comum</button>
            <button class="filter-pill-btn rarity-uncommon ${this.buyRarityFilter === 'uncommon' ? 'active' : ''}" data-buy-rarity="uncommon">Incomum</button>
            <button class="filter-pill-btn rarity-rare ${this.buyRarityFilter === 'rare' ? 'active' : ''}" data-buy-rarity="rare">Raro</button>
          </div>

          <button
            class="shop-usable-toggle ${this.buyUsableOnly ? 'active' : ''}"
            id="btn-toggle-buy-usable"
            title="Filtra itens compatíveis com sua classe e nível atual (Nv.${snap.player.level})"
          >
            <span class="shop-usable-check">${this.buyUsableOnly ? '✓' : ''}</span>
            <span>Apenas usáveis</span>
          </button>
        </div>
      </div>

      <div class="shop-scroll-area">
        ${
          groupedBuySections.length === 0
            ? `<div style="color:var(--text-muted);font-size:0.84rem;padding:24px 10px;text-align:center;">
                 <div>Nenhum item encontrado para esta combinação de filtros.</div>
                 ${
                   this.buyUsableOnly
                     ? `<button class="btn btn-sm" id="btn-show-all-unusable" style="margin-top:10px;">
                          Mostrar itens de níveis acima e outras classes
                        </button>`
                     : ''
                 }
               </div>`
            : groupedBuySections
                .map(
                  (sec) => `
                  <div class="shop-section">
                    <div class="shop-section-head">
                      <span>${sec.title}</span>
                      <span class="shop-section-count">${sec.items.length}</span>
                    </div>
                    <div class="shop-grid">
                      ${sec.items.map(renderBuyCard).join('')}
                    </div>
                  </div>`
                )
                .join('')
        }
      </div>
    `;

    const rarityBulkDefs: Array<{ rarity: ItemRarity; label: string; plural: string }> = [
      { rarity: 'common', label: 'Comuns', plural: 'Comuns' },
      { rarity: 'uncommon', label: 'Incomuns', plural: 'Incomuns' },
      { rarity: 'rare', label: 'Raros', plural: 'Raros' },
      { rarity: 'epic', label: 'Épicos', plural: 'Épicos' },
      { rarity: 'legendary', label: 'Lendários', plural: 'Lendários' },
    ];

    const indexedInventory = snap.player.inventory
      .map((entry, originalIndex) => ({ entry, originalIndex, item: ITEMS[entry.itemId] }))
      .filter((x): x is { entry: typeof snap.player.inventory[number]; originalIndex: number; item: ItemDef } => Boolean(x.item));

    const filteredSellEntries =
      this.sellRarityFilter === 'all'
        ? indexedInventory
        : indexedInventory.filter((x) => x.item.rarity === this.sellRarityFilter);

    const activeFilterMeta =
      this.sellRarityFilter === 'all'
        ? null
        : rarityBulkDefs.find((r) => r.rarity === this.sellRarityFilter) ?? null;
    const activeFilterBulk =
      this.sellRarityFilter === 'all'
        ? null
        : this.engine.getBulkSellPreview(this.sellRarityFilter);

    const bulkSellBarHtml = `
      <div class="bulk-sell-bar">
        <div class="bulk-sell-btns">
          <button
            class="filter-pill-btn ${this.sellRarityFilter === 'all' ? 'active' : ''}"
            data-sell-filter="all"
          >Todos (${indexedInventory.length})</button>
          ${rarityBulkDefs
            .map((r) => {
              const totalMatching = indexedInventory.filter((x) => x.item.rarity === r.rarity).length;
              return `<button
                class="filter-pill-btn rarity-${r.rarity} ${this.sellRarityFilter === r.rarity ? 'active' : ''}"
                data-sell-filter="${r.rarity}"
              >${r.label} (${totalMatching})</button>`;
            })
            .join('')}
        </div>
        ${
          activeFilterMeta && activeFilterBulk && activeFilterBulk.count > 0
            ? `<button
                 class="btn btn-sm btn-primary"
                 data-bulk-sell-rarity="${activeFilterMeta.rarity}"
                 title="Vende todos os equipamentos ${activeFilterMeta.plural} listados (preserva poções)"
               >💰 Vender ${activeFilterBulk.count} ${activeFilterMeta.plural} (+🪙 ${activeFilterBulk.totalGold})</button>`
            : this.sellRarityFilter !== 'all'
              ? `<span style="font-size:0.7rem;color:var(--text-muted);">Nenhum equipamento ${activeFilterMeta?.plural ?? ''} para venda em massa</span>`
              : `<span style="font-size:0.7rem;color:var(--text-muted);">Filtre por raridade para revisar e vender em massa</span>`
        }
      </div>
    `;

    const sellGridHtml =
      snap.player.inventory.length === 0
        ? `<div style="color:var(--text-muted);font-size:0.86rem;padding:26px 10px;text-align:center;">
             Sua mochila está vazia — nenhum item para vender.
           </div>`
        : `
          ${bulkSellBarHtml}
          <div class="shop-scroll-area">
          ${
            filteredSellEntries.length === 0
              ? `<div style="color:var(--text-muted);font-size:0.84rem;padding:24px 10px;text-align:center;">
                   Nenhum item desta raridade na sua mochila.
                 </div>`
              : `<div class="shop-grid">
                  ${filteredSellEntries
                    .map(({ entry, originalIndex, item }) => {
                      const unitSell = this.engine.getEffectiveSellUnitPrice(item);
                      const stackSell = unitSell * entry.quantity;
                      return `
                        <div class="shop-item-card" data-shop-hover="${item.id}">
                          <div class="shop-item-left">
                            <div class="shop-item-icon-box rarity-${item.rarity}">
                              ${renderItemIconHtml(item, 30)}
                              ${entry.quantity > 1 ? `<span class="wow-slot-qty">${entry.quantity}</span>` : ''}
                            </div>
                            <div class="shop-item-meta">
                              <div class="shop-item-name item-rarity-${item.rarity}">${item.name}</div>
                              <div class="shop-item-sub">Venda: +🪙 ${unitSell} cada</div>
                            </div>
                          </div>
                          <div class="shop-item-actions">
                            <button class="btn btn-sm" data-sell-slot="${originalIndex}" title="Vender 1 unidade">+🪙 ${unitSell}</button>
                            ${
                              entry.quantity > 1
                                ? `<button class="btn btn-sm btn-primary" data-sell-all="${originalIndex}" title="Vender toda a pilha (${entry.quantity}×)">
                                     Tudo (${stackSell})
                                   </button>`
                                : ''
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
          </div>
        `;

    const bulkConfirmPreview = this.confirmBulkSellRarity
      ? this.engine.getBulkSellPreview(this.confirmBulkSellRarity)
      : null;
    const bulkConfirmMeta = this.confirmBulkSellRarity
      ? rarityBulkDefs.find((r) => r.rarity === this.confirmBulkSellRarity)
      : null;
    const bulkLegendaryItems =
      this.confirmBulkSellRarity === 'legendary'
        ? snap.player.inventory
            .map((s) => ITEMS[s.itemId])
            .filter((it): it is ItemDef => Boolean(it && it.rarity === 'legendary' && it.category !== 'consumable'))
        : [];
    const singleLegSlot =
      this.confirmSingleLegendarySell !== null
        ? snap.player.inventory[this.confirmSingleLegendarySell.slotIndex] ?? null
        : null;
    const singleLegItem = singleLegSlot ? ITEMS[singleLegSlot.itemId] ?? null : null;
    const singleLegQty =
      singleLegSlot && this.confirmSingleLegendarySell?.sellAllStack ? singleLegSlot.quantity : 1;
    const singleLegGold = singleLegItem ? this.engine.getEffectiveSellUnitPrice(singleLegItem) * singleLegQty : 0;

    const activeBodyHtml =
      this.shopTab === 'buy'
        ? buyGridHtml
        : this.shopTab === 'sell'
          ? sellGridHtml
          : `<div class="shop-scroll-area">${npcQuestsHtml}</div>`;

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card shop-modal">
          <div class="modal-header" style="margin-bottom:10px;padding-bottom:8px;">
            <h3>🪙 ${npc.name} — ${npc.title}</h3>
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="color:#fbbf24;font-weight:700;font-size:0.9rem;">🪙 ${snap.player.gold} Ouro</span>
              <button class="btn btn-sm" id="btn-close-modal">✕</button>
            </div>
          </div>

          <div class="shop-tabs-bar">
            <div class="shop-tabs-group">
              <button class="btn btn-sm ${this.shopTab === 'buy' ? 'btn-primary' : ''}" data-shop-tab="buy">
                🛒 Comprar
              </button>
              <button class="btn btn-sm ${this.shopTab === 'sell' ? 'btn-primary' : ''}" data-shop-tab="sell">
                💰 Vender (${snap.player.inventory.length})
              </button>
              ${
                hasNpcQuests
                  ? `<button class="btn btn-sm ${this.shopTab === 'quest' ? 'btn-primary' : ''}" data-shop-tab="quest">
                       📜 Missão ${questTabBadge}
                     </button>`
                  : ''
              }
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              ${shopBiomeTag ? `<span class="shop-biome-pill">${shopBiomeTag}</span>` : ''}
              <span style="font-size:0.72rem;color:var(--text-muted);">
                Mochila: <strong>${snap.player.inventory.length}/${snap.player.bagCapacity}</strong>
              </span>
            </div>
          </div>

          ${activeBodyHtml}

          <div class="shop-footer-strip">
            <span style="font-size:0.72rem;color:var(--text-muted);">
              Passe o cursor sobre qualquer item para ver detalhes e comparar com o equipado.
            </span>
            ${
              bagExpandCost !== null
                ? `<button class="btn btn-sm" id="btn-expand-bag-shop" ${snap.player.gold >= bagExpandCost ? '' : 'disabled'}>
                     🎒 +${BAG_EXPANSION_STEP} Slots (🪙 ${bagExpandCost})
                   </button>`
                : `<span style="color:#4ade80;font-size:0.74rem;font-weight:700;">✔ Mochila Máx. (${MAX_BAG_SLOTS})</span>`
            }
          </div>
        </div>
        ${
          this.confirmBulkSellRarity && bulkConfirmPreview && bulkConfirmMeta && bulkConfirmPreview.count > 0
            ? this.confirmBulkSellRarity === 'legendary'
              ? `<div class="confirm-overlay" id="confirm-bulk-sell-overlay">
                   <div class="fantasy-card confirm-dialog" style="border:2px solid #f97316;box-shadow:0 0 36px rgba(239,68,68,0.45),0 0 0 1px rgba(251,146,60,0.45);max-width:440px;">
                     <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:linear-gradient(90deg,rgba(220,38,38,0.35),rgba(234,88,12,0.35));border:1px solid #f97316;color:#fed7aa;font-size:0.72rem;font-weight:800;letter-spacing:0.06em;margin-bottom:8px;">
                       ⚠️ ATENÇÃO — RARIDADE LENDÁRIA! ⚠️
                     </div>
                     <h3 style="font-family:'Cinzel',serif;margin:0 0 8px;color:#fb923c;font-size:1.15rem;">
                       🔥 VENDER EQUIPAMENTO${bulkConfirmPreview.count > 1 ? 'S' : ''} LENDÁRIO${bulkConfirmPreview.count > 1 ? 'S' : ''}?
                     </h3>
                     <div style="font-size:0.82rem;color:#fecaca;background:rgba(127,29,29,0.35);border:1px solid rgba(248,113,113,0.45);border-radius:8px;padding:9px 11px;margin-bottom:10px;line-height:1.45;">
                       Você está prestes a vender permanentemente <strong style="color:#fb923c;">${bulkConfirmPreview.count} equipamento${bulkConfirmPreview.count > 1 ? 's Lendários' : ' Lendário'}</strong> (raridade máxima do jogo).<br/>
                       <strong>Esta ação NÃO pode ser desfeita!</strong>
                     </div>
                     ${
                       bulkLegendaryItems.length > 0
                         ? `<div style="display:flex;flex-direction:column;gap:4px;max-height:96px;overflow-y:auto;margin-bottom:10px;text-align:left;padding:7px 9px;border-radius:7px;background:rgba(15,23,42,0.72);border:1px solid rgba(249,115,22,0.35);">
                              ${bulkLegendaryItems
                                .map(
                                  (it) =>
                                    `<div style="font-size:0.78rem;color:#fb923c;font-weight:700;display:flex;align-items:center;gap:6px;">${renderItemIconHtml(it, 20)}<span>${it.name}</span></div>`
                                )
                                .join('')}
                            </div>`
                         : ''
                     }
                     <div class="confirm-summary" style="border-color:rgba(249,115,22,0.35);">
                       <div class="confirm-row">
                         <span style="color:var(--text-muted);">Total a receber</span>
                         <strong style="color:#4ade80;">+🪙 ${bulkConfirmPreview.totalGold} Ouro</strong>
                       </div>
                       <div class="confirm-row">
                         <span style="color:var(--text-muted);">Saldo após venda</span>
                         <strong style="color:#fbbf24;">🪙 ${snap.player.gold + bulkConfirmPreview.totalGold} Ouro</strong>
                       </div>
                     </div>
                     <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;">
                       <button class="btn btn-sm btn-primary" id="btn-cancel-bulk-sell">← Cancelar (Manter)</button>
                       <button class="btn btn-sm btn-danger" id="btn-confirm-bulk-sell" style="border-color:#f97316;">
                         🔥 Sim, Vender Lendário${bulkConfirmPreview.count > 1 ? 's' : ''}
                       </button>
                     </div>
                   </div>
                 </div>`
              : `<div class="confirm-overlay" id="confirm-bulk-sell-overlay">
                   <div class="fantasy-card confirm-dialog">
                     <h3 style="font-family:'Cinzel',serif;margin:0 0 6px;color:#fef08a;font-size:1.05rem;">
                       💰 Vender Equipamentos ${bulkConfirmMeta.plural}
                     </h3>
                     <div style="font-size:0.8rem;color:var(--text-muted);">
                       Vende todos os equipamentos <strong class="item-rarity-${this.confirmBulkSellRarity}">${bulkConfirmMeta.plural}</strong> da mochila. Poções e itens equipados são mantidos!
                     </div>
                     <div class="confirm-summary">
                       <div class="confirm-row">
                         <span style="color:var(--text-muted);">Quantidade</span>
                         <strong>${bulkConfirmPreview.count} equipamento${bulkConfirmPreview.count > 1 ? 's' : ''}</strong>
                       </div>
                       <div class="confirm-row">
                         <span style="color:var(--text-muted);">Total a receber</span>
                         <strong style="color:#4ade80;">+🪙 ${bulkConfirmPreview.totalGold} Ouro</strong>
                       </div>
                       <div class="confirm-row" style="border-top:1px solid rgba(255,255,255,0.08);padding-top:6px;">
                         <span style="color:var(--text-muted);">Saldo após venda</span>
                         <strong style="color:#fbbf24;">🪙 ${snap.player.gold + bulkConfirmPreview.totalGold} Ouro</strong>
                       </div>
                     </div>
                     <div style="display:flex;gap:8px;justify-content:center;">
                       <button class="btn btn-sm" id="btn-cancel-bulk-sell">Cancelar</button>
                       <button class="btn btn-sm btn-primary" id="btn-confirm-bulk-sell">
                         Confirmar Venda (+🪙 ${bulkConfirmPreview.totalGold})
                       </button>
                     </div>
                   </div>
                 </div>`
            : ''
        }
        ${
          this.confirmSingleLegendarySell !== null && singleLegItem && singleLegItem.rarity === 'legendary'
            ? `<div class="confirm-overlay" id="confirm-single-leg-overlay">
                 <div class="fantasy-card confirm-dialog" style="border:2px solid #f97316;box-shadow:0 0 36px rgba(239,68,68,0.45),0 0 0 1px rgba(251,146,60,0.45);max-width:440px;">
                   <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:linear-gradient(90deg,rgba(220,38,38,0.35),rgba(234,88,12,0.35));border:1px solid #f97316;color:#fed7aa;font-size:0.72rem;font-weight:800;letter-spacing:0.06em;margin-bottom:8px;">
                     ⚠️ ATENÇÃO — ITEM LENDÁRIO! ⚠️
                   </div>
                   <h3 style="font-family:'Cinzel',serif;margin:0 0 8px;color:#fb923c;font-size:1.15rem;display:flex;align-items:center;justify-content:center;gap:8px;">
                     ${renderItemIconHtml(singleLegItem, 28)}<span>${singleLegItem.name}</span>
                   </h3>
                   <div style="font-size:0.82rem;color:#fecaca;background:rgba(127,29,29,0.35);border:1px solid rgba(248,113,113,0.45);border-radius:8px;padding:9px 11px;margin-bottom:10px;line-height:1.45;">
                     Tem certeza que deseja vender este item <strong style="color:#fb923c;">LENDÁRIO</strong> (raridade máxima do jogo)?<br/>
                     <strong>Depois de vendido, ele não poderá ser recuperado!</strong>
                   </div>
                   <div class="confirm-summary" style="border-color:rgba(249,115,22,0.35);">
                     <div class="confirm-row">
                       <span style="color:var(--text-muted);">Valor da venda</span>
                       <strong style="color:#4ade80;">+🪙 ${singleLegGold} Ouro</strong>
                     </div>
                     <div class="confirm-row">
                       <span style="color:var(--text-muted);">Saldo após venda</span>
                       <strong style="color:#fbbf24;">🪙 ${snap.player.gold + singleLegGold} Ouro</strong>
                     </div>
                   </div>
                   <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;">
                     <button class="btn btn-sm btn-primary" id="btn-cancel-single-leg">← Cancelar (Manter)</button>
                     <button class="btn btn-sm btn-danger" id="btn-confirm-single-leg" style="border-color:#f97316;">
                       🔥 Sim, Vender Lendário
                     </button>
                   </div>
                 </div>
               </div>`
            : ''
        }
      </div>
    `;

    this.wireModalDismiss(slot);

    slot.querySelectorAll<HTMLButtonElement>('[data-shop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.shopTab as 'buy' | 'sell' | 'quest';
        this.confirmBulkSellRarity = null;
        this.hideHoverTooltip();
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelectorAll<HTMLButtonElement>('[data-buy-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.buyCategoryFilter = btn.dataset.buyCat as ShopBuyCategory;
        this.hideHoverTooltip();
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelectorAll<HTMLButtonElement>('[data-buy-rarity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.buyRarityFilter = btn.dataset.buyRarity as 'all' | ItemRarity;
        this.hideHoverTooltip();
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelector('#btn-toggle-buy-usable')?.addEventListener('click', () => {
      this.buyUsableOnly = !this.buyUsableOnly;
      this.hideHoverTooltip();
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });

    slot.querySelector('#btn-show-all-unusable')?.addEventListener('click', () => {
      this.buyUsableOnly = false;
      this.hideHoverTooltip();
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });

    slot.querySelectorAll<HTMLButtonElement>('[data-sell-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sellRarityFilter = btn.dataset.sellFilter as 'all' | ItemRarity;
        this.confirmBulkSellRarity = null;
        this.hideHoverTooltip();
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelectorAll<HTMLButtonElement>('[data-bulk-sell-rarity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.hideHoverTooltip();
        this.confirmBulkSellRarity = btn.dataset.bulkSellRarity as ItemRarity;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });

    slot.querySelector('#btn-cancel-bulk-sell')?.addEventListener('click', () => {
      this.confirmBulkSellRarity = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#confirm-bulk-sell-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'confirm-bulk-sell-overlay') return;
      this.confirmBulkSellRarity = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#btn-confirm-bulk-sell')?.addEventListener('click', () => {
      const targetRarity = this.confirmBulkSellRarity;
      this.confirmBulkSellRarity = null;
      if (!targetRarity) return;
      this.engine.sellAllByRarity(targetRarity);
    });

    slot.querySelectorAll<HTMLElement>('[data-shop-hover]').forEach((card) => {
      const itemId = card.dataset.shopHover;
      if (!itemId || !ITEMS[itemId]) return;
      const hoverSrc = this.shopTab === 'buy' ? 'shop' : 'bag';
      card.addEventListener('mouseenter', (e) => {
        this.showHoverTooltip(ITEMS[itemId], hoverSrc, e.clientX, e.clientY);
      });
      card.addEventListener('mousemove', (e) => {
        this.positionHoverTooltip(e.clientX, e.clientY);
      });
      card.addEventListener('mouseleave', () => this.hideHoverTooltip());
    });

    slot.querySelector('#btn-expand-bag-shop')?.addEventListener('click', () => this.engine.expandBag());
    slot.querySelectorAll<HTMLButtonElement>('[data-accept-quest]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine.acceptQuest(btn.dataset.acceptQuest!));
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-complete-quest]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine.completeQuest(btn.dataset.completeQuest!));
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-abandon-quest-npc]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine.abandonQuest(btn.dataset.abandonQuestNpc!));
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-potion-qty]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const itemId = btn.dataset.potionItem;
        if (!itemId) return;
        this.buyPotionQtyByItem[itemId] = Number(btn.dataset.potionQty) as 1 | 5 | 10 | 50;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-buy-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.hideHoverTooltip();
        const qty = Number(btn.dataset.buyQty ?? '1');
        this.engine.buyShopItem(btn.dataset.buyItem!, qty);
      });
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-sell-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.hideHoverTooltip();
        const slotIndex = Number(btn.dataset.sellSlot);
        const invSlot = this.engine.player.inventory[slotIndex];
        const def = invSlot ? ITEMS[invSlot.itemId] : null;
        if (def?.rarity === 'legendary') {
          this.confirmSingleLegendarySell = { slotIndex, sellAllStack: false };
          this.lastModalKey = '';
          this.updateModal(this.engine.getSnapshot());
          return;
        }
        this.engine.sellInventorySlot(slotIndex, false);
      });
    });
    slot.querySelectorAll<HTMLButtonElement>('[data-sell-all]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.hideHoverTooltip();
        const slotIndex = Number(btn.dataset.sellAll);
        const invSlot = this.engine.player.inventory[slotIndex];
        const def = invSlot ? ITEMS[invSlot.itemId] : null;
        if (def?.rarity === 'legendary') {
          this.confirmSingleLegendarySell = { slotIndex, sellAllStack: true };
          this.lastModalKey = '';
          this.updateModal(this.engine.getSnapshot());
          return;
        }
        this.engine.sellInventorySlot(slotIndex, true);
      });
    });
    slot.querySelector('#btn-cancel-single-leg')?.addEventListener('click', () => {
      this.confirmSingleLegendarySell = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#confirm-single-leg-overlay')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'confirm-single-leg-overlay') return;
      this.confirmSingleLegendarySell = null;
      this.lastModalKey = '';
      this.updateModal(this.engine.getSnapshot());
    });
    slot.querySelector('#btn-confirm-single-leg')?.addEventListener('click', () => {
      const pending = this.confirmSingleLegendarySell;
      this.confirmSingleLegendarySell = null;
      if (!pending) return;
      this.engine.sellInventorySlot(pending.slotIndex, pending.sellAllStack);
    });
  }

  private renderPortalModal(slot: Element, snap: GameSnapshot): void {
    const portal = snap.activePortal;
    if (!portal) return;

    const alreadyUnlocked = this.engine.isPortalUnlocked(portal);
    const unlockGold = this.engine.getEffectivePortalUnlockGold(portal);
    const levelMet = snap.player.level >= portal.minLevel;
    const mainQuestStatus = this.engine.getPortalMainQuestStatus(portal);
    const questsMet = alreadyUnlocked || mainQuestStatus.met;
    const coreMet = alreadyUnlocked || !portal.requireCore || snap.collectedCores.includes(portal.requireCore);
    const finalBossMet = !portal.requireDefeatedFinalBoss || snap.defeatedFinalBoss;
    const goldMet = alreadyUnlocked || snap.player.gold >= unlockGold;
    const canTravel = !portal.lockedByRoadmap && levelMet && questsMet && coreMet && finalBossMet && goldMet;

    const isRiftEntry = portal.targetMapId === 'rift_fenda';
    const actionLabel = portal.lockedByRoadmap
      ? '🔒 Bioma em Desenvolvimento'
      : isRiftEntry
        ? this.selectedRiftMode === 'highlander'
          ? '⚔️ Entrar — Modo Highlander'
          : '⏱️ Entrar — Modo Cronometrado'
        : alreadyUnlocked || unlockGold <= 0
          ? '🌀 Viajar'
          : `🔥 Liberar Área (🪙 ${unlockGold.toLocaleString('pt-BR')})`;

    const riftModePickerHtml = isRiftEntry
      ? `
          <div style="margin-bottom:14px;">
            <div style="font-size:0.72rem;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:7px;">
              Escolha o Modo da Fenda Infinita
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <button
                type="button"
                data-pick-rift-mode="timed"
                style="text-align:left;padding:12px 14px;border-radius:10px;cursor:pointer;border:1.5px solid ${this.selectedRiftMode === 'timed' ? '#c084fc' : 'rgba(255,255,255,0.12)'};background:${this.selectedRiftMode === 'timed' ? 'rgba(192,132,252,0.16)' : 'rgba(15,23,42,0.65)'};color:#f8fafc;"
              >
                <div style="font-weight:800;font-size:0.86rem;color:#e9d5ff;margin-bottom:4px;">⏱️ Cronometrado</div>
                <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">
                  <strong>30s por andar.</strong> Mate tudo dentro do tempo — se o tempo zerar ou você morrer, sai da Fenda.
                </div>
                <div style="font-size:0.7rem;color:#fde047;margin-top:8px;font-weight:700;">🏆 Recorde: Andar ${snap.bestRiftFloor}</div>
              </button>
              <button
                type="button"
                data-pick-rift-mode="highlander"
                style="text-align:left;padding:12px 14px;border-radius:10px;cursor:pointer;border:1.5px solid ${this.selectedRiftMode === 'highlander' ? '#f97316' : 'rgba(255,255,255,0.12)'};background:${this.selectedRiftMode === 'highlander' ? 'rgba(249,115,22,0.16)' : 'rgba(15,23,42,0.65)'};color:#f8fafc;"
              >
                <div style="font-weight:800;font-size:0.86rem;color:#fdba74;margin-bottom:4px;">⚔️ Highlander</div>
                <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">
                  <strong>Só a morte elimina!</strong> O tempo não expulsa: inimigos não derrotados acumulam na próxima onda sem fim.
                </div>
                <div style="font-size:0.7rem;color:#fde047;margin-top:8px;font-weight:700;">🏆 Recorde: Andar ${snap.bestHighlanderFloor}</div>
              </button>
            </div>
            <div style="margin-top:11px;padding:10px 12px;border-radius:9px;background:rgba(15,23,42,0.58);border:1px solid rgba(192,132,252,0.22);font-size:0.71rem;color:#cbd5e1;line-height:1.5;">
              <div style="font-weight:700;color:#e9d5ff;margin-bottom:4px;">🍀 Escala & Drops Progressivos por Andar</div>
              <div>• <strong>Níveis:</strong> sobem de <strong>10 em 10</strong> por andar (Andar 1: Nv. 1–10 · Andar 6: Nv. 51–60...).</div>
              <div>• <strong>Monstros:</strong> <strong>+5%</strong> de sorte nos drops por andar (máx. +150%).</div>
              <div>
                • <strong>Recompensa por andar:</strong>
                <span style="color:#38bdf8;font-weight:700;">Raro</span> 12% (+1,5%/andar, máx. 50%) ·
                <span style="color:#c084fc;font-weight:700;">Épico</span> 2% (+1,2%/andar, máx. 35%, +6% Chefe) ·
                <span style="color:#f97316;font-weight:700;">Lendário</span> 0,5% (+0,5%/andar, máx. 15%, +2% Chefe).
              </div>
              <div style="color:#94a3b8;">
                • <strong>Proteção contra azar:</strong> cada andar sem Lendário acumula <strong>+0,2%</strong> até dropar${
                  snap.riftLegendaryPity > 0
                    ? ` <span style="color:#fb923c;font-weight:700;">(bônus atual: +${(snap.riftLegendaryPity * 0.2).toFixed(1).replace('.', ',')}%)</span>`
                    : ''
                }.
              </div>
            </div>
          </div>
        `
      : '';

    const showRequirementsBox = !portal.lockedByRoadmap && (!canTravel || (!alreadyUnlocked && unlockGold > 0));

    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card modal-window" style="width:min(540px, 94vw);padding:20px 24px;">
          <div class="modal-header" style="margin-bottom:14px;padding-bottom:10px;">
            <h3 style="color:${portal.accentColor};">🌀 ${portal.name}</h3>
            <button class="btn btn-sm" id="btn-close-modal">✕</button>
          </div>

          <div style="font-size:0.86rem;color:#cbd5e1;margin-bottom:12px;line-height:1.45;">
            <strong style="color:#fef08a;">${portal.subtitle}</strong>
            ${
              portal.lockedByRoadmap
                ? `<div style="margin-top:6px;color:var(--text-muted);">
                     Este portal elemental ainda está selado pelos guardiões. Novos biomas serão liberados nas próximas atualizações!
                   </div>`
                : unlockGold > 0 && !alreadyUnlocked
                  ? `<div style="margin-top:6px;color:var(--text-muted);">
                       Atenda aos requisitos e libere esta área <strong>uma única vez</strong> neste personagem para viajar livremente entre os mapas.
                     </div>`
                  : ''
            }
          </div>

          ${
            showRequirementsBox
              ? `
                <div class="confirm-summary" style="margin-bottom:14px;">
                  <div class="confirm-row">
                    <span style="color:var(--text-muted);">Nível Mínimo</span>
                    <strong style="color:${levelMet ? '#4ade80' : '#f87171'};">
                      ${levelMet ? '✔' : '✕'} Nv. ${portal.minLevel} (Você: Nv. ${snap.player.level})
                    </strong>
                  </div>
                  ${
                    portal.requireMainQuestsBiome
                      ? `
                        <div class="confirm-row">
                          <span style="color:var(--text-muted);">Missões Principais</span>
                          <strong style="color:${questsMet ? '#4ade80' : '#f87171'};">
                            ${
                              questsMet
                                ? `✔ Concluídas (${mainQuestStatus.completed}/${mainQuestStatus.required})`
                                : `✕ Pendentes (${mainQuestStatus.completed}/${mainQuestStatus.required})`
                            }
                          </strong>
                        </div>
                        ${
                          !questsMet && mainQuestStatus.missingTitles.length > 0
                            ? `<div style="font-size:0.72rem;color:#fca5a5;text-align:right;margin-top:-2px;">
                                 Falta concluir: <strong>${mainQuestStatus.missingTitles.join(' • ')}</strong>
                               </div>`
                            : ''
                        }
                      `
                      : ''
                  }
                  ${
                    portal.requireCore
                      ? `
                        <div class="confirm-row">
                          <span style="color:var(--text-muted);">Núcleo Elemental do Bioma</span>
                          <strong style="color:${coreMet ? '#4ade80' : '#f87171'};">
                            ${coreMet ? '✔ Purificado' : '✕ Derrote o Chefe Guardião deste bioma'}
                          </strong>
                        </div>
                      `
                      : ''
                  }
                  ${
                    portal.requireDefeatedFinalBoss
                      ? `
                        <div class="confirm-row">
                          <span style="color:var(--text-muted);">Chefe Final (${snap.awakenedMode ? 'Nulívoro Heroico Nv.100' : 'Nulívoro'})</span>
                          <strong style="color:${finalBossMet ? '#4ade80' : '#f87171'};">
                            ${
                              finalBossMet
                                ? snap.awakenedMode
                                  ? '✔ Derrotado (🔥 Conquistador)'
                                  : '✔ Derrotado (★ Guardião)'
                                : snap.awakenedMode
                                  ? '✕ Derrote Nulívoro Heroico (Nv. 100) no Altar da Fratura'
                                  : '✕ Derrote Nulívoro no Altar da Fratura'
                            }
                          </strong>
                        </div>
                      `
                      : ''
                  }
                  ${
                    unlockGold > 0
                      ? `
                        <div class="confirm-row">
                          <span style="color:var(--text-muted);">Custo para Liberar Área${snap.awakenedMode ? ' (🔥 Heroico)' : ''}</span>
                          ${
                            alreadyUnlocked
                              ? `<strong style="color:#4ade80;">✔ Área já liberada (Grátis)</strong>`
                              : `<strong style="color:${goldMet ? '#4ade80' : '#f87171'};">
                                   ${goldMet ? '✔' : '✕'} 🪙 ${unlockGold.toLocaleString('pt-BR')} Ouro (Você: 🪙 ${snap.player.gold.toLocaleString('pt-BR')})
                                 </strong>`
                          }
                        </div>
                      `
                      : `
                        <div class="confirm-row">
                          <span style="color:var(--text-muted);">Custo de Viagem</span>
                          <strong style="color:#4ade80;">✔ Gratuito</strong>
                        </div>
                      `
                  }
                </div>
              `
              : ''
          }

          ${riftModePickerHtml}

          <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <button class="btn" id="btn-cancel-portal">Fechar</button>
            <button class="btn btn-primary" id="btn-travel-portal" ${canTravel ? '' : 'disabled'}>
              ${actionLabel}
            </button>
          </div>
        </div>
      </div>
    `;

    this.wireModalDismiss(slot);
    slot.querySelectorAll<HTMLButtonElement>('[data-pick-rift-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedRiftMode = btn.dataset.pickRiftMode as RiftMode;
        this.lastModalKey = '';
        this.updateModal(this.engine.getSnapshot());
      });
    });
    slot.querySelector('#btn-cancel-portal')?.addEventListener('click', () => this.engine.closeModal());
    slot.querySelector('#btn-travel-portal')?.addEventListener('click', () => {
      this.engine.travelThroughPortal(portal.id, isRiftEntry ? this.selectedRiftMode : undefined);
    });
  }

  private renderPauseModal(slot: Element): void {
    slot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="fantasy-card modal-window" style="width:min(420px,92vw);text-align:center;">
          <div class="modal-header">
            <h3>☰ Jogo Pausado</h3>
            <button class="btn btn-sm" id="btn-close-modal">✕</button>
          </div>

          <div class="menu-actions">
            <button class="btn btn-primary" id="btn-resume">▶ Continuar Jogando</button>
            <button class="btn" id="btn-save-now">💾 Salvar Personagem</button>
            <button class="btn" id="btn-switch-char">👥 Trocar de Personagem</button>
            <button class="btn btn-danger" id="btn-quit-menu">🚪 Sair da Conta</button>
          </div>

          <div class="controls-list">
            <div><span class="kbd">↑↓←→</span> ou <strong>Clique</strong>: Mover / Selecionar alvo</div>
            <div><span class="kbd">W</span> <span class="kbd">A</span> <span class="kbd">S</span> <span class="kbd">D</span> (ou <span class="kbd">1-4</span>): Magias &nbsp;•&nbsp; <span class="kbd">ESPAÇO</span>: Alvo / Loot</div>
            <div><span class="kbd">Q</span> / <span class="kbd">E</span>: Poções • <span class="kbd">I</span> Bolsa • <span class="kbd">C</span> Ficha • <span class="kbd">L</span> Missões • <span class="kbd">B</span> Bestiário</div>
          </div>
        </div>
      </div>
    `;

    this.wireModalDismiss(slot);
    slot.querySelector('#btn-resume')?.addEventListener('click', () => this.engine.closeModal());
    slot.querySelector('#btn-save-now')?.addEventListener('click', () => {
      this.engine.saveGame(true);
      this.engine.closeModal();
    });
    slot.querySelector('#btn-switch-char')?.addEventListener('click', () => {
      if (this.latestSnap) this.engine.saveGame(false);
      this.showLobby();
    });
    slot.querySelector('#btn-quit-menu')?.addEventListener('click', () => {
      if (this.latestSnap) this.engine.saveGame(false);
      logoutSession();
      this.showAuth();
    });
  }

  private wireModalDismiss(slot: Element): void {
    slot.querySelector('#btn-close-modal')?.addEventListener('click', () => this.engine.closeModal());
    slot.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'modal-backdrop') {
        this.engine.closeModal();
      }
    });
  }
}

function buildFloatingWowTooltipCard(
  item: ItemDef,
  source: 'equip' | 'bag' | 'shop',
  playerLevel: number,
  playerClassId: ClassId,
  compareAgainst: ItemDef | null,
  isEquippedCompareCard = false
): string {
  const categoryLabels: Record<ItemDef['category'], string> = {
    consumable: 'Consumível',
    weapon: 'Arma',
    armor: 'Peitoral',
    helm: 'Cabeça',
    boots: 'Botas',
    cloak: 'Capa',
    accessory: 'Acessório',
  };
  const rarityLabels: Record<ItemDef['rarity'], string> = {
    common: 'Comum',
    uncommon: 'Incomum',
    rare: 'Raro',
    epic: 'Épico',
    legendary: 'Lendário',
  };

  const statLines: string[] = [];
  const pushSignedStat = (val: number | undefined, label: string, fmt?: (abs: number) => string): void => {
    if (!val) return;
    const absText = fmt ? fmt(Math.abs(val)) : String(Math.abs(val));
    if (val > 0) {
      statLines.push(`+${absText} ${label}`);
      return;
    }
    statLines.push(`<span style="color:#f87171;">-${absText} ${label}</span>`);
  };
  pushSignedStat(item.stats.atk, 'ATK');
  pushSignedStat(item.stats.matk, 'MATK');
  pushSignedStat(item.stats.def, 'DEF');
  pushSignedStat(item.stats.maxHp, 'HP Máx');
  pushSignedStat(item.stats.maxMp, 'MP Máx');
  pushSignedStat(item.stats.critChance, 'Crítico', (abs) => `${Math.round(abs * 100)}%`);
  pushSignedStat(item.stats.speed, 'Velocidade', (abs) => abs.toFixed(2));
  if (item.stats.healHp) statLines.push(`Uso: Restaura ${item.stats.healHp} HP`);
  if (item.stats.restoreMp) statLines.push(`Uso: Restaura ${item.stats.restoreMp} MP`);

  const reqLevel = item.requiredLevel ?? 1;
  const reqMet = playerLevel >= reqLevel;
  const classAllowed = !item.allowedClasses || item.allowedClasses.includes(playerClassId);
  const classNames = item.allowedClasses
    ? item.allowedClasses.map((id) => CLASSES[id].name).join(', ')
    : null;

  const badgeHtml = isEquippedCompareCard
    ? `<div class="wow-tt-badge equipped">Equipado Atualmente</div>`
    : compareAgainst
      ? `<div class="wow-tt-badge bag">${source === 'shop' ? 'Na Loja' : 'Na Mochila (Desequipado)'}</div>`
      : '';

  const hint = isEquippedCompareCard
    ? 'Slot atual'
    : source === 'shop'
      ? 'Clique no preço para comprar'
      : source === 'equip'
        ? 'Clique dir. / duplo: Desequipar'
        : item.category === 'consumable'
          ? 'Clique dir. / duplo: Usar'
          : 'Clique dir. / duplo: Equipar';

  const heroicSetLabels: Record<NonNullable<ItemDef['heroicSet']>, string> = {
    forest: '🌿 Set Heroico: Guardião de Cervórion',
    fire: '🔥 Set Heroico: Chama de Pirofênix',
    water: '💧 Set Heroico: Profundezas de Leviacral',
    ice: '❄️ Set Heroico: Bastião de Crioursa',
    air: '🌪️ Set Heroico: Tempestade de Zefírion',
    nulivoro: '⚡ Relíquia Heroica: Eco de Nulívoro (Nv. 100)',
  };

  return `
    <div class="wow-tt-card ${isEquippedCompareCard ? 'equipped-compare' : ''}">
      ${badgeHtml}
      <div class="wow-tt-name item-rarity-${item.rarity}" style="display:flex;align-items:center;gap:7px;">
        ${renderItemIconHtml(item, 28)}
        <span>${item.name}</span>
      </div>
      <div class="wow-tt-meta">
        <span class="item-rarity-${item.rarity}">${rarityLabels[item.rarity]}</span>
        <span>${categoryLabels[item.category]}</span>
      </div>
      ${
        item.heroicSet
          ? `<div style="font-size:0.68rem;font-weight:700;color:#fdba74;margin-top:2px;">${heroicSetLabels[item.heroicSet]}</div>`
          : ''
      }
      ${item.itemLevel ? `<div class="wow-tt-ilvl">Nível do Item ${item.itemLevel}</div>` : ''}
      ${
        statLines.length > 0
          ? `<div class="wow-tt-stats">${statLines.map((s) => `<div>${s}</div>`).join('')}</div>`
          : ''
      }
      <div class="wow-tt-desc">"${item.description}"</div>
      <div class="wow-tt-req ${reqMet ? 'met' : 'unmet'}">Requer Nível ${reqLevel}</div>
      ${
        classNames
          ? `<div class="wow-tt-req ${classAllowed ? 'met' : 'unmet'}">Classe: ${classNames}</div>`
          : ''
      }
      <div style="font-size:0.68rem;color:var(--text-muted);">
        ${item.stackable ? `Empilhável até ${MAX_ITEM_STACK}× por slot` : 'Equipamento único (1 por slot)'}
      </div>
      <div class="wow-tt-footer">
        <span>${hint}</span>
        <span style="color:#fbbf24;font-weight:700;">🪙 ${item.value}</span>
      </div>
    </div>
  `;
}

function renderItemIconHtml(item: ItemDef, sizePx = 32): string {
  if (!item.spriteUrl) return item.icon;
  return `<img src="${item.spriteUrl}" alt="${escapeHtml(item.name)}" width="${sizePx}" height="${sizePx}" style="width:${sizePx}px;height:${sizePx}px;image-rendering:pixelated;object-fit:contain;display:inline-block;flex-shrink:0;pointer-events:none;" />`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
