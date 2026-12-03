/**
 * PWNED! Bug Bounty Chaos — Firebase Realtime Database Multiplayer, Chat & Telemetry Sync
 * Substitui Supabase sem pausa por inatividade (Plano Spark gratuito).
 * - Salas Online (Broadcast + Presence com onDisconnect nativo)
 * - Chat em tempo real por sala (rooms/{code}/chat)
 * - Telemetria/Logs de Playtest (match_logs/{matchId}) com fila offline em localStorage
 * - Fallback transparente via BroadcastChannel para testes locais offline
 */
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getDatabase,
  Database,
  ref,
  set,
  push,
  get,
  remove,
  onValue,
  onChildAdded,
  onDisconnect,
  query,
  orderByChild,
  limitToLast,
  Unsubscribe
} from 'firebase/database';

export interface RoomMessage {
  roomCode: string;
  senderId: string;
  senderName?: string;
  actionType: string;
  payload: any;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  roomCode: string;
  senderId: string;
  senderName: string;
  senderColor?: string;
  text: string;
  timestamp: number;
}

export type RoomCallback = (msg: RoomMessage) => void;
export type ChatCallback = (messages: ChatMessage[]) => void;

const PENDING_LOGS_KEY = 'pwnd_pending_match_logs_v1';
const MAX_PENDING_LOGS = 10;

// Firebase RTDB não aceita valores `undefined` em nenhum nível do objeto
const stripUndefined = <T,>(obj: T): T => {
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return obj;
  }
};

class FirebaseSyncManager {
  private app: FirebaseApp | null = null;
  private db: Database | null = null;
  private fallbackChannel: BroadcastChannel | null = null;

  private roomCode: string | null = null;
  private playerId: string = 'player-1';
  private playerName: string = 'Jogador 1';
  private joinedAt: number = 0;

  private listeners: RoomCallback[] = [];
  private presenceUsers: Record<string, any> = {};
  private presenceListeners: ((presence: Record<string, any>) => void)[] = [];
  private chatMessages: ChatMessage[] = [];
  private chatListeners: ChatCallback[] = [];

  private seenEventKeys: Set<string> = new Set();
  private unsubEvents: Unsubscribe | null = null;
  private unsubPresence: Unsubscribe | null = null;
  private unsubChat: Unsubscribe | null = null;
  private myPresencePath: string | null = null;
  private isFlushingPending: boolean = false;

  constructor() {
    this.initClient();

    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        this.fallbackChannel = new BroadcastChannel('pwnd_v14_multiplayer_sync');
        this.fallbackChannel.onmessage = (e) => {
          if (!this.db && e.data) {
            if (e.data.__type === 'CHAT' && e.data.message) {
              this.appendLocalChat(e.data.message as ChatMessage);
            } else {
              this.handleIncoming(e.data as RoomMessage);
            }
          }
        };
      }

