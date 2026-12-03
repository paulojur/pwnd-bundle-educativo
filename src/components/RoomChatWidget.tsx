import React, { useState, useEffect, useRef } from 'react';
import { useBoardGame } from '../context/BoardGameContext';
import { useLanguage } from '../i18n/LanguageContext';
import { supabaseSync, ChatMessage } from '../utils/supabaseSync';
import { useIsMobile } from '../utils/useIsMobile';
import { soundFx } from '../utils/audio';
import { MessageSquare, Send, X } from 'lucide-react';

export const RoomChatWidget: React.FC = () => {
  const { gameMode, roomCode, myRole, currentPlayer } = useBoardGame();
  const { language } = useLanguage();
  const isMobile = useIsMobile(820);

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const isOpenRef = useRef<boolean>(false);
  const lastSeenTimestampRef = useRef<number>(Date.now());
  const initializedRef = useRef<boolean>(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      setUnreadCount(0);
      lastSeenTimestampRef.current = Date.now();
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 60);
    }
  }, [isOpen]);

  useEffect(() => {
    initializedRef.current = false;
    lastSeenTimestampRef.current = Date.now();
    setUnreadCount(0);

    if (gameMode !== 'lan' || !roomCode) {
      setMessages([]);
      setIsOpen(false);
      return;
    }

    const unsub = supabaseSync.onChatMessages((incoming) => {
      setMessages(incoming);

      if (!initializedRef.current) {
        initializedRef.current = true;
        const latestTs = incoming.length > 0 ? incoming[incoming.length - 1].timestamp : Date.now();
        lastSeenTimestampRef.current = Math.max(lastSeenTimestampRef.current, latestTs);
        return;
      }

      if (isOpenRef.current) {
        const latestTs = incoming.length > 0 ? incoming[incoming.length - 1].timestamp : Date.now();
        lastSeenTimestampRef.current = Math.max(lastSeenTimestampRef.current, latestTs);
        setTimeout(() => {
          listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      } else {
        const newFromOthers = incoming.filter(
          m => m.timestamp > lastSeenTimestampRef.current && m.senderId !== myRole
        );
        if (newFromOthers.length > 0) {
          setUnreadCount(newFromOthers.length);
          soundFx.playClick();
        }
      }
    });

    return () => unsub();
  }, [gameMode, roomCode, myRole]);

  // Exibe chat exclusivamente quando conectado em uma sala online
  if (gameMode !== 'lan' || !roomCode) return null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    soundFx.playClick();
    const ok = await supabaseSync.sendChatMessage(
      text,
      currentPlayer?.name || myRole,
      currentPlayer?.color || '#16A34A'
    );
    setSending(false);
    if (ok) {
      setDraft('');
      lastSeenTimestampRef.current = Date.now();
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    }
  };

  const formatTime = (ts: number) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString(language === 'en' ? 'en-US' : 'pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    } catch {
      return '';
    }
  };

  const bottomOffset = isMobile ? '132px' : '42px';
  const rightOffset = isMobile ? '12px' : '14px';

  return (
    <div
      style={{
        position: 'fixed',
        bottom: bottomOffset,
        right: rightOffset,
        zIndex: 9995,
        fontFamily: 'monospace'
      }}
    >
      {/* PAINEL DO CHAT */}
      {isOpen && (
        <div
          style={{
            width: isMobile ? 'min(92vw, 340px)' : '330px',
            height: isMobile ? 'min(54dvh, 380px)' : '400px',
            marginBottom: '8px',
            background: '#FAF6EE',
            border: '2.5px solid #2B2620',
            borderRadius: '12px',
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.38)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Cabeçalho */}
          <div
            style={{
              background: '#2B2620',
              color: '#FAF6EE',
              padding: '9px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <MessageSquare size={15} color="#34D399" />
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 900, letterSpacing: '0.4px' }}>
                  {language === 'en' ? 'TABLE CHAT' : 'CHAT DA MESA'}
                </div>
                <div style={{ fontSize: '9px', color: '#D6CBB8' }}>
                  {roomCode} • {language === 'en' ? 'Live room' : 'Sala ao vivo'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setIsOpen(false);
              }}
              aria-label={language === 'en' ? 'Close chat' : 'Fechar chat'}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#FAF6EE',
                borderRadius: '5px',
                width: '26px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Lista de mensagens */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
              background: '#F3ECE0'
            }}
          >
            {messages.length === 0 ? (
              <div
                style={{
                  margin: 'auto',
                  textAlign: 'center',
                  color: '#7E7362',
                  fontSize: '11px',
                  padding: '16px',
                  lineHeight: 1.45
                }}
              >
                {language === 'en'
                  ? 'No messages yet. Say hi or negotiate a truce with the table!'
                  : 'Nenhuma mensagem ainda. Mande um oi ou provoque a mesa!'}
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderId === myRole;
                return (
                  <div
                    key={msg.id}
                    style={{
                      alignSelf: isMine ? 'flex-end' : 'flex-start',
                      maxWidth: '86%',
                      background: isMine ? '#DCFCE7' : '#FFFFFF',
                      border: isMine ? '1.5px solid #16A34A' : '1.5px solid #D6CBB8',
                      borderRadius: isMine ? '10px 10px 2px 10px' : '10px 10px 10px 2px',
                      padding: '6px 9px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginBottom: '2px'
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '9.5px',
                          fontWeight: 900,
                          color: msg.senderColor || '#1E1B18'
                        }}
                      >
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: msg.senderColor || '#16A34A',
                            border: '1px solid #2B2620',
                            display: 'inline-block'
                          }}
                        />
                        {msg.senderName}
                      </span>
                      <span style={{ fontSize: '8.5px', color: '#7E7362' }}>
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: '#1E1B18',
                        lineHeight: 1.35,
                        wordBreak: 'break-word',
                        fontFamily: 'var(--font-sans, sans-serif)'
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={listEndRef} />
          </div>

          {/* Barra de envio */}
          <form
            onSubmit={handleSend}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px',
              background: '#FAF6EE',
              borderTop: '1.5px solid #D6CBB8'
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={200}
              placeholder={language === 'en' ? 'Message the table...' : 'Mensagem para a mesa...'}
              style={{
                flex: 1,
                minWidth: 0,
                padding: '7px 9px',
                fontSize: '12px',
                fontFamily: 'var(--font-sans, sans-serif)',
                background: '#FFFFFF',
                color: '#1E1B18',
                border: '1.5px solid #2B2620',
                borderRadius: '6px',
                outline: 'none'
              }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label={language === 'en' ? 'Send message' : 'Enviar mensagem'}
              style={{
                padding: '7px 11px',
                background: draft.trim() && !sending ? '#16A34A' : '#CBD5E1',
                color: '#FFFFFF',
                border: '1.5px solid #2B2620',
                borderRadius: '6px',
                cursor: draft.trim() && !sending ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* BOTÃO FLUTUANTE DE CHAT */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            setIsOpen(prev => !prev);
          }}
          style={{
            position: 'relative',
            padding: isMobile ? '9px 12px' : '9px 14px',
            background: isOpen ? '#16A34A' : '#2B2620',
            color: '#FAF6EE',
            border: '2px solid #FAF6EE',
            borderRadius: '999px',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
            fontSize: '11.5px',
            fontWeight: 900,
            fontFamily: 'monospace',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '7px'
          }}
          title={language === 'en' ? 'Open online table chat' : 'Abrir chat da mesa online'}
        >
          <MessageSquare size={15} />
          <span>{language === 'en' ? 'Chat' : 'Chat'}</span>
          {unreadCount > 0 && !isOpen && (
            <span
              style={{
                position: 'absolute',
                top: '-6px',
                right: '-4px',
                minWidth: '20px',
                height: '20px',
                padding: '0 5px',
                borderRadius: '999px',
                background: '#DC2626',
                color: '#FFFFFF',
                border: '2px solid #FAF6EE',
                fontSize: '10px',
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
