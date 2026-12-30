import type {
  AccountRecord,
  AuthProvider,
  CampaignRunRecord,
  CharacterRecord,
  SaveData,
} from '../types/game';
import {
  cloudDeleteCharacter,
  cloudInsertCampaignRun,
  cloudLogout,
  cloudUpsertCharacter,
  scheduleCloudCharacterSave,
} from './cloud';
import { clearSave as clearLegacySave, loadSave as loadLegacySave } from './storage';

const ACCOUNTS_KEY = 'aethelgard_accounts_v2';
const SESSION_KEY = 'aethelgard_session_v2';
export const MAX_CHARACTERS_PER_ACCOUNT = 5;

export interface AuthResult {
  ok: boolean;
  account?: AccountRecord;
  error?: string;
}

function readAccounts(): AccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AccountRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: AccountRecord[]): boolean {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`aethelgard:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-secure contexts
  let h = 2166136261;
  for (let i = 0; i < password.length; i++) {
    h ^= password.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getActiveSessionAccount(): AccountRecord | null {
  try {
    const accountId = localStorage.getItem(SESSION_KEY);
    if (!accountId) return null;
    return readAccounts().find((a) => a.id === accountId) ?? null;
  } catch {
    return null;
  }
}

export function setActiveSession(accountId: string): void {
  try {
    localStorage.setItem(SESSION_KEY, accountId);
  } catch {
    // Ignore storage quota errors
  }
}

export function logoutSession(): void {
  const active = getActiveSessionAccount();
  if (active?.isCloud) {
    void cloudLogout();
  }
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function upsertSyncedCloudAccount(cloudAccount: AccountRecord): AccountRecord {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === cloudAccount.id);
  const synced: AccountRecord = { ...cloudAccount, isCloud: true };
  if (idx >= 0) {
    accounts[idx] = synced;
  } else {
    accounts.push(synced);
  }
  writeAccounts(accounts);
  setActiveSession(synced.id);
  return synced;
}

export function getOfflineImportableCharacters(cloudAccountId: string): CharacterRecord[] {
  const accounts = readAccounts();
  const cloudAcc = accounts.find((a) => a.id === cloudAccountId);
  if (!cloudAcc || !cloudAcc.isCloud) return [];
  const existingIds = new Set(cloudAcc.characters.map((c) => c.characterId));
  const candidates: CharacterRecord[] = [];
  for (const acc of accounts) {
    if (acc.isCloud || acc.id === cloudAccountId) continue;
    for (const ch of acc.characters) {
      if (!existingIds.has(ch.characterId)) {
        candidates.push(ch);
      }
    }
  }
  return candidates;
}

export async function importOfflineCharactersToCloud(cloudAccountId: string): Promise<number> {
  const accounts = readAccounts();
  const cloudAcc = accounts.find((a) => a.id === cloudAccountId);
  if (!cloudAcc || !cloudAcc.isCloud) return 0;

  const candidates = getOfflineImportableCharacters(cloudAccountId);
  if (candidates.length === 0) return 0;

  let imported = 0;
  for (const ch of candidates) {
    if (cloudAcc.characters.length >= MAX_CHARACTERS_PER_ACCOUNT) break;
    const migrated: CharacterRecord = {
      ...ch,
      accountId: cloudAccountId,
    };
    cloudAcc.characters.push(migrated);
    await cloudUpsertCharacter(cloudAccountId, cloudAcc.displayName, migrated);
    imported += 1;
  }

  // Also migrate any offline campaign speedruns that belong to imported characters
  const importedCharIds = new Set(cloudAcc.characters.map((c) => c.characterId));
  const existingRunIds = new Set((cloudAcc.campaignRecords ?? []).map((r) => r.id));
  const nextRuns = [...(cloudAcc.campaignRecords ?? [])];
  for (const acc of accounts) {
    if (acc.isCloud || !acc.campaignRecords) continue;
    for (const run of acc.campaignRecords) {
      if (!importedCharIds.has(run.characterId) || existingRunIds.has(run.id)) continue;
      const migratedRun: CampaignRunRecord = { ...run, accountId: cloudAccountId };
      nextRuns.push(migratedRun);
      existingRunIds.add(run.id);
      await cloudInsertCampaignRun(cloudAccountId, cloudAcc.displayName, migratedRun);
    }
  }
  cloudAcc.campaignRecords = nextRuns
    .sort((a, b) => a.totalSeconds - b.totalSeconds || a.completedAt.localeCompare(b.completedAt))
    .slice(0, 30);

  writeAccounts(accounts);
  return imported;
}

export async function registerEmailAccount(
  emailRaw: string,
  password: string,
  displayNameRaw?: string
): Promise<AuthResult> {
  const email = normalizeEmail(emailRaw);
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Digite um e-mail válido.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'A senha precisa ter pelo menos 4 caracteres.' };
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: 'Já existe uma conta cadastrada com este e-mail.' };
  }

  const passwordHash = await hashPassword(password);
  const account: AccountRecord = {
    id: makeId('acc'),
    email,
    displayName: displayNameRaw?.trim() || email.split('@')[0],
    provider: 'email',
    passwordHash,
    createdAt: new Date().toISOString(),
    characters: [],
  };

  accounts.push(account);
  writeAccounts(accounts);
  setActiveSession(account.id);
  return { ok: true, account };
}

export async function loginEmailAccount(emailRaw: string, password: string): Promise<AuthResult> {
  const email = normalizeEmail(emailRaw);
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Digite um e-mail válido.' };
  }
  if (!password) {
    return { ok: false, error: 'Digite sua senha.' };
  }

  const accounts = readAccounts();
  const account = accounts.find((a) => a.email === email);
  if (!account) {
    return { ok: false, error: 'Conta não encontrada. Crie uma conta ou verifique o e-mail.' };
  }
  if (account.provider !== 'email') {
    const providerName = account.provider === 'google' ? 'Google' : 'Apple';
    return { ok: false, error: `Esta conta usa login via ${providerName}. Clique em "Continuar com ${providerName}".` };
  }

  const hash = await hashPassword(password);
  if (account.passwordHash !== hash) {
    return { ok: false, error: 'Senha incorreta.' };
  }

  setActiveSession(account.id);
  return { ok: true, account };
}

export function loginOrCreateOAuthAccount(
  provider: Exclude<AuthProvider, 'email'>,
  emailRaw: string,
  displayNameRaw?: string
): AuthResult {
  const email = normalizeEmail(emailRaw);
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Digite um e-mail válido para autenticar.' };
  }

  const accounts = readAccounts();
  const existing = accounts.find((a) => a.email === email);
  if (existing) {
    if (existing.provider !== provider) {
      const existingLabel =
        existing.provider === 'email' ? 'E-mail e Senha' : existing.provider === 'google' ? 'Google' : 'Apple';
      return {
        ok: false,
        error: `Este e-mail já está vinculado a uma conta ${existingLabel}. Entre usando esse método.`,
      };
    }
    setActiveSession(existing.id);
    return { ok: true, account: existing };
  }

  const account: AccountRecord = {
    id: makeId('acc'),
    email,
    displayName: displayNameRaw?.trim() || email.split('@')[0],
    provider,
    createdAt: new Date().toISOString(),
    characters: [],
  };

  accounts.push(account);
  writeAccounts(accounts);
  setActiveSession(account.id);
  return { ok: true, account };
}

export function getAccountById(accountId: string): AccountRecord | null {
  return readAccounts().find((a) => a.id === accountId) ?? null;
}

export function saveCharacterForAccount(
  accountId: string,
  characterId: string,
  data: SaveData,
  immediateCloudSync = false
): CharacterRecord | null {
  const accounts = readAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const existingIdx = account.characters.findIndex((c) => c.characterId === characterId);
  if (existingIdx >= 0) {
    const updated: CharacterRecord = {
      ...data,
      characterId,
      accountId,
      createdAt: account.characters[existingIdx].createdAt,
    };
    account.characters[existingIdx] = updated;
    writeAccounts(accounts);
    if (account.isCloud) {
      scheduleCloudCharacterSave(account.id, account.displayName, updated, immediateCloudSync);
    }
    return updated;
  }

  if (account.characters.length >= MAX_CHARACTERS_PER_ACCOUNT) {
    return null;
  }

  const created: CharacterRecord = {
    ...data,
    characterId,
    accountId,
    createdAt: new Date().toISOString(),
  };
  account.characters.push(created);
  writeAccounts(accounts);
  if (account.isCloud) {
    scheduleCloudCharacterSave(account.id, account.displayName, created, true);
  }
  return created;
}

export function deleteCharacterFromAccount(accountId: string, characterId: string): AccountRecord | null {
  const accounts = readAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;
  account.characters = account.characters.filter((c) => c.characterId !== characterId);
  writeAccounts(accounts);
  if (account.isCloud) {
    void cloudDeleteCharacter(account.id, characterId);
  }
  return account;
}

export function createNewCharacterId(): string {
  return makeId('char');
}

export function setCharacterHeroicMode(
  accountId: string,
  characterId: string,
  enabled: boolean
): CharacterRecord | null {
  const account = getAccountById(accountId);
  const existing = account?.characters.find((c) => c.characterId === characterId);
  if (!account || !existing) return null;
  if (enabled && !existing.defeatedFinalBoss) return null;

  const { characterId: _cid, accountId: _aid, createdAt: _created, ...saveData } = existing;
  return saveCharacterForAccount(
    accountId,
    characterId,
    {
      ...saveData,
      awakenedMode: enabled,
      savedAt: new Date().toISOString(),
    },
    true
  );
}

export function getLegacyImportableSave(): SaveData | null {
  return loadLegacySave();
}

export function getAccountTopCampaignRuns(accountId: string, limit = 5): CampaignRunRecord[] {
  const account = getAccountById(accountId);
  if (!account || !Array.isArray(account.campaignRecords)) return [];
  return [...account.campaignRecords]
    .sort((a, b) => a.totalSeconds - b.totalSeconds || a.completedAt.localeCompare(b.completedAt))
    .slice(0, limit);
}

export function recordAccountCampaignRun(
  accountId: string,
  run: Omit<CampaignRunRecord, 'id' | 'accountId'>
): { record: CampaignRunRecord; rank: number; top5: CampaignRunRecord[] } | null {
  const accounts = readAccounts();
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const record: CampaignRunRecord = {
    ...run,
    id: makeId('run'),
    accountId,
  };
  const nextList = [...(account.campaignRecords ?? []), record].sort(
    (a, b) => a.totalSeconds - b.totalSeconds || a.completedAt.localeCompare(b.completedAt)
  );
  // Keep up to 30 historical runs per account and sync to global leaderboard when cloud-enabled
  account.campaignRecords = nextList.slice(0, 30);
  writeAccounts(accounts);
  if (account.isCloud) {
    void cloudInsertCampaignRun(account.id, account.displayName, record);
  }

  const rank = account.campaignRecords.findIndex((r) => r.id === record.id) + 1;
  return {
    record,
    rank: rank > 0 ? rank : nextList.length,
    top5: account.campaignRecords.slice(0, 5),
  };
}

export function importLegacySaveToAccount(accountId: string): CharacterRecord | null {
  const legacy = loadLegacySave();
  if (!legacy) return null;

  const account = getAccountById(accountId);
  if (!account || account.characters.length >= MAX_CHARACTERS_PER_ACCOUNT) return null;

  const charId = createNewCharacterId();
  const saved = saveCharacterForAccount(accountId, charId, legacy);
  if (saved) {
    clearLegacySave();
  }
  return saved;
}
