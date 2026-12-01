const DEFAULT_TIMEOUT_MS = 3000;

const SECONDARY_REAR_PATTERN = /(ultra[-\s]?wide|telephoto|macro|depth|tof|mono|0\.5x|2x|3x|5x|10x)/i;
const FRONT_PATTERN = /(front|user|facetime|selfie)/i;
const REAR_PATTERN = /(back|rear|environment|world)/i;

export function isCallDebugEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('debugCalls') === '1';
  } catch {
    return false;
  }
}

export function selectPreferredCamera(devices, targetFacing, currentDeviceId) {
  const videoInputs = (devices || []).filter((d) => d.kind === 'videoinput');
  if (videoInputs.length === 0) return null;

  const isRear = targetFacing === 'environment';
  const primaryMatches = videoInputs.filter((d) => {
    const label = d.label || '';
    return isRear ? REAR_PATTERN.test(label) : FRONT_PATTERN.test(label);
  });

  if (primaryMatches.length > 0) {
    if (isRear) {
      const mainRear = primaryMatches.find((d) => !SECONDARY_REAR_PATTERN.test(d.label || ''));
      if (mainRear) return mainRear;
    }
    return primaryMatches.find((d) => d.deviceId !== currentDeviceId) || primaryMatches[0];
  }

  return videoInputs.find((d) => d.deviceId && d.deviceId !== currentDeviceId) || videoInputs[0];
}

export class CameraSwitcher {
  constructor({ mediaDevices, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    this.mediaDevices =
      mediaDevices || (typeof navigator !== 'undefined' ? navigator.mediaDevices : null);
    this.timeoutMs = timeoutMs;

    this.devices = [];
    this.frontDeviceId = null;
    this.rearDeviceId = null;
    this.initialized = false;
    this.isSwitching = false;
    this.canOpenConcurrent = null; // detected dynamically
    this.timings = [];
    this.deviceChangeHandler = null;
    this.onDevicesChange = null;
  }

  async refreshDevices(activeVideoTrack = null) {
    if (!this.mediaDevices?.enumerateDevices) return [];
    try {
      const all = await this.mediaDevices.enumerateDevices();
      const videoInputs = all.filter((d) => d.kind === 'videoinput');
      this.devices = videoInputs;

      const activeSettings = activeVideoTrack?.getSettings?.() || {};
      if (activeSettings.deviceId) {
        if (activeSettings.facingMode === 'environment') {
          this.rearDeviceId = activeSettings.deviceId;
        } else if (activeSettings.facingMode === 'user') {
          this.frontDeviceId = activeSettings.deviceId;
        }
      }

      const front = selectPreferredCamera(videoInputs, 'user', this.rearDeviceId);
      const rear = selectPreferredCamera(videoInputs, 'environment', this.frontDeviceId);
      if (front && !this.frontDeviceId) this.frontDeviceId = front.deviceId;
      if (rear && rear.deviceId !== this.frontDeviceId) this.rearDeviceId = rear.deviceId;

      this.onDevicesChange?.(videoInputs);
      return videoInputs;
    } catch {
      return this.devices;
    }
  }

  async init(initialStream, onDevicesChange) {
    this.onDevicesChange = onDevicesChange || null;
    const activeTrack = initialStream?.getVideoTracks?.()[0] || null;
    await this.refreshDevices(activeTrack);

    if (!this.initialized && this.mediaDevices?.addEventListener) {
      this.deviceChangeHandler = () => {
        this.refreshDevices();
      };
      this.mediaDevices.addEventListener('devicechange', this.deviceChangeHandler);
    }
    this.initialized = true;
    return this.devices;
  }

  getAvailableCameras() {
    return this.devices;
  }

  hasMultipleCameras() {
    return this.devices.length > 1;
  }

  _buildConstraints(targetFacing, explicitDeviceId = null) {
    const knownId =
      explicitDeviceId ||
      (targetFacing === 'environment' ? this.rearDeviceId : this.frontDeviceId);

    if (knownId) {
      return {
        audio: false,
        video: {
          deviceId: { exact: knownId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
      };
    }

    return {
      audio: false,
      video: {
        facingMode: { ideal: targetFacing },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
      },
    };
  }

  async _getUserMediaWithTimeout(constraints) {
    if (!this.mediaDevices?.getUserMedia) {
      throw new Error('Camera API unavailable');
    }
    let timerId;
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        const err = new Error('Camera open timed out');
        err.name = 'TimeoutError';
        reject(err);
      }, this.timeoutMs);
    });

