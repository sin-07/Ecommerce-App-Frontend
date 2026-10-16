import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { radius } from '../constants/theme';

const logoSource = require('../../assets/Ap-Enterprises.jpeg');

interface SplashScreenProps {
  onFinish?: () => void;
  navigation?: any;
  route?: any;
}

const BAR_WIDTH = 270;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;

  const [percent, setPercent] = useState(0);
  const [statusText, setStatusText] = useState('Starting EggKart...');

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 40,
        useNativeDriver: true
      })
    ]).start();

    // Pulse glow animation on the logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 900,
          useNativeDriver: true
        })
      ])
    ).start();

    // Listener to update status text and percentage smoothly
    const listenerId = progressAnim.addListener(({ value }) => {
      const p = Math.min(100, Math.round(value * 100));
      setPercent(p);
      if (p < 25) {
        setStatusText('Starting EggKart portal...');
      } else if (p < 60) {
        setStatusText('Loading wholesale catalog...');
      } else if (p < 90) {
        setStatusText('Connecting services...');
      } else {
        setStatusText('Ready! Welcome.');
      }
    });

    // Smoothly animate loader bar from 0% to 100%
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1800,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false
    }).start(({ finished }) => {
      if (finished) {
        setTimeout(() => {
          onFinish?.();
        }, 220);
      }
    });

    return () => {
      progressAnim.removeListener(listenerId);
    };
  }, [fadeAnim, scaleAnim, progressAnim, glowAnim, onFinish]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH]
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.brandWrap, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <Animated.View style={[styles.logoCircle, { opacity: glowAnim }]}>
          <Image source={logoSource} style={styles.logoImage} resizeMode="contain" />
        </Animated.View>

        <Text style={styles.title}>EggKart by AP Enterprises</Text>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>FARM FRESH EGGS & BEVERAGES WHOLESALE</Text>
        </View>

        <Text style={styles.subtitle}>Direct Commercial B2B Supply & Distribution</Text>

        {/* ANIMATED LOADER BAR SECTION */}
        <View style={styles.loaderSection}>
          <View style={styles.loaderTrack}>
            <Animated.View style={[styles.loaderFill, { width: barWidth }]} />
          </View>

          <View style={styles.loaderMeta}>
            <Text style={styles.statusText}>{statusText}</Text>
            <Text style={styles.percentText}>{percent}%</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  brandWrap: {
    alignItems: 'center',
    width: '100%',
    gap: 12
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12
  },
  logoImage: {
    width: '100%',
    height: '100%'
  },
  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -0.4,
    textAlign: 'center'
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)'
  },
  badgeText: {
    color: '#F1F5F9',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 16
  },
  loaderSection: {
    width: BAR_WIDTH,
    alignItems: 'center',
    marginTop: 18
  },
  loaderTrack: {
    width: BAR_WIDTH,
    height: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)'
  },
  loaderFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: radius.pill,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 6
  },
  loaderMeta: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 9
  },
  statusText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600'
  },
  percentText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5
  }
});
