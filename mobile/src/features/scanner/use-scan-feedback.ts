import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { ScanFeedback, ScanTone } from './scan-service';

const BEEP = require('../../../assets/sounds/scan-beep.wav');

/**
 * Multi-sensory gate feedback: screen flash, beep and haptic. Audio/haptics are
 * best effort so a device with sound off can still scan.
 */
export function useScanFeedback() {
  const player = useAudioPlayer(BEEP);
  const [flash, setFlash] = useState<ScanTone | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
    return () => {
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
    };
  }, []);

  const later = useCallback((fn: () => void, delay: number) => {
    const timer = setTimeout(fn, delay);
    timers.current.push(timer);
  }, []);

  const beep = useCallback(() => {
    void player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => undefined);
  }, [player]);

  const play = useCallback(
    (feedback: ScanFeedback) => {
      setFlash(feedback.tone);
      later(() => setFlash(null), 320);

      for (let index = 0; index < feedback.beeps; index += 1) {
        later(beep, index * 180);
      }

      try {
        if (feedback.tone === 'success') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (feedback.tone === 'warning') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          later(() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }, 160);
        } else if (feedback.tone === 'error') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      } catch {
        // Haptics are optional; the colour flash still carries the result.
      }
    },
    [beep, later]
  );

  return { flash, play };
}
