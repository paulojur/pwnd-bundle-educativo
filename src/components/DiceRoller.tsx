import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPatchSpeed } from '../i18n/cardTranslations';
import { ShieldCheck, ShieldAlert, Dices, RefreshCw, X } from 'lucide-react';
import { soundFx } from '../utils/audio';
import { getPatchThreshold } from '../utils/gameRulesV14';

interface DiceRollerProps {
  programName: string;
  patchSpeed: string;
  isNoisy: boolean;
  diceRollReason?: 'report' | 'endTurn' | 'manualTest';
  playerReputationTokens?: number;
  playerAlertTokens?: number;
  hasBypass?: boolean;
  bypassBlockedByEvent?: boolean;
  exploitsAtRisk?: { name: string; vulnClass?: string; points: number }[];
  programBonusAtRisk?: number;
  payoutModifiersAtRisk?: { label: string; delta: number }[];
  onUseReputationReroll?: () => void;
  onDefusePatch?: (rollMeta?: { evaluatedSum: number; threshold: number }) => void;
  onAcceptPatch?: (rollMeta?: { evaluatedSum: number; threshold: number }) => void;
  onCloseSimulator?: () => void;
  onRollComplete: (result: {
    diceValues: number[];
    discardedDie?: number;
    evaluatedSum: number;
    threshold: number;
    passed: boolean;
  }) => void;
}

