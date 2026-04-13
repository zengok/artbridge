import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';

interface VideoPlayerProps {
  uri: string;
  thumbnailUri?: string;
  style?: ViewStyle;
  autoPlay?: boolean;
  showControls?: boolean;
  resizeMode?: ResizeMode;
  onLoad?: () => void;
  onError?: (error: string) => void;
}

export default function VideoPlayer({
  uri,
  thumbnailUri,
  style,
  autoPlay = false,
  showControls = true,
  resizeMode = ResizeMode.CONTAIN,
  onLoad,
  onError,
}: VideoPlayerProps) {
  const videoRef = useRef<Video>(null);
  const [status, setStatus] = useState<AVPlaybackStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isPlaying = status?.isLoaded ? status.isPlaying : false;
  const isLoaded = status?.isLoaded ?? false;
  const positionMs = status?.isLoaded ? status.positionMillis : 0;
  const durationMs = status?.isLoaded ? (status.durationMillis ?? 0) : 0;

  const handlePlaybackStatusUpdate = useCallback((s: AVPlaybackStatus) => {
    setStatus(s);
    if (s.isLoaded) {
      setLoading(false);
      onLoad?.();
    }
    if (!s.isLoaded && s.error) {
      setError(s.error);
      setLoading(false);
      onError?.(s.error);
    }
  }, [onLoad, onError]);

  const togglePlay = async () => {
    if (!videoRef.current || !isLoaded) return;
    if (isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      // Eğer video bittiyse baştan başlat
      if (status?.isLoaded && status.didJustFinish) {
        await videoRef.current.replayAsync();
      } else {
        await videoRef.current.playAsync();
      }
    }
  };

  const formatTime = (ms: number) => {
    const secs = Math.floor(ms / 1000);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercent = durationMs > 0 ? (positionMs / durationMs) * 100 : 0;

  if (error) {
    return (
      <View style={[styles.container, style, styles.errorContainer]}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>Video yüklenemedi</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Video
        ref={videoRef}
        source={{ uri }}
        style={styles.video}
        resizeMode={resizeMode}
        shouldPlay={autoPlay}
        isLooping={false}
        isMuted={false}
        usePoster={!!thumbnailUri}
        posterSource={thumbnailUri ? { uri: thumbnailUri } : undefined}
        posterStyle={styles.video}
        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
      />

      {/* Loading göstergesi */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      )}

      {/* Kontroller */}
      {showControls && isLoaded && (
        <TouchableOpacity
          style={styles.controlsOverlay}
          onPress={togglePlay}
          activeOpacity={0.9}
        >
          {/* Merkez oynat/durdur butonu */}
          {!isPlaying && (
            <View style={styles.playButton}>
              <Text style={styles.playButtonIcon}>▶</Text>
            </View>
          )}

          {/* Alt kontrol çubuğu */}
          <View style={styles.bottomBar}>
            <TouchableOpacity onPress={togglePlay} style={styles.playPauseSmall}>
              <Text style={styles.playPauseIcon}>{isPlaying ? '⏸' : '▶️'}</Text>
            </TouchableOpacity>

            {/* Zaman */}
            <Text style={styles.timeText}>
              {formatTime(positionMs)} / {formatTime(durationMs)}
            </Text>

            {/* Progress bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${progressPercent}%` as any }]}
                />
              </View>
            </View>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonIcon: {
    fontSize: 52,
    color: 'rgba(255,255,255,0.85)',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 8,
    backgroundColor: 'rgba(0,0,0,0.45)',
    gap: 8,
  },
  playPauseSmall: {
    width: 28,
    alignItems: 'center',
  },
  playPauseIcon: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  timeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    minWidth: 70,
  },
  progressContainer: {
    flex: 1,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  errorIcon: { fontSize: 32, marginBottom: 8 },
  errorText: { color: '#AAAAAA', fontSize: 14 },
});
