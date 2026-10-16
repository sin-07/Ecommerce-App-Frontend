import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View
} from 'react-native';

const logoSource = require('../../assets/Ap-Enterprises.jpeg');
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BAR_WIDTH = Math.min(220, Math.round(SCREEN_WIDTH * 0.58));

interface SplashScreenProps {
  onFinish?: () => void;
  navigation?: any;
  route?: any;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    // 1. Smooth entrance fade
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true
    }).start();

    // 2. Percentage counter listener
    const listenerId = progressAnim.addListener(({ value }) => {
      setPercent(Math.min(100, Math.round(value * 100)));
    });

    // 3. Minimalist fluid progress bar animation (1400ms)
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1400,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      useNativeDriver: false
    }).start(({ finished }) => {
      if (finished) {
        // Subtle exit transition
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true
        }).start(() => {
          onFinish?.();
        });
      }
    });

    return () => {
      progressAnim.removeListener(listenerId);
    };
  }, [fadeAnim, progressAnim, onFinish]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH]
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Minimalist Logo */}
        <View style={styles.logoWrap}>
          <Image source={logoSource} style={styles.logoImage} resizeMode="contain" />
        </View>

        {/* Clean Typography */}
        <View style={styles.brandGroup}>
          <Text style={styles.brandTitle}>EggKart</Text>
          <Text style={styles.brandSubtitle}>AP ENTERPRISES</Text>
        </View>

        {/* Minimalist Slim Progress Bar */}
        <View style={styles.loaderWrap}>
          <View style={[styles.barTrack, { width: BAR_WIDTH }]}>
            <Animated.View style={[styles.barFill, { width: barWidth }]} />
          </View>
          <Text style={styles.percentText}>{percent}%</Text>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  logoWrap: {
    width: 84,
    height: 84,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)'
  },
  logoImage: {
    width: '100%',
    height: '100%'
  },
  brandGroup: {
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 28,
    gap: 4
  },
  brandTitle: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4
  },
  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.6
  },
  loaderWrap: {
    alignItems: 'center',
    gap: 10
  },
  barTrack: {
    height: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 2,
    overflow: 'hidden'
  },
  barFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 2
  },
  percentText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums']
  }
});
