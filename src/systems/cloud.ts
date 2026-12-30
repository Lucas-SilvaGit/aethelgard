import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  AccountRecord,
  AuthProvider,
  CampaignMode,
  CampaignRunRecord,
  CharacterRecord,
  ClassId,
  Gender,
  GlobalCampaignEntry,
  GlobalRiftEntry,
  RiftMode,
  SaveData,
} from '../types/game';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

let client: SupabaseClient | null = null;

export function isCloudConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isCloudConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export interface CloudAuthOutcome {
  ok: boolean;
  user?: User;
  needsEmailConfirmation?: boolean;
  error?: string;
}

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (lower.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar (verifique sua caixa de entrada).';
  if (lower.includes('user already registered')) return 'Já existe uma conta cadastrada com este e-mail.';
  if (lower.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (lower.includes('provider is not enabled')) return 'Login com Google ainda não está ativado no painel do Supabase.';
  if (lower.includes('rate limit')) return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  return message;
}

function detectUserProvider(user: User): AuthProvider {
  const p = user.app_metadata?.provider;
  if (p === 'google') return 'google';
  if (p === 'apple') return 'apple';
  return 'email';
}

function resolveUserDisplayName(user: User): string {
  const meta = user.user_metadata ?? {};
  const candidate =
    (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (user.email ? user.email.split('@')[0] : 'Aventureiro');
  return candidate.slice(0, 32);
}

export async function cloudGetCurrentUser(): Promise<User | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const { data, error } = await sb.auth.getSession();
    if (error || !data.session?.user) return null;
    return data.session.user;
  } catch {
    return null;
  }
}

export function cloudOnAuthStateChange(cb: (user: User | null) => void): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((_event, session) => {
    cb(session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function cloudRegisterEmail(
  emailRaw: string,
  password: string,
  displayNameRaw?: string
): Promise<CloudAuthOutcome> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Nuvem não configurada.' };

  const email = emailRaw.trim().toLowerCase();
  if (password.length < 6) {
    return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
  }

  const displayName = (displayNameRaw?.trim() || email.split('@')[0]).slice(0, 32);
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: window.location.origin,
    },
  });

  if (error) {
    return { ok: false, error: mapSupabaseAuthError(error.message) };
  }
  if (!data.user) {
    return { ok: false, error: 'Não foi possível criar a conta.' };
  }
  if (!data.session) {
    return { ok: true, user: data.user, needsEmailConfirmation: true };
  }
  return { ok: true, user: data.user };
}

export async function cloudLoginEmail(emailRaw: string, password: string): Promise<CloudAuthOutcome> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Nuvem não configurada.' };

  const email = emailRaw.trim().toLowerCase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    return { ok: false, error: mapSupabaseAuthError(error.message) };
  }
  if (!data.user) {
    return { ok: false, error: 'Erro ao autenticar conta.' };
  }
  return { ok: true, user: data.user };
}

export async function cloudLoginWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Nuvem não configurada.' };

  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) {
    return { ok: false, error: mapSupabaseAuthError(error.message) };
  }
  return { ok: true };
}

export async function cloudLogout(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  try {
    await flushPendingCloudSaves();
    await sb.auth.signOut();
  } catch {
    // Ignore network failures on sign-out
  }
}

