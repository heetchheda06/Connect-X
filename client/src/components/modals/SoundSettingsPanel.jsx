import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Volume2, Play, RotateCcw, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useSoundStore } from '../../store/soundStore.js';
import {
  RINGTONE_PRESETS,
  MESSAGE_TONE_PRESETS,
  soundEngine,
} from '../../audio/soundEngine.js';

export default function SoundSettingsPanel() {
  const { t } = useTranslation();
  const {
    sounds,
    audioUnlocked,
    updateSoundSettingsFromUserAction,
    resetSoundSettingsFromUserAction,
  } = useSoundStore();

  const [showHelp, setShowHelp] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const handlePreview = async (toneName) => {
    await soundEngine.unlock();
    await soundEngine.preview(toneName);
  };

  return (
    <div className="space-y-3 pt-3 border-t border-border-main">
      <div className="flex items-center justify-between">
        <h5 className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <Volume2 className="w-4 h-4 text-brand-500" />
          <span>{t('sounds.sectionTitle')}</span>
        </h5>

        {!audioUnlocked && (
          <button
            type="button"
            onClick={() => soundEngine.unlock()}
            className="text-[11px] font-semibold text-brand-600 hover:underline"
          >
            {t('sounds.tapToEnable')}
          </button>
        )}
      </div>

      {/* 1. Call ringtone and call sounds */}
      <div className="p-3 rounded-2xl bg-surface-alt border border-border-main space-y-2.5">
        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-primary">
              {t('sounds.callRingtone')}
            </p>
            {!sounds.callRingtone.enabled && (
              <p className="text-[11px] text-text-muted mt-0.5">
                {t('sounds.callRingtoneOff')}
              </p>
            )}
          </div>
          <input
            type="checkbox"
            checked={sounds.callRingtone.enabled}
            onChange={(e) =>
              updateSoundSettingsFromUserAction({
                callRingtone: { ...sounds.callRingtone, enabled: e.target.checked },
              })
            }
            className="w-5 h-5 rounded text-brand-500 focus:ring-brand-400 cursor-pointer shrink-0"
          />
        </label>

        {sounds.callRingtone.enabled && (
          <div className="space-y-1.5 pt-1 border-t border-border-main/60">
            <p className="text-[11px] font-semibold text-text-secondary">
              {t('sounds.ringtoneLabel')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {RINGTONE_PRESETS.map((preset) => {
                const selected = sounds.callRingtone.tone === preset.id;
                const label = t(preset.labelKey);
                return (
                  <div
                    key={preset.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border ${
                      selected
                        ? 'bg-brand-50 border-brand-300'
                        : 'bg-surface border-border-main'
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer min-h-[36px] flex-1 min-w-0">
                      <input
                        type="radio"
                        name="callRingtone"
                        checked={selected}
                        onChange={() =>
                          updateSoundSettingsFromUserAction({
                            callRingtone: { ...sounds.callRingtone, tone: preset.id },
                          })
                        }
                        className="text-brand-500 focus:ring-brand-400"
                      />
                      <span className="text-xs font-medium text-text-primary truncate">
                        {label}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handlePreview(preset.id)}
                      aria-label={`${t('sounds.play')} ${label}`}
                      className="min-w-[36px] min-h-[36px] px-2 rounded-lg text-[11px] font-semibold text-brand-600 hover:bg-brand-100/60 flex items-center gap-1 shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{t('sounds.play')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. Message sound + 3. Group sounds */}
      <div className="p-3 rounded-2xl bg-surface-alt border border-border-main space-y-2.5">
        <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[44px]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-primary">
              {t('sounds.messageSound')}
            </p>
            {!sounds.messageSound.enabled && (
              <p className="text-[11px] text-text-muted mt-0.5">
                {t('sounds.messageSoundOff')}
              </p>
            )}
          </div>
          <input
            type="checkbox"
            checked={sounds.messageSound.enabled}
            onChange={(e) =>
              updateSoundSettingsFromUserAction({
                messageSound: { ...sounds.messageSound, enabled: e.target.checked },
              })
            }
            className="w-5 h-5 rounded text-brand-500 focus:ring-brand-400 cursor-pointer shrink-0"
          />
        </label>

        {sounds.messageSound.enabled && (
          <>
            <div className="space-y-1.5 pt-1 border-t border-border-main/60">
              <p className="text-[11px] font-semibold text-text-secondary">
                {t('sounds.messageToneLabel')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {MESSAGE_TONE_PRESETS.map((preset) => {
                  const selected = sounds.messageSound.tone === preset.id;
                  const label = t(preset.labelKey);
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border ${
                        selected
                          ? 'bg-brand-50 border-brand-300'
                          : 'bg-surface border-border-main'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer min-h-[36px] flex-1 min-w-0">
                        <input
                          type="radio"
                          name="messageTone"
                          checked={selected}
                          onChange={() =>
                            updateSoundSettingsFromUserAction({
                              messageSound: { ...sounds.messageSound, tone: preset.id },
                            })
                          }
                          className="text-brand-500 focus:ring-brand-400"
                        />
                        <span className="text-xs font-medium text-text-primary truncate">
                          {label}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handlePreview(preset.id)}
                        aria-label={`${t('sounds.play')} ${label}`}
                        className="min-w-[36px] min-h-[36px] px-2 rounded-lg text-[11px] font-semibold text-brand-600 hover:bg-brand-100/60 flex items-center gap-1 shrink-0"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{t('sounds.play')}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Sounds for group chats */}
            <label className="flex items-center justify-between gap-3 pt-2 border-t border-border-main/60 cursor-pointer min-h-[44px]">
              <span className="text-xs font-semibold text-text-primary">
                {t('sounds.groupSounds')}
              </span>
              <input
                type="checkbox"
                checked={sounds.groupSounds}
                onChange={(e) =>
                  updateSoundSettingsFromUserAction({ groupSounds: e.target.checked })
                }
                className="w-5 h-5 rounded text-brand-500 focus:ring-brand-400 cursor-pointer shrink-0"
              />
            </label>
          </>
        )}
      </div>

      {/* 4. Sounds in an open chat */}
      <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-alt border border-border-main cursor-pointer min-h-[44px]">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text-primary">
            {t('sounds.conversationTones')}
          </p>
          <p className="text-[11px] text-text-muted">
            {t('sounds.conversationTonesDesc')}
          </p>
        </div>
        <input
          type="checkbox"
          checked={sounds.conversationTones}
          onChange={(e) =>
            updateSoundSettingsFromUserAction({ conversationTones: e.target.checked })
          }
          className="w-5 h-5 rounded text-brand-500 focus:ring-brand-400 cursor-pointer shrink-0"
        />
      </label>

      {/* 5. Volume slider */}
      <div className="p-3 rounded-2xl bg-surface-alt border border-border-main space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="sound-volume-slider" className="text-xs font-semibold text-text-primary">
            {t('sounds.volume')}
          </label>
          <span className="text-xs font-bold text-brand-600">{sounds.volume}%</span>
        </div>
        <input
          id="sound-volume-slider"
          type="range"
          min={0}
          max={100}
          value={sounds.volume}
          aria-label={t('sounds.volume')}
          aria-valuetext={`${sounds.volume}%`}
          onChange={(e) =>
            updateSoundSettingsFromUserAction({ volume: Number(e.target.value) })
          }
          onMouseUp={() => handlePreview(sounds.messageSound.tone)}
          onTouchEnd={() => handlePreview(sounds.messageSound.tone)}
          className="w-full accent-brand-500 cursor-pointer"
        />
      </div>

      {/* 6. Vibrate (only when device supports vibration) */}
      {canVibrate && (
        <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-alt border border-border-main cursor-pointer min-h-[44px]">
          <span className="text-xs font-semibold text-text-primary">
            {t('sounds.vibrate')}
          </span>
          <input
            type="checkbox"
            checked={sounds.vibrate}
            onChange={(e) =>
              updateSoundSettingsFromUserAction({ vibrate: e.target.checked })
            }
            className="w-5 h-5 rounded text-brand-500 focus:ring-brand-400 cursor-pointer shrink-0"
          />
        </label>
      )}

      {/* 7. Play test sound & Can't hear anything? */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handlePreview(sounds.messageSound.tone)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
        >
          <Volume2 className="w-4 h-4" />
          <span>{t('sounds.playTest')}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowHelp((prev) => !prev)}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-surface-alt hover:bg-brand-50 text-text-secondary text-xs font-semibold transition-colors flex items-center gap-1.5"
        >
          <HelpCircle className="w-4 h-4" />
          <span>{t('sounds.cantHearTitle')}</span>
          {showHelp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showHelp && (
        <div className="p-3 rounded-2xl bg-brand-50/70 border border-brand-200 text-xs text-text-secondary space-y-1.5">
          <p>{t('sounds.cantHearTips')}</p>
          <p className="text-[11px] text-text-muted">{t('sounds.closedAppNote')}</p>
        </div>
      )}

      {/* 8. Reset sound settings */}
      <div className="pt-1">
        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('sounds.reset')}</span>
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-surface-alt border border-border-main flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-text-primary">{t('sounds.resetConfirm')}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await resetSoundSettingsFromUserAction();
                  setConfirmingReset(false);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-semibold"
              >
                {t('sounds.reset')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-surface border border-border-main text-xs font-semibold text-text-secondary"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