      // Tenta reenviar logs que falharam offline assim que a página abre ou a conexão retorna
      window.addEventListener('online', () => {
        this.flushPendingMatchLogs().catch(() => {});
      });
      setTimeout(() => {
        this.flushPendingMatchLogs().catch(() => {});
      }, 2500);
    }
  }

  public initClient() {
    const metaEnv = (import.meta as any).env || {};
    const firebaseConfig = {
      apiKey: metaEnv.VITE_FIREBASE_API_KEY || 'AIzaSyB8VYDw_Fog6hqi0ipEzauewbFjElsR-gk',
      authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || 'pwned-7431e.firebaseapp.com',
      databaseURL: metaEnv.VITE_FIREBASE_DATABASE_URL || 'https://pwned-7431e-default-rtdb.firebaseio.com',
      projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || 'pwned-7431e',
      storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || 'pwned-7431e.firebasestorage.app',
      messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '363904989813',
      appId: metaEnv.VITE_FIREBASE_APP_ID || '1:363904989813:web:ab34264e402d69581d963c'
    };

    try {
      const existing = getApps();
      this.app = existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
      this.db = getDatabase(this.app);
      console.log('[PWNED Firebase] Realtime Database conectado (pwned-7431e).');
    } catch (err) {
      console.error('[PWNED Firebase] Erro ao inicializar Firebase:', err);
      this.db = null;
    }
  }

  public isSupabaseConfigured(): boolean {
    return !!this.db;
  }

  public getRoomCode(): string | null {
    return this.roomCode;
  }

  public getPlayerId(): string {
    return this.playerId;
  }

  public getPresenceUsers(): string[] {
    return Object.keys(this.presenceUsers);
  }

  public onPresenceChange(cb: (presence: Record<string, any>) => void) {
    this.presenceListeners.push(cb);
    cb(this.presenceUsers);
    return () => {
      this.presenceListeners = this.presenceListeners.filter(l => l !== cb);
    };
  }

  public onChatMessages(cb: ChatCallback) {
    this.chatListeners.push(cb);
    cb(this.chatMessages);
    return () => {
      this.chatListeners = this.chatListeners.filter(l => l !== cb);
    };
  }

  private emitPresence(next: Record<string, any>) {
    this.presenceUsers = next;
    this.presenceListeners.forEach(cb => {
      try { cb(next); } catch (err) { console.error('[PWNED Firebase] Erro listener presença:', err); }
    });
  }

  private emitChat(next: ChatMessage[]) {
    this.chatMessages = next;
    this.chatListeners.forEach(cb => {
      try { cb(next); } catch (err) { console.error('[PWNED Firebase] Erro listener chat:', err); }
    });
  }

  private appendLocalChat(msg: ChatMessage) {
    if (this.roomCode && msg.roomCode !== this.roomCode) return;
    if (this.chatMessages.some(m => m.id === msg.id)) return;
    this.emitChat([...this.chatMessages.slice(-49), msg]);
  }

  private detachRoomListeners() {
    if (this.unsubEvents) {
      this.unsubEvents();
      this.unsubEvents = null;
    }
    if (this.unsubPresence) {
      this.unsubPresence();
      this.unsubPresence = null;
    }
    if (this.unsubChat) {
      this.unsubChat();
      this.unsubChat = null;
    }
    if (this.db && this.myPresencePath) {
      remove(ref(this.db, this.myPresencePath)).catch(() => {});
      this.myPresencePath = null;
    }
    this.seenEventKeys.clear();
  }

  public joinRoom(roomCode: string, playerId: string, playerName: string = 'Hacker') {
    const formattedCode = roomCode.toUpperCase().trim();

    // Se já estiver na mesma sala e mesmo assento, apenas atualiza o nome na presença se mudou
    if (this.roomCode === formattedCode && this.playerId === playerId && this.unsubEvents) {
      if (playerName && playerName !== this.playerName && this.db && this.myPresencePath) {
        this.playerName = playerName;
        set(ref(this.db, this.myPresencePath), stripUndefined({
          playerId: this.playerId,
          playerName: this.playerName,
          onlineAt: new Date().toISOString()
        })).catch(() => {});
      }
      return;
    }

    const isSameRoom = this.roomCode === formattedCode;
    this.detachRoomListeners();

    this.roomCode = formattedCode;
    this.playerId = playerId;
    this.playerName = playerName;
    this.joinedAt = Date.now();
    if (!isSameRoom) {
      this.emitChat([]);
    }

    if (!this.db) {
      console.log(`[PWNED Fallback] Conectado à sala ${this.roomCode} via BroadcastChannel local.`);
      return;
    }

    // 1. Presença em tempo real (com remoção automática na desconexão via onDisconnect)
    const presencePath = `rooms/${this.roomCode}/presence/${this.playerId}`;
    this.myPresencePath = presencePath;
    const myPresRef = ref(this.db, presencePath);
    const presenceData = stripUndefined({
      playerId: this.playerId,
      playerName: this.playerName,
      onlineAt: new Date().toISOString()
    });

    onDisconnect(myPresRef).remove().catch(() => {});
    set(myPresRef, presenceData).catch(err => {
      console.warn('[PWNED Firebase] Erro ao registrar presença:', err);
    });

    const roomPresRef = ref(this.db, `rooms/${this.roomCode}/presence`);
    this.unsubPresence = onValue(roomPresRef, (snapshot) => {
      const raw = snapshot.val() || {};
      // Mantém o formato { [playerId]: [{ playerId, playerName, onlineAt }] } compatível com MultiplayerLobbyModal
      const formatted: Record<string, any[]> = {};
      Object.entries(raw).forEach(([key, value]) => {
        if (value) formatted[key] = [value];
      });
      this.emitPresence(formatted);
    });

    // 2. Canal de Eventos / Broadcast da Sala (ignora histórico anterior à entrada)
    // payload trafega como string JSON (payloadJson) para o RTDB não remover arrays vazios ([]) nem nulls!
    const eventsQuery = query(ref(this.db, `rooms/${this.roomCode}/events`), limitToLast(25));
    this.unsubEvents = onChildAdded(eventsQuery, (snapshot) => {
      const key = snapshot.key;
      if (key && this.seenEventKeys.has(key)) return;
      if (key) {
        this.seenEventKeys.add(key);
        if (this.seenEventKeys.size > 200) {
          const first = this.seenEventKeys.values().next().value;
          if (first) this.seenEventKeys.delete(first);
        }
      }
      const rawMsg = snapshot.val() as (RoomMessage & { payloadJson?: string }) | null;
      if (!rawMsg || !rawMsg.actionType) return;
      // Ignora mensagens antigas gravadas antes de este cliente entrar na sala
      if (typeof rawMsg.timestamp === 'number' && rawMsg.timestamp < this.joinedAt - 1500) {
        return;
      }
      let parsedPayload = rawMsg.payload ?? {};
      if (typeof rawMsg.payloadJson === 'string') {
        try {
          parsedPayload = JSON.parse(rawMsg.payloadJson);
        } catch {
          parsedPayload = rawMsg.payload ?? {};
        }
      }
      this.handleIncoming({
        roomCode: rawMsg.roomCode,
        senderId: rawMsg.senderId,
        senderName: rawMsg.senderName,
        actionType: rawMsg.actionType,
        payload: parsedPayload,
        timestamp: rawMsg.timestamp
      });
    });

    // 3. Chat em tempo real da sala (últimas 50 mensagens)
    const chatQuery = query(ref(this.db, `rooms/${this.roomCode}/chat`), limitToLast(50));
    this.unsubChat = onValue(chatQuery, (snapshot) => {
      const raw = snapshot.val() || {};
      const list: ChatMessage[] = Object.entries(raw)
        .map(([id, val]: [string, any]) => ({
          id,
          roomCode: this.roomCode || '',
          senderId: String(val?.senderId || ''),
          senderName: String(val?.senderName || 'Jogador'),
          senderColor: val?.senderColor ? String(val.senderColor) : undefined,
          text: String(val?.text || ''),
          timestamp: Number(val?.timestamp) || 0
        }))
        .filter(m => m.text.length > 0)
        .sort((a, b) => a.timestamp - b.timestamp);
      this.emitChat(list);
    });
  }

  public leaveRoom() {
    this.detachRoomListeners();
    this.roomCode = null;
    this.emitPresence({});
    this.emitChat([]);
  }

  public async broadcastAsync(actionType: string, payload: any): Promise<void> {
    if (!this.roomCode) return;

    const message: RoomMessage = stripUndefined({
      roomCode: this.roomCode,
      senderId: this.playerId,
      senderName: this.playerName,
      actionType,
      payload: payload ?? {},
      timestamp: Date.now()
    });

    // Fallback local para abas offline
    if (this.fallbackChannel) {
      try {
        this.fallbackChannel.postMessage(message);
      } catch {}
    }

    if (this.db) {
      const currentRoom = this.roomCode;
      try {
        const eventsRef = ref(this.db, `rooms/${currentRoom}/events`);
        // Serializa payload como string JSON para preservar 100% de arrays vazios ([]) e nulls no Firebase RTDB
        const wireEnvelope = stripUndefined({
          roomCode: message.roomCode,
          senderId: message.senderId,
          senderName: message.senderName,
          actionType: message.actionType,
          payloadJson: JSON.stringify(message.payload ?? {}),
          timestamp: message.timestamp
        });
        await push(eventsRef, wireEnvelope);

        // Quando o Host encerra a sala, limpa os dados temporários da sala após propagar ROOM_CLOSED
        if (actionType === 'ROOM_CLOSED') {
          setTimeout(() => {
            if (this.db) {
              remove(ref(this.db, `rooms/${currentRoom}`)).catch(() => {});
            }
          }, 1200);
        }
      } catch (err) {
        console.warn('[PWNED Firebase] Falha ao enviar broadcast:', err);
      }
    }
  }

  public broadcast(actionType: string, payload: any) {
    this.broadcastAsync(actionType, payload).catch(() => {});
  }

  public async sendChatMessage(
    text: string,
    senderName?: string,
    senderColor?: string
  ): Promise<boolean> {
    if (!this.roomCode) return false;
    const cleanText = text.trim().slice(0, 200);
    if (!cleanText) return false;

    const now = Date.now();
    const resolvedName = (senderName || this.playerName || this.playerId).trim();
    const msgPayload = stripUndefined({
      roomCode: this.roomCode,
      senderId: this.playerId,
      senderName: resolvedName,
      senderColor: senderColor || '#16A34A',
      text: cleanText,
      timestamp: now
    });

    if (!this.db) {
      const localMsg: ChatMessage = {
        id: `local-${now}-${Math.random().toString(36).slice(2, 6)}`,
        ...msgPayload
      };
      this.appendLocalChat(localMsg);
      if (this.fallbackChannel) {
        try {
          this.fallbackChannel.postMessage({ __type: 'CHAT', message: localMsg });
        } catch {}
      }
      return true;
    }

    try {
      const chatRef = ref(this.db, `rooms/${this.roomCode}/chat`);
      await push(chatRef, msgPayload);
      return true;
    } catch (err) {
      console.warn('[PWNED Firebase] Erro ao enviar mensagem de chat:', err);
      return false;
    }
  }

  public subscribe(callback: RoomCallback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  // ── Fila offline em localStorage para nunca perder telemetria de playtest ──
  private queuePendingLog(docId: string, row: Record<string, any>) {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(PENDING_LOGS_KEY);
      const list: { docId: string; row: Record<string, any> }[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter(item => item && item.docId !== docId);
      filtered.push({ docId, row });
      const capped = filtered.slice(-MAX_PENDING_LOGS);
      localStorage.setItem(PENDING_LOGS_KEY, JSON.stringify(capped));
    } catch {}
  }

  private removePendingLog(docId: string) {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(PENDING_LOGS_KEY);
      if (!raw) return;
      const list: { docId: string; row: Record<string, any> }[] = JSON.parse(raw);
      const next = list.filter(item => item && item.docId !== docId);
      if (next.length === 0) localStorage.removeItem(PENDING_LOGS_KEY);
      else localStorage.setItem(PENDING_LOGS_KEY, JSON.stringify(next));
    } catch {}
  }

  public async flushPendingMatchLogs(): Promise<number> {
    if (!this.db || this.isFlushingPending || typeof window === 'undefined') return 0;
    this.isFlushingPending = true;
    let flushed = 0;
    try {
      const raw = localStorage.getItem(PENDING_LOGS_KEY);
      if (!raw) return 0;
      const list: { docId: string; row: Record<string, any> }[] = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return 0;

      const remaining: { docId: string; row: Record<string, any> }[] = [];
      for (const item of list) {
        if (!item?.docId || !item?.row) continue;
        try {
          await set(ref(this.db, `match_logs/${item.docId}`), stripUndefined(item.row));
          flushed++;
        } catch {
          remaining.push(item);
        }
      }
      if (remaining.length === 0) localStorage.removeItem(PENDING_LOGS_KEY);
      else localStorage.setItem(PENDING_LOGS_KEY, JSON.stringify(remaining));
      if (flushed > 0) {
        console.log(`[PWNED Firebase] ${flushed} log(s) pendente(s) reenviado(s) da fila offline!`);
      }
    } catch {} finally {
      this.isFlushingPending = false;
    }
    return flushed;
  }

  public async saveMatchLog(payload: {
    matchId?: string;
    isCheckpoint?: boolean;
    roomCode?: string | null;
    gameMode?: string;
    playerCount: number;
    round: number;
    winner?: string | null;
    metrics?: any;
    auditLogs: any[];
    markdownReport?: string;
  }): Promise<{ success: boolean; error?: any; data?: any }> {
    const sanitizedLogs = (payload.auditLogs || []).map(entry => ({
      id: String(entry.id || ''),
      timestamp: String(entry.timestamp || ''),
      round: Number(entry.round) || 1,
      playerId: entry.playerId ? String(entry.playerId) : null,
      playerName: entry.playerName ? String(entry.playerName) : null,
      archetypeName: entry.archetypeName ? String(entry.archetypeName) : null,
      category: String(entry.category || 'TURN'),
      title: String(entry.title || ''),
      details: String(entry.details || ''),
      status: String(entry.status || 'EXECUTED')
    }));

    const docId = (payload.matchId || `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
      .replace(/[.#$\[\]\/]/g, '_');

    const row: Record<string, any> = stripUndefined({
      id: docId,
      room_code: payload.roomCode || 'SOLO_LOCAL',
      game_mode: payload.gameMode || 'hotseat',
      player_count: payload.playerCount,
      round: payload.round,
      winner: payload.winner || 'Em andamento',
      metrics: payload.metrics || {},
      audit_logs: sanitizedLogs,
      markdown_report: payload.markdownReport || '',
      created_at: new Date().toISOString()
    });

    if (!this.db) {
      this.queuePendingLog(docId, row);
      return { success: false, error: 'Firebase offline — log salvo na fila local para reenvio automático.' };
    }

    try {
      await set(ref(this.db, `match_logs/${docId}`), row);
      this.removePendingLog(docId);
      console.log(`[PWNED Firebase] Log gravado com sucesso (${sanitizedLogs.length} eventos, Rodada ${payload.round}, Vencedor: ${payload.winner || 'Em andamento'}).`);
      // Aproveita a conexão ativa para esvaziar qualquer pendência anterior
      this.flushPendingMatchLogs().catch(() => {});
      return { success: true, data: row };
    } catch (err: any) {
      console.warn('[PWNED Firebase] Falha ao gravar match_log (enfileirado localmente):', err);
      this.queuePendingLog(docId, row);
      return { success: false, error: err };
    }
  }

  public async getMatchLogs(limit: number = 25): Promise<{ data: any[] | null; error: any }> {
    if (!this.db) return { data: null, error: 'Firebase não conectado.' };
    try {
      await this.flushPendingMatchLogs().catch(() => {});
      const logsQuery = query(
        ref(this.db, 'match_logs'),
        orderByChild('created_at'),
        limitToLast(limit)
      );
      const snapshot = await get(logsQuery);
      const raw = snapshot.val();
      if (!raw) return { data: [], error: null };

      const list = Object.entries(raw)
        .map(([id, val]: [string, any]) => ({
          id,
          ...(val || {}),
          audit_logs: Array.isArray(val?.audit_logs) ? val.audit_logs : [],
          metrics: val?.metrics || {}
        }))
        .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

      return { data: list, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  }

  private handleIncoming(msg: RoomMessage) {
    if (!this.roomCode || msg.roomCode !== this.roomCode) return;
    if (msg.senderId === this.playerId) return; // ignora mensagens enviadas por si mesmo
    this.listeners.forEach(cb => {
      try {
        cb(msg);
      } catch (err) {
        console.error('[PWNED Room] Erro no listener de mensagem:', err);
      }
    });
  }
}

export const supabaseSync = new FirebaseSyncManager();