export async function cloudFetchAccountBundle(user: User): Promise<AccountRecord> {
  const sb = getSupabaseClient();
  const fallbackName = resolveUserDisplayName(user);
  const baseAccount: AccountRecord = {
    id: user.id,
    email: user.email ?? '',
    displayName: fallbackName,
    provider: detectUserProvider(user),
    isCloud: true,
    createdAt: user.created_at ?? new Date().toISOString(),
    characters: [],
    campaignRecords: [],
  };

  if (!sb) return baseAccount;

  try {
    // Ensure profile exists for display name consistency
    const { data: profileRow } = await sb
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();

    if (profileRow?.display_name) {
      baseAccount.displayName = profileRow.display_name;
    } else {
      await sb.from('profiles').upsert({
        id: user.id,
        display_name: fallbackName,
        updated_at: new Date().toISOString(),
      });
    }

    const [charsRes, runsRes] = await Promise.all([
      sb
        .from('characters')
        .select('id, save_data, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(5),
      sb
        .from('campaign_runs')
        .select('id, character_id, character_name, class_id, gender, level, mode, total_seconds, core_splits, quest_splits, completed_at')
        .eq('user_id', user.id)
        .order('total_seconds', { ascending: true })
        .limit(30),
    ]);

    if (Array.isArray(charsRes.data)) {
      baseAccount.characters = charsRes.data
        .filter((row) => row.save_data && typeof row.save_data === 'object')
        .map((row) => {
          const save = row.save_data as SaveData;
          return {
            ...save,
            characterId: row.id,
            accountId: user.id,
            createdAt: row.created_at ?? save.savedAt ?? new Date().toISOString(),
          };
        });
    }

    if (Array.isArray(runsRes.data)) {
      baseAccount.campaignRecords = runsRes.data.map((row) => ({
        id: row.id,
        accountId: user.id,
        characterId: row.character_id,
        characterName: row.character_name,
        classId: row.class_id as ClassId,
        gender: row.gender as Gender,
        level: row.level,
        mode: row.mode as CampaignMode,
        totalSeconds: row.total_seconds,
        coreSplits: (row.core_splits ?? {}) as CampaignRunRecord['coreSplits'],
        questSplits: (row.quest_splits ?? {}) as CampaignRunRecord['questSplits'],
        completedAt: row.completed_at,
      }));
    }
  } catch {
    // Gracefully fall back to empty/cached bundle if schema is not yet initialized
  }

  return baseAccount;
}

const pendingSaveTimers = new Map<string, number>();
const pendingSavePayloads = new Map<string, { userId: string; playerName: string; char: CharacterRecord }>();

export async function flushPendingCloudSaves(): Promise<void> {
  const entries = Array.from(pendingSavePayloads.entries());
  if (entries.length === 0) return;

  for (const [charId] of entries) {
    const timer = pendingSaveTimers.get(charId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      pendingSaveTimers.delete(charId);
    }
    pendingSavePayloads.delete(charId);
  }

  await Promise.all(
    entries.map(([, payload]) => cloudUpsertCharacter(payload.userId, payload.playerName, payload.char))
  );
}

export async function cloudUpsertCharacter(
  userId: string,
  playerName: string,
  char: CharacterRecord
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;

  const { characterId, accountId: _acc, createdAt, ...saveOnly } = char;
  const nowIso = new Date().toISOString();

  try {
    const { error } = await sb.from('characters').upsert({
      id: characterId,
      user_id: userId,
      name: char.player.name,
      class_id: char.player.classId,
      level: char.player.level,
      map_id: char.mapId,
      defeated_final_boss: Boolean(char.defeatedFinalBoss),
      best_rift_floor: Math.max(0, char.bestRiftFloor ?? 0),
      best_highlander_floor: Math.max(0, char.bestHighlanderFloor ?? 0),
      save_data: saveOnly,
      created_at: createdAt || nowIso,
      updated_at: nowIso,
    });
    if (error) return false;

    const timedFloor = Math.max(0, char.bestRiftFloor ?? 0);
    if (timedFloor > 0) {
      await sb.from('rift_records').upsert({
        character_id: characterId,
        mode: 'timed',
        user_id: userId,
        player_name: playerName,
        character_name: char.player.name,
        class_id: char.player.classId,
        level: char.player.level,
        best_floor: timedFloor,
        updated_at: nowIso,
      });
    }

    const highlanderFloor = Math.max(0, char.bestHighlanderFloor ?? 0);
    if (highlanderFloor > 0) {
      await sb.from('rift_records').upsert({
        character_id: characterId,
        mode: 'highlander',
        user_id: userId,
        player_name: playerName,
        character_name: char.player.name,
        class_id: char.player.classId,
        level: char.player.level,
        best_floor: highlanderFloor,
        updated_at: nowIso,
      });
    }

    return true;
  } catch {
    return false;
  }
}

export function scheduleCloudCharacterSave(
  userId: string,
  playerName: string,
  char: CharacterRecord,
  immediate = false
): void {
  if (!isCloudConfigured()) return;

  const existing = pendingSaveTimers.get(char.characterId);
  if (existing !== undefined) {
    window.clearTimeout(existing);
    pendingSaveTimers.delete(char.characterId);
  }

  if (immediate) {
    pendingSavePayloads.delete(char.characterId);
    void cloudUpsertCharacter(userId, playerName, char);
    return;
  }

  pendingSavePayloads.set(char.characterId, { userId, playerName, char });
  const timer = window.setTimeout(() => {
    pendingSaveTimers.delete(char.characterId);
    pendingSavePayloads.delete(char.characterId);
    void cloudUpsertCharacter(userId, playerName, char);
  }, 4000);
  pendingSaveTimers.set(char.characterId, timer);
}

export async function cloudDeleteCharacter(userId: string, characterId: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  try {
    const existing = pendingSaveTimers.get(characterId);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      pendingSaveTimers.delete(characterId);
    }
    pendingSavePayloads.delete(characterId);
    await sb.from('rift_records').delete().eq('user_id', userId).eq('character_id', characterId);
    const { error } = await sb.from('characters').delete().eq('user_id', userId).eq('id', characterId);
    return !error;
  } catch {
    return false;
  }
}