    try {
      return await Promise.race([
        this.mediaDevices.getUserMedia(constraints),
        timeoutPromise,
      ]);
    } finally {
      clearTimeout(timerId);
    }
  }

  /**
   * Switches the active video track on `localStream` and `peerConnection`
   * using RTCRtpSender.replaceTrack() with zero renegotiation and without touching audio.
   */
  async switchCamera({
    localStream,
    peerConnection,
    currentFacing = 'user',
    targetFacing,
    targetDeviceId = null,
    onBeforeStopOld,
  }) {
    if (!localStream || this.isSwitching) {
      return { ok: false, skipped: true };
    }

    this.isSwitching = true;
    const nextFacing = targetFacing || (currentFacing === 'user' ? 'environment' : 'user');
    const oldTrack = localStream.getVideoTracks()[0] || null;
    const oldDeviceId = oldTrack?.getSettings?.()?.deviceId || null;

    const timing = {
      pressedAt: performance.now(),
      oldStoppedAt: null,
      gumDoneAt: null,
      replaceTrackDoneAt: null,
      renegotiated: false,
    };

    const onNegotiationNeeded = () => {
      timing.renegotiated = true;
    };
    peerConnection?.addEventListener?.('negotiationneeded', onNegotiationNeeded);

    const stopOldTrack = () => {
      if (oldTrack && oldTrack.readyState !== 'ended') {
        onBeforeStopOld?.();
        oldTrack.stop();
        localStream.removeTrack(oldTrack);
        timing.oldStoppedAt = performance.now();
      }
    };

    try {
      let newStream = null;
      const constraints = this._buildConstraints(nextFacing, targetDeviceId);

      // If we already know the device cannot open two cameras concurrently, stop old first
      if (this.canOpenConcurrent === false) {
        stopOldTrack();
        newStream = await this._getUserMediaWithTimeout(constraints);
      } else {
        try {
          newStream = await this._getUserMediaWithTimeout(constraints);
          this.canOpenConcurrent = true;
        } catch (err) {
          // Many phones lock camera hardware to 1 active stream; stop old and retry immediately
          if (
            err?.name === 'NotReadableError' ||
            err?.name === 'AbortError' ||
            err?.name === 'OverconstrainedError'
          ) {
            this.canOpenConcurrent = false;
            stopOldTrack();
            const fallbackConstraints = targetDeviceId
              ? this._buildConstraints(nextFacing, null)
              : constraints;
            newStream = await this._getUserMediaWithTimeout(fallbackConstraints);
          } else {
            throw err;
          }
        }
      }

      timing.gumDoneAt = performance.now();
      const newTrack = newStream?.getVideoTracks?.()[0];
      if (!newTrack) {
        throw new Error('No video track from switched camera');
      }

      // Cache discovered deviceId for future instant switches
      const newSettings = newTrack.getSettings?.() || {};
      const actualFacing =
        newSettings.facingMode === 'environment' || newSettings.facingMode === 'user'
          ? newSettings.facingMode
          : nextFacing;

      if (newSettings.deviceId) {
        if (actualFacing === 'environment') this.rearDeviceId = newSettings.deviceId;
        else this.frontDeviceId = newSettings.deviceId;
      }

      // Swap track on existing RTCRtpSender without renegotiating
      if (peerConnection) {
        const videoSender = peerConnection
          .getSenders()
          .find((s) => s.track?.kind === 'video');
        if (videoSender) {
          const prevParams = videoSender.getParameters?.();
          await videoSender.replaceTrack(newTrack);
          if (prevParams?.encodings?.length && videoSender.setParameters) {
            videoSender.setParameters(prevParams).catch(() => {});
          }
        }
      }
      timing.replaceTrackDoneAt = performance.now();

      // Update existing MediaStream in-place (keeps audio track & video element stable)
      stopOldTrack();
      localStream.addTrack(newTrack);

      this.timings = [...this.timings.slice(-19), timing];

      return {
        ok: true,
        newTrack,
        facingMode: actualFacing,
        deviceId: newSettings.deviceId || targetDeviceId || null,
        timing,
      };
    } catch (err) {
      // Recover previous camera automatically so the call never loses video
      if (oldTrack && oldTrack.readyState === 'ended' && oldDeviceId) {
        try {
          const recovery = await this._getUserMediaWithTimeout(
            this._buildConstraints(currentFacing, oldDeviceId)
          );
          const recoveredTrack = recovery?.getVideoTracks?.()[0];
          if (recoveredTrack) {
            if (peerConnection) {
              const videoSender = peerConnection
                .getSenders()
                .find((s) => s.track?.kind === 'video');
              if (videoSender) await videoSender.replaceTrack(recoveredTrack);
            }
            localStream.addTrack(recoveredTrack);
          }
        } catch {
          // Best-effort recovery
        }
      }

      return {
        ok: false,
        error: err,
        permissionDenied:
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError',
        timing,
      };
    } finally {
      peerConnection?.removeEventListener?.('negotiationneeded', onNegotiationNeeded);
      this.isSwitching = false;
    }
  }

  dispose() {
    if (this.deviceChangeHandler && this.mediaDevices?.removeEventListener) {
      this.mediaDevices.removeEventListener('devicechange', this.deviceChangeHandler);
    }
    this.deviceChangeHandler = null;
    this.devices = [];
    this.frontDeviceId = null;
    this.rearDeviceId = null;
    this.initialized = false;
    this.isSwitching = false;
    this.canOpenConcurrent = null;
  }
}

export const cameraSwitcher = new CameraSwitcher();
export default cameraSwitcher;
