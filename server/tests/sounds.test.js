import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_SOUND_SETTINGS,
  mergeSoundSettings,
  shouldPlaySound,
} from '../../client/src/audio/shouldPlaySound.js';
import { SoundEngine } from '../../client/src/audio/soundEngine.js';

function createMockAudioContextClass({ initialState = 'running' } = {}) {
  return class MockAudioContext {
    constructor() {
      this.state = initialState;
      this.currentTime = 0;
      this.destination = {};
      this.startedSources = 0;
      this.stoppedSources = 0;
    }
    async resume() {
      this.state = 'running';
    }
    createGain() {
      return {
        gain: {
          value: 1,
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      };
    }
    createBuffer() {
      return {};
    }
    createBufferSource() {
      const ctx = this;
      return {
        buffer: null,
        loop: false,
        connect: () => {},
        start: () => {
          ctx.startedSources += 1;
        },
        stop: () => {
          ctx.stoppedSources += 1;
        },
      };
    }
    createOscillator() {
      const ctx = this;
      return {
        type: 'sine',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        start: () => {
          ctx.startedSources += 1;
        },
        stop: () => {
          ctx.stoppedSources += 1;
        },
      };
    }
  };
}

test('mergeSoundSettings keeps all sounds ON by default for missing or partial settings', () => {
  const fromNull = mergeSoundSettings(null);
  assert.deepEqual(fromNull, DEFAULT_SOUND_SETTINGS);

  const fromPartial = mergeSoundSettings({ volume: 55 });
  assert.equal(fromPartial.callRingtone.enabled, true);
  assert.equal(fromPartial.messageSound.enabled, true);
  assert.equal(fromPartial.groupSounds, true);
  assert.equal(fromPartial.conversationTones, true);
  assert.equal(fromPartial.vibrate, true);
  assert.equal(fromPartial.volume, 55);
});

test('shouldPlaySound enforces every message and call rule without mutating settings', () => {
  const allOn = mergeSoundSettings(null);

  // Volume 0 silences everything
  assert.equal(
    shouldPlaySound({ type: 'message' }, null, { ...allOn, volume: 0 }).play,
    false
  );

  // Standard incoming message in background chat
  const normal = shouldPlaySound({ type: 'message' }, null, allOn);
  assert.equal(normal.play, true);
  assert.equal(normal.tone, 'bubble');

  // Muted chat, DND, blocked, request, own message, backfill, system
  assert.equal(shouldPlaySound({ type: 'message', isMuted: true }, null, allOn).play, false);
  assert.equal(shouldPlaySound({ type: 'message', isDndActive: true }, null, allOn).play, false);
  assert.equal(
    shouldPlaySound(
      { type: 'message', isDndActive: true, isMention: true, allowMentionsInDnd: true },
      null,
      allOn
    ).play,
    true
  );
  assert.equal(shouldPlaySound({ type: 'message', isSenderBlocked: true }, null, allOn).play, false);
  assert.equal(shouldPlaySound({ type: 'message', isMessageRequest: true }, null, allOn).play, false);
  assert.equal(shouldPlaySound({ type: 'message', isOwnMessage: true }, null, allOn).play, false);
  assert.equal(shouldPlaySound({ type: 'message', isBackfill: true }, null, allOn).play, false);
  assert.equal(
    shouldPlaySound({ type: 'message', isSystemOrReactionOrEdit: true }, null, allOn).play,
    false
  );

  // Group chat toggle
  assert.equal(
    shouldPlaySound({ type: 'message', isGroup: true }, null, { ...allOn, groupSounds: false }).play,
    false
  );

  // Open visible chat uses conversation tone
  const openChat = shouldPlaySound({ type: 'message', isChatOpenAndVisible: true }, null, allOn);
  assert.equal(openChat.play, true);
  assert.equal(openChat.tone, 'conversation_soft');
  assert.equal(
    shouldPlaySound(
      { type: 'message', isChatOpenAndVisible: true },
      null,
      { ...allOn, conversationTones: false }
    ).play,
    false
  );

  // Call ringtone rules
  assert.equal(
    shouldPlaySound({ type: 'call', status: 'ringing' }, null, allOn).play,
    true
  );
  assert.equal(
    shouldPlaySound({ type: 'call', status: 'ringing', isDndActive: true }, null, allOn).play,
    false
  );
  assert.equal(
    shouldPlaySound({ type: 'call', status: 'ringing', isCallerBlocked: true }, null, allOn).play,
    false
  );
  assert.equal(
    shouldPlaySound({ type: 'call', status: 'connected' }, null, allOn).play,
    false
  );
});

test('SoundEngine handles unlock, single ringtone at a time, stop, and message coalescing', async () => {
  const MockCtx = createMockAudioContextClass({ initialState: 'suspended' });
  const engine = new SoundEngine({ AudioContextClass: MockCtx });

  // Initially suspended
  const blockedPlay = await engine.play('bubble', { isMessage: true });
  assert.equal(blockedPlay, null);

  // Unlock succeeds
  const unlocked = await engine.unlock();
  assert.equal(unlocked, true);
  assert.equal(engine.isUnlocked(), true);

  // Message coalescing: first plays, immediate second is coalesced
  const m1 = await engine.play('bubble', { isMessage: true });
  const m2 = await engine.play('bubble', { isMessage: true });
  assert.ok(m1 !== null);
  assert.equal(m2, null);

  // Only one ringtone at a time
  const r1 = await engine.play('ocean', { loop: true, isRing: true });
  const r2 = await engine.play('wave', { loop: true, isRing: true });
  assert.ok(r1 !== null);
  assert.ok(r2 !== null);
  assert.equal(engine.activeRingId, r2);

  engine.stopAllRings();
  assert.equal(engine.activeRingId, null);
});

test('Guard: no non-settings code path disables sound settings', () => {
  const filesToGuard = [
    path.resolve('client/src/audio/soundEngine.js'),
    path.resolve('client/src/audio/shouldPlaySound.js'),
    path.resolve('client/src/components/modals/CallModal.jsx'),
    path.resolve('client/src/pages/ChatPage.jsx'),
  ];

  for (const file of filesToGuard) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(
      content.includes('updateSoundSettingsFromUserAction'),
      false,
      `${file} must not call updateSoundSettingsFromUserAction`
    );
  }
});