export async function cloudInsertCampaignRun(
  userId: string,
  playerName: string,
  run: CampaignRunRecord
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  try {
    const { error } = await sb.from('campaign_runs').upsert({
      id: run.id,
      user_id: userId,
      player_name: playerName,
      character_id: run.characterId,
      character_name: run.characterName,
      class_id: run.classId,
      gender: run.gender,
      level: run.level,
      mode: run.mode,
      total_seconds: Math.max(1, Math.round(run.totalSeconds)),
      core_splits: run.coreSplits ?? {},
      quest_splits: run.questSplits ?? {},
      completed_at: run.completedAt,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function cloudFetchGlobalCampaignLeaderboard(
  mode: CampaignMode,
  limit = 20
): Promise<{ ok: boolean; entries: GlobalCampaignEntry[]; error?: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, entries: [], error: 'Ranking global indisponível no modo offline.' };
  try {
    const { data, error } = await sb
      .from('campaign_runs')
      .select('id, user_id, player_name, character_id, character_name, class_id, gender, level, mode, total_seconds, completed_at')
      .eq('mode', mode)
      .order('total_seconds', { ascending: true })
      .order('completed_at', { ascending: true })
      .limit(limit);

    if (error) {
      return { ok: false, entries: [], error: 'Banco ainda não inicializado (execute o SQL no Supabase).' };
    }
    const entries: GlobalCampaignEntry[] = (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      playerName: row.player_name,
      characterId: row.character_id,
      characterName: row.character_name,
      classId: row.class_id as ClassId,
      gender: row.gender as Gender,
      level: row.level,
      mode: row.mode as CampaignMode,
      totalSeconds: row.total_seconds,
      completedAt: row.completed_at,
    }));
    return { ok: true, entries };
  } catch {
    return { ok: false, entries: [], error: 'Não foi possível conectar ao ranking global.' };
  }
}

export async function cloudFetchGlobalRiftLeaderboard(
  mode: RiftMode,
  limit = 20
): Promise<{ ok: boolean; entries: GlobalRiftEntry[]; error?: string }> {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, entries: [], error: 'Ranking global indisponível no modo offline.' };
  try {
    const { data, error } = await sb
      .from('rift_records')
      .select('character_id, user_id, player_name, character_name, class_id, level, mode, best_floor, updated_at')
      .eq('mode', mode)
      .order('best_floor', { ascending: false })
      .order('updated_at', { ascending: true })
      .limit(limit);

    if (error) {
      return { ok: false, entries: [], error: 'Banco ainda não inicializado (execute o SQL no Supabase).' };
    }
    const entries: GlobalRiftEntry[] = (data ?? []).map((row) => ({
      characterId: row.character_id,
      userId: row.user_id,
      playerName: row.player_name,
      characterName: row.character_name,
      classId: row.class_id as ClassId,
      level: row.level,
      mode: row.mode as RiftMode,
      bestFloor: row.best_floor,
      updatedAt: row.updated_at,
    }));
    return { ok: true, entries };
  } catch {
    return { ok: false, entries: [], error: 'Não foi possível conectar ao ranking global.' };
  }
}
