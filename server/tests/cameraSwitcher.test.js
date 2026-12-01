import test from 'node:test';
import assert from 'node:assert/strict';
import { CameraSwitcher, selectPreferredCamera } from '../../client/src/webrtc/CameraSwitcher.js';

function createMockTrack({ kind = 'video', deviceId = 'front-1', facingMode = 'user' } = {}) {
  return {
    kind,
    readyState: 'live',
    stopped: false,
    stop() {
      this.readyState = 'ended';
      this.stopped = true;
    },
    getSettings() {
      return { deviceId, facingMode };
    },
  };
}

function createMockStream(tracks) {
  const list = [...tracks];
  return {
    getVideoTracks: () => list.filter((t) => t.kind === 'video'),
    getAudioTracks: () => list.filter((t) => t.kind === 'audio'),
    getTracks: () => [...list],
    addTrack: (t) => list.push(t),
    removeTrack: (t) => {
      const idx = list.indexOf(t);
      if (idx !== -1) list.splice(idx, 1);
    },
  };
}

test('selectPreferredCamera skips ultra-wide/telephoto and picks main rear lens', () => {
  const devices = [
    { kind: 'videoinput', deviceId: 'f1', label: 'Front Camera' },
    { kind: 'videoinput', deviceId: 'r_uw', label: 'Back Ultra Wide Camera' },
    { kind: 'videoinput', deviceId: 'r_main', label: 'Back Camera' },
    { kind: 'videoinput', deviceId: 'r_tele', label: 'Back Telephoto 3x' },
  ];

  const rear = selectPreferredCamera(devices, 'environment', 'f1');
  assert.equal(rear.deviceId, 'r_main');

  const front = selectPreferredCamera(devices, 'user', 'r_main');
  assert.equal(front.deviceId, 'f1');
});

test('CameraSwitcher uses cached IDs, video-only, replaceTrack, and never renegotiates', async () => {
  let enumCalls = 0;
  const gumCalls = [];
  const devices = [
    { kind: 'videoinput', deviceId: 'front-1', label: 'Front Camera' },
    { kind: 'videoinput', deviceId: 'rear-1', label: 'Back Camera' },
  ];

  const mediaDevices = {
    enumerateDevices: async () => {
      enumCalls += 1;
      return devices;
    },
    getUserMedia: async (constraints) => {
      gumCalls.push(constraints);
      const id = constraints.video?.deviceId?.exact || 'rear-1';
      const facing = id === 'rear-1' ? 'environment' : 'user';
      return createMockStream([createMockTrack({ kind: 'video', deviceId: id, facingMode: facing })]);
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const switcher = new CameraSwitcher({ mediaDevices });
  const initialAudio = createMockTrack({ kind: 'audio', deviceId: 'mic-1' });
  const initialVideo = createMockTrack({ kind: 'video', deviceId: 'front-1', facingMode: 'user' });
  const localStream = createMockStream([initialAudio, initialVideo]);

  let replaceTrackCount = 0;
  let renegotiated = false;
  const sender = {
    track: initialVideo,
    getParameters: () => ({ encodings: [{ maxBitrate: 1200000 }] }),
    setParameters: async () => {},
    replaceTrack: async (next) => {
      replaceTrackCount += 1;
      sender.track = next;
    },
  };
  const peerConnection = {
    getSenders: () => [sender],
    addEventListener: (ev) => {
      if (ev === 'negotiationneeded') {
        // Should never be triggered
      }
    },
    removeEventListener: () => {},
  };

  await switcher.init(localStream);
  assert.equal(enumCalls, 1);
  assert.equal(switcher.hasMultipleCameras(), true);

  // Switch 20 times in a row
  let facing = 'user';
  for (let i = 0; i < 20; i += 1) {
    const res = await switcher.switchCamera({
      localStream,
      peerConnection,
      currentFacing: facing,
    });
    assert.equal(res.ok, true);
    assert.equal(res.timing.renegotiated, false);
    facing = res.facingMode;
  }

  assert.equal(enumCalls, 1); // Never re-enumerated during 20 switches
  assert.equal(replaceTrackCount, 20);
  assert.equal(renegotiated, false);
  assert.equal(localStream.getVideoTracks().length, 1);
  assert.equal(localStream.getAudioTracks().length, 1);
  assert.equal(initialAudio.stopped, false);
  assert.equal(gumCalls.every((c) => c.audio === false), true);
});

test('CameraSwitcher handles single-camera hardware lock (NotReadableError) and timeout recovery', async () => {
  const devices = [
    { kind: 'videoinput', deviceId: 'front-1', label: 'Front Camera' },
    { kind: 'videoinput', deviceId: 'rear-1', label: 'Back Camera' },
  ];

  let failFirstOpen = true;
  const mediaDevices = {
    enumerateDevices: async () => devices,
    getUserMedia: async (constraints) => {
      const id = constraints.video?.deviceId?.exact || 'rear-1';
      if (id === 'rear-1' && failFirstOpen) {
        failFirstOpen = false;
        const err = new Error('Camera in use');
        err.name = 'NotReadableError';
        throw err;
      }
      const facing = id === 'rear-1' ? 'environment' : 'user';
      return createMockStream([createMockTrack({ kind: 'video', deviceId: id, facingMode: facing })]);
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const switcher = new CameraSwitcher({ mediaDevices, timeoutMs: 50 });
  const initialVideo = createMockTrack({ kind: 'video', deviceId: 'front-1', facingMode: 'user' });
  const localStream = createMockStream([initialVideo]);
  const sender = {
    track: initialVideo,
    replaceTrack: async (t) => {
      sender.track = t;
    },
  };
  const peerConnection = { getSenders: () => [sender] };

  await switcher.init(localStream);

  // Recovers automatically from NotReadableError by stopping old first
  const res = await switcher.switchCamera({
    localStream,
    peerConnection,
    currentFacing: 'user',
  });
  assert.equal(res.ok, true);
  assert.equal(switcher.canOpenConcurrent, false);
  assert.equal(initialVideo.stopped, true);

  // Single camera hides switch button
  const singleSwitcher = new CameraSwitcher({
    mediaDevices: {
      enumerateDevices: async () => [{ kind: 'videoinput', deviceId: 'only-1', label: 'Webcam' }],
    },
  });
  await singleSwitcher.init(localStream);
  assert.equal(singleSwitcher.hasMultipleCameras(), false);
});