export const DiceRoller: React.FC<DiceRollerProps> = ({
  programName,
  patchSpeed,
  isNoisy,
  diceRollReason = 'report',
  playerReputationTokens = 0,
  playerAlertTokens = 0,
  hasBypass = false,
  bypassBlockedByEvent = false,
  exploitsAtRisk = [],
  programBonusAtRisk = 0,
  payoutModifiersAtRisk = [],
  onUseReputationReroll,
  onDefusePatch,
  onAcceptPatch,
  onCloseSimulator,
  onRollComplete
}) => {
  const { language } = useLanguage();
  const isManualTest = diceRollReason === 'manualTest';
  const [simNoisy, setSimNoisy] = useState<boolean>(isNoisy);
  const effectiveIsNoisy = isManualTest ? simNoisy : isNoisy;
  const [rolling, setRolling] = useState<boolean>(false);
  const [dice, setDice] = useState<number[]>(effectiveIsNoisy ? [1, 1] : [1, 1, 1]);
  const [rolled, setRolled] = useState<boolean>(false);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [discardedIndex, setDiscardedIndex] = useState<number | null>(null);
  const [evaluatedSum, setEvaluatedSum] = useState<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const threshold = getPatchThreshold(patchSpeed);

  const switchSimulatorMode = (nextNoisy: boolean) => {
    if (rolling) return;
    soundFx.playClick();
    setSimNoisy(nextNoisy);
    setDice(nextNoisy ? [1, 1] : [1, 1, 1]);
    setRolled(false);
    setPassed(null);
    setDiscardedIndex(null);
  };

  const rollAllDice = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    soundFx.playClick();
    setRolling(true);
    setRolled(false);

    let count = 0;
    intervalRef.current = setInterval(() => {
      if (effectiveIsNoisy) {
        setDice([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1
        ]);
      } else {
        setDice([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1
        ]);
      }
      count++;

      if (count > 10) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        finalizeRoll();
      }
    }, 70);
  };

  const finalizeRoll = (overrideDice?: number[]) => {
    const finalDice = overrideDice || (effectiveIsNoisy
      ? [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]
      : [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1]
    );

    setDice(finalDice);

    let sum = 0;
    let discIdx: number | null = null;

    if (effectiveIsNoisy) {
      sum = finalDice[0] + finalDice[1];
    } else {
      let maxVal = -1;
      let maxIdx = 0;
      finalDice.forEach((val, idx) => {
        if (val > maxVal) {
          maxVal = val;
          maxIdx = idx;
        }
      });
      discIdx = maxIdx;
      setDiscardedIndex(maxIdx);
      sum = finalDice.filter((_, idx) => idx !== maxIdx).reduce((a, b) => a + b, 0);
    }

    setEvaluatedSum(sum);
    const isSafe = sum < threshold;
    setPassed(isSafe);
    setRolling(false);
    setRolled(true);

    if (!isSafe) {
      soundFx.playPatchDeployedAlarm();
    }
  };

  const handleRerollDie = (dieIndex: number) => {
    if (isManualTest || playerReputationTokens < 2 || passed) return;
    soundFx.playClick();
    if (onUseReputationReroll) {
      onUseReputationReroll();
    }

    const newDice = [...dice];
    newDice[dieIndex] = Math.floor(Math.random() * 6) + 1;
    finalizeRoll(newDice);
  };

  const bypassTriggersFine = playerAlertTokens >= 1;
  const baseExploitsSum = exploitsAtRisk.reduce((acc, cur) => acc + cur.points, 0);
  const modifiersSum = payoutModifiersAtRisk.reduce((acc, cur) => acc + cur.delta, 0);
  const grossPreservedPayout = Math.max(0, baseExploitsSum + programBonusAtRisk + modifiersSum);
  const netPreservedWithBypass = Math.max(0, grossPreservedPayout - (bypassTriggersFine ? 2000 : 0));

  const handleConfirmResult = () => {
    if (passed === null) return;
    onRollComplete({
      diceValues: dice,
      discardedDie: discardedIndex !== null ? dice[discardedIndex] : undefined,
      evaluatedSum,
      threshold,
      passed
    });
  };

  const getD6Svg = (val: number, isDiscarded: boolean) => {
    return (
      <div
        style={{
          width: '64px',
          height: '64px',
          background: isDiscarded ? 'rgba(40, 40, 40, 0.4)' : '#181e2b',
          border: isDiscarded ? '2px dashed #666' : '2px solid var(--accent, #00ff66)',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isDiscarded ? 'none' : '0 0 15px rgba(0, 255, 102, 0.25)',
          opacity: isDiscarded ? 0.45 : 1,
          position: 'relative',
          userSelect: 'none',
          transition: 'all 0.2s ease'
        }}
      >
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: '32px',
            fontWeight: '900',
            color: isDiscarded ? '#888' : '#fff',
            textDecoration: isDiscarded ? 'line-through' : 'none'
          }}
        >
          {val}
        </span>
        {isDiscarded && (
          <span
            style={{
              position: 'absolute',
              bottom: '2px',
              fontSize: '9px',
              fontFamily: 'monospace',
              color: '#ff4444',
              fontWeight: 'bold',
              textTransform: 'uppercase'
            }}
          >
            {language === 'en' ? 'DISCARDED' : 'DESCARTADO'}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 1000 }}>
      <div
        className="terminal-box"
        style={{
          maxWidth: '520px',
          width: '92%',
          padding: '28px',
          textAlign: 'center',
          border: '2px solid #242b3a',
          boxShadow: '0 0 25px rgba(0, 0, 0, 0.8)',
          background: '#0e121a'
        }}
      >
        <div
          style={{
            position: 'relative',
            margin: '0 auto 12px',
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: effectiveIsNoisy ? 'rgba(255, 51, 75, 0.15)' : 'rgba(0, 229, 255, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px solid ${effectiveIsNoisy ? '#ff334b' : '#00e5ff'}`
          }}
        >
          <Dices size={34} color={effectiveIsNoisy ? '#ff334b' : '#00e5ff'} />
        </div>

        {isManualTest && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '10px', fontWeight: '900', background: 'rgba(124, 58, 237, 0.25)', color: '#c4b5fd', border: '1px solid #7c3aed', borderRadius: '4px', padding: '3px 8px' }}>
              🧪 {language === 'en' ? 'SIMULATION ONLY — NO GAME EFFECT' : 'APENAS SIMULAÇÃO — SEM EFEITO NA PARTIDA'}
            </span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                onClick={() => switchSimulatorMode(true)}
                style={{
                  padding: '3px 8px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  fontWeight: '800',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  background: effectiveIsNoisy ? '#ff334b' : 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  border: '1px solid #ff334b'
                }}
              >
                2D6 Noisy
              </button>
              <button
                type="button"
                onClick={() => switchSimulatorMode(false)}
                style={{
                  padding: '3px 8px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  fontWeight: '800',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  background: !effectiveIsNoisy ? '#00e5ff' : 'rgba(255,255,255,0.08)',
                  color: !effectiveIsNoisy ? '#000' : '#fff',
                  border: '1px solid #00e5ff'
                }}
              >
                3D6 Stealth
              </button>
            </div>
          </div>
        )}

        <div
          style={{
            fontFamily: 'monospace',
            fontSize: '11px',
            color: effectiveIsNoisy ? '#ff5566' : '#00e5ff',
            letterSpacing: '3px',
            textTransform: 'uppercase',
            marginBottom: '4px',
            fontWeight: 'bold'
          }}
        >
          {effectiveIsNoisy
            ? (language === 'en' ? '⚡ PATCH SPEED CHECK — NOISY MODE (2D6)' : '⚡ PATCH SPEED CHECK — MODO NOISY (2D6)')
            : (language === 'en' ? '🥷 PATCH SPEED CHECK — STEALTH MODE (3D6)' : '🥷 PATCH SPEED CHECK — MODO STEALTH (3D6)')}
        </div>

        <h3
          style={{
            fontSize: '22px',
            fontWeight: '800',
            color: '#fff',
            fontFamily: 'monospace',
            margin: '4px 0 10px 0'
          }}
        >
          {programName}
        </h3>

        <div
          style={{
            fontSize: '12px',
            color: '#9ca3af',
            marginBottom: '20px',
            lineHeight: '1.6',
            background: 'rgba(255, 255, 255, 0.03)',
            padding: '10px 14px',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <div>
            {language === 'en' ? 'Speed:' : 'Velocidade:'} <strong style={{ color: '#fff' }}>{getLocalizedPatchSpeed(patchSpeed, language)}</strong> | {language === 'en' ? 'Patch Threshold:' : 'Limiar de Patch:'}{' '}
            <strong style={{ color: '#ff334b' }}>{threshold}+</strong> ({language === 'en' ? 'D6 Sum' : 'Soma D6'})
          </div>
          <div style={{ fontSize: '11px', color: '#bbb', marginTop: '4px' }}>
            {diceRollReason === 'endTurn'
              ? isNoisy
                ? (language === 'en'
                    ? 'End of Turn [NOISY]: You have noisy vulns on the table! Rolls 2D6 summed. If the sum is below the threshold, your exploits stay on the table.'
                    : 'Fim de Turno [NOISY]: Você possui vulns barulhentas na mesa! Rola 2D6 somados. Se a soma for menor que o limiar, seus exploits continuam na mesa.')
                : (language === 'en'
                    ? 'End of Turn [STEALTH]: Rolls 3D6, discards the highest value and sums the 2 lowest. If you pass, your exploits stay on the table for the next round!'
                    : 'Fim de Turno [STEALTH]: Rola 3D6, descarta o maior valor e soma os 2 menores. Se passar, seus exploits permanecem na mesa para a próxima rodada!')
              : (language === 'en'
                  ? 'REPORT Action [NOISY]: Rolls 2D6 and sums the values. If the sum is below the threshold, your report is approved and you collect the Payout on the Bounty Track!'
                  : 'Ação REPORT [NOISY]: Rola 2D6 e soma os valores. Se a soma for menor que o limiar, seu relatório é aprovado e você recebe o Payout na Bounty Track!')}
          </div>
        </div>

        {/* Dice Row Display */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '16px',
            margin: '24px 0'
          }}
        >
          {dice.map((d, idx) => {
            const isDiscarded = !effectiveIsNoisy && rolled && discardedIndex === idx;
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                {getD6Svg(d, isDiscarded)}
                {!isManualTest && rolled && !passed && playerReputationTokens >= 2 && !rolling && (
                  <button
                    onClick={() => handleRerollDie(idx)}
                    style={{
                      background: 'rgba(255, 184, 0, 0.15)',
                      border: '1px solid #ffb800',
                      color: '#ffb800',
                      borderRadius: '4px',
                      padding: '3px 6px',
                      fontSize: '10px',
                      cursor: 'pointer',
                      fontFamily: 'monospace',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                    title={language === 'en' ? 'Spend 2 Reputation Tokens (🐝) to reroll this die' : 'Gastar 2 Tokens de Reputação (🐝) para rerrolar este dado'}
                  >
                    <RefreshCw size={10} /> Reroll (2🐝)
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Calculation Result */}
        {rolled && (
          <div style={{ margin: '16px 0', padding: '12px', borderRadius: '8px', background: passed ? 'rgba(0, 255, 102, 0.08)' : 'rgba(255, 51, 75, 0.1)', border: `1px solid ${passed ? '#00ff66' : '#ff334b'}` }}>
            <div style={{ fontFamily: 'monospace', fontSize: '14px', color: '#fff', marginBottom: '6px' }}>
              {language === 'en' ? 'Evaluated Sum:' : 'Soma Avaliada:'}{' '}
              <strong style={{ fontSize: '18px', color: passed ? '#00ff66' : '#ff334b' }}>{evaluatedSum}</strong>{' '}
              {language === 'en' ? 'vs Threshold' : 'vs Limiar'} <strong>{threshold}</strong>
            </div>

            <div style={{ fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>
              {passed ? (
                <span style={{ color: '#00ff66', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <ShieldCheck size={20} />
                  {diceRollReason === 'endTurn'
                    ? (language === 'en' ? '✓ SYSTEM VULNERABLE! Your exploits remain on the table for the next turn.' : '✓ SISTEMA VULNERÁVEL! Seus exploits permanecem na mesa para o próximo turno.')
                    : (language === 'en' ? '✓ REPORT APPROVED! Triage accepted and Payout released.' : '✓ REPORT APROVADO! Triagem aceita e Payout liberado.')}
                </span>
              ) : (
                <span style={{ color: '#ff334b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <ShieldAlert size={20} />
                  {diceRollReason === 'endTurn'
                    ? (language === 'en' ? '⚠️ PATCH DEPLOYED AT END OF TURN! Systems detected the intrusion.' : '⚠️ PATCH DEPLOYED NO FIM DO TURNO! Sistemas detectaram a intrusão.')
                    : (language === 'en' ? '⚠️ PATCH DEPLOYED ON REPORT! Flaw patched before payout.' : '⚠️ PATCH DEPLOYED NO REPORT! Falha corrigida antes do pagamento.')}
                </span>
              )}
            </div>

            {!isManualTest && playerReputationTokens >= 2 && !passed && (
              <div style={{ fontSize: '11px', color: '#ffb800', marginTop: '6px' }}>
                {language === 'en'
                  ? `💡 You have ${playerReputationTokens} 🐝 Tokens! You can click the "Reroll" button below any die to try escaping the Patch.`
                  : `💡 Você possui ${playerReputationTokens} 🐝 Tokens! Pode clicar no botão "Reroll" abaixo de qualquer dado para tentar escapar do Patch.`}
              </div>
            )}

            {/* QUADRO DE TELEMETRIA: VALOR SOB RISCO (EXPLOITS NA MESA + PROGRAMA + MODIFICADORES) */}
            {!isManualTest && !passed && exploitsAtRisk.length > 0 && (
              <div
                style={{
                  background: '#1F1715',
                  border: '1.5px solid #ff334b',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  marginTop: '12px',
                  textAlign: 'left',
                  fontFamily: 'monospace'
                }}
              >
                <div style={{ fontSize: '10.5px', fontWeight: '900', color: '#ff334b', marginBottom: '6px' }}>
                  {language === 'en' ? '💰 RESOURCES AT RISK (LOST IF YOU ACCEPT PATCH):' : '💰 RECURSOS EM RISCO (PERDIDOS SE ACEITAR O PATCH):'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', color: '#E0E7FF' }}>
                  {exploitsAtRisk.map((exp, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>• {exp.name} ({exp.vulnClass || 'EXPLOIT'})</span>
                      <span style={{ fontWeight: '800', color: '#00ff66' }}>+${exp.points.toLocaleString(language === 'en' ? 'en-US' : 'pt-BR')}</span>
                    </div>
                  ))}
                  {programBonusAtRisk > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>• {language === 'en' ? 'Contract Bonus' : 'Bônus Contrato'} [{programName}]</span>
                      <span style={{ fontWeight: '800', color: '#00ff66' }}>+${programBonusAtRisk.toLocaleString(language === 'en' ? 'en-US' : 'pt-BR')}</span>
                    </div>
                  )}
                  {payoutModifiersAtRisk.map((mod, idx) => (
                    <div key={`mod-${idx}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>• {mod.label}</span>
                      <span style={{ fontWeight: '800', color: mod.delta >= 0 ? '#00ff66' : '#f87171' }}>
                        {mod.delta >= 0 ? '+' : '-'}${Math.abs(mod.delta).toLocaleString(language === 'en' ? 'en-US' : 'pt-BR')}
                      </span>
                    </div>
                  ))}
                  {bypassTriggersFine && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fca5a5' }}>
                      <span>• {language === 'en' ? 'Critical Alarm Penalty (2/2🐞 on Bypass)' : 'Multa Alarme Crítico (2/2🐞 no Bypass)'}</span>
                      <span style={{ fontWeight: '900', color: '#f87171' }}>-$2.000</span>
                    </div>
                  )}
                  <div style={{ borderTop: '1px dashed #666', paddingTop: '4px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', fontWeight: '900', fontSize: '12px', color: '#00ff66' }}>
                    <span>{language === 'en' ? 'NET PRESERVED IF USING BYPASS:' : 'SALDO LÍQUIDO SE USAR BYPASS:'}</span>
                    <span>+${netPreservedWithBypass.toLocaleString(language === 'en' ? 'en-US' : 'pt-BR')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap' }}>
          {isManualTest ? (
            <>
              <button
                onClick={rollAllDice}
                disabled={rolling}
                style={{
                  flex: 1,
                  padding: '13px',
                  background: '#7C3AED',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px'
                }}
              >
                <Dices size={17} /> {rolling
                  ? (language === 'en' ? 'Rolling...' : 'Rolando...')
                  : (language === 'en' ? `Simulate Roll (${effectiveIsNoisy ? '2D6' : '3D6'})` : `Simular Rolagem (${effectiveIsNoisy ? '2D6' : '3D6'})`)}
              </button>
              <button
                onClick={() => {
                  soundFx.playClick();
                  if (onCloseSimulator) onCloseSimulator();
                  else onRollComplete({ diceValues: dice, evaluatedSum, threshold, passed: true });
                }}
                style={{
                  padding: '13px 18px',
                  background: '#1f2937',
                  color: '#fff',
                  border: '1px solid #4b5563',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: '800',
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <X size={15} /> {language === 'en' ? 'Close' : 'Fechar'}
              </button>
            </>
          ) : !rolled ? (
            <button
              onClick={rollAllDice}
              disabled={rolling}
              style={{
                flex: 1,
                padding: '14px',
                background: effectiveIsNoisy ? '#ff334b' : '#00ff66',
                color: effectiveIsNoisy ? '#fff' : '#000',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '800',
                fontFamily: 'monospace',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Dices size={18} /> {rolling
                ? (language === 'en' ? 'Rolling D6 Dice...' : 'Rolando Dados D6...')
                : (language === 'en' ? `Roll Patch Defense (${effectiveIsNoisy ? '2D6' : '3D6'})` : `Rolar Dados de Patch (${effectiveIsNoisy ? '2D6' : '3D6'})`)}
            </button>
          ) : passed ? (
            <button
              onClick={handleConfirmResult}
              style={{
                flex: 1,
                padding: '14px',
                background: '#16A34A',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '900',
                fontFamily: 'monospace',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 2px 6px rgba(22, 163, 74, 0.4)'
              }}
            >
              {diceRollReason === 'endTurn'
                ? (language === 'en' ? 'Keep Exploits on Table & End Turn ✓' : 'Manter Exploits na Mesa & Encerrar Turno ✓')
                : (language === 'en' ? 'Confirm Success & Collect Payout ✅' : 'Confirmar Sucesso & Receber Payout ✅')}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '10px', width: '100%', flexWrap: 'wrap' }}>
              {hasBypass && onDefusePatch && (
                bypassBlockedByEvent ? (
                  <div
                    style={{
                      flex: 1,
                      minWidth: '180px',
                      padding: '10px',
                      background: 'rgba(185, 28, 28, 0.18)',
                      color: '#fca5a5',
                      border: '1.5px dashed #ef4444',
                      borderRadius: '6px',
                      fontWeight: '900',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ⏳ {language === 'en' ? 'Bypass BLOCKED (CVE Assignment Delayed!)' : 'Bypass BLOQUEADO (CVE Assignment Delayed!)'}
                  </div>
                ) : (
                <button
                  onClick={() => {
                    soundFx.playClick();
                    onDefusePatch({ evaluatedSum, threshold });
                  }}
                  style={{
                    flex: 1,
                    minWidth: '180px',
                    padding: '12px',
                    background: '#16A34A',
                    color: '#FFFFFF',
                    border: '1.5px solid #2B2620',
                    borderRadius: '6px',
                    fontWeight: '900',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.4)'
                  }}
                  title={diceRollReason === 'endTurn'
                    ? (language === 'en' ? 'Cancels exploit discard, discards Bypass (+1 Alert)' : 'Anula o descarte dos seus exploits na mesa, descarta o Bypass (+1 Alerta)')
                    : (language === 'en' ? 'Guarantees report payout, cancels discard and discards Bypass (+1 Alert)' : 'Garante o Payout do Report, anula o descarte e descarta o Bypass (+1 Alerta)')}
                >
                  {diceRollReason === 'endTurn'
                    ? (bypassTriggersFine
                        ? (language === 'en' ? '🛡️ Use Bypass (Saves Exploits, 2🐞 = -$2k)' : '🛡️ Usar Bypass (Salva Exploits, 2🐞 = -$2k)')
                        : (language === 'en' ? '🛡️ Use Bypass (Saves Exploits & +1 Alert)' : '🛡️ Usar Bypass (Salva Exploits & +1 Alerta)'))
                    : (bypassTriggersFine
                        ? (language === 'en' ? '🛡️ Activate Bypass (Payout, 2🐞 = -$2k)' : '🛡️ Ativar Bypass (Payout, 2🐞 = -$2k)')
                        : (language === 'en' ? '🛡️ Activate Bypass (Guarantees Payout & +1 Alert)' : '🛡️ Ativar Bypass (Garante Payout & +1 Alerta)'))}
                </button>
                )
              )}

              <button
                onClick={() => {
                  soundFx.playClick();
                  if (onAcceptPatch) {
                    onAcceptPatch({ evaluatedSum, threshold });
                  } else {
                    handleConfirmResult();
                  }
                }}
                style={{
                  flex: 1,
                  minWidth: '180px',
                  padding: '12px',
                  background: '#B91C1C',
                  color: '#FFFFFF',
                  border: '1.5px solid #2B2620',
                  borderRadius: '6px',
                  fontWeight: '900',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(185, 28, 28, 0.4)'
                }}
                title={language === 'en' ? 'Discards exploits and active program and draws 1 consolation card' : 'Descarta seus exploits e programa ativo e compra 1 carta de consolação'}
              >
                {diceRollReason === 'endTurn'
                  ? (playerAlertTokens >= 1
                      ? (language === 'en' ? '💥 Accept Patch (Lose Exploits, Keeps 1🐞 & +1 Card)' : '💥 Aceitar Patch (Perde Exploits, Mantém 1🐞 & +1 Carta)')
                      : (language === 'en' ? '💥 Accept Patch (Lose Exploits, +1 Alert & +1 Card)' : '💥 Aceitar Patch (Perde Exploits, +1 Alerta & +1 Carta)'))
                  : (playerAlertTokens >= 1
                      ? (language === 'en' ? '💥 Accept Patch (Lose Payout, Keeps 1🐞 & +1 Card)' : '💥 Aceitar Patch (Perde Payout, Mantém 1🐞 & +1 Carta)')
                      : (language === 'en' ? '💥 Accept Patch (Lose Payout, +1 Alert & +1 Card)' : '💥 Aceitar Patch (Perde Payout, +1 Alerta & +1 Carta)'))}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
