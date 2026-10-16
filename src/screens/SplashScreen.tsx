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
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { radius } from '../constants/theme';

const logoSource = require('../../assets/Ap-Enterprises.jpeg');
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BAR_WIDTH = Math.min(320, Math.max(260, SCREEN_WIDTH - 64));

interface SplashScreenProps {
  onFinish?: () => void;
  navigation?: any;
  route?: any;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  // Master container entrance & exit
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  // Concentric orbital rotations
  const rotateOuterAnim = useRef(new Animated.Value(0)).current;
  const rotateInnerAnim = useRef(new Animated.Value(0)).current;
  const rotateCoreAnim = useRef(new Animated.Value(0)).current;

  // Pulse & soundwave radar ripples
  const ripple1Anim = useRef(new Animated.Value(0)).current;
  const ripple2Anim = useRef(new Animated.Value(0)).current;
  const auraPulseAnim = useRef(new Animated.Value(1)).current;
  const logoFloatAnim = useRef(new Animated.Value(0)).current;

  // Progress Bar & Shimmer
  const progressAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const beadPulseAnim = useRef(new Animated.Value(1)).current;

  const [percent, setPercent] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing Core Protocol...');

  useEffect(() => {
    // 1. Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true
      })
    ]).start();

    // 2. Triple concentric orbital rotations (Gyroscopic effect)
    Animated.loop(
      Animated.timing(rotateOuterAnim, {
        toValue: 1,
        duration: 6500,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();

    Animated.loop(
      Animated.timing(rotateInnerAnim, {
        toValue: 1,
        duration: 4200,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();

    Animated.loop(
      Animated.timing(rotateCoreAnim, {
        toValue: 1,
        duration: 2800,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();

    // 3. Staggered Sonar Radar Waves
    const startRipple = (anim: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true
          })
        ])
      ).start();
    };

    startRipple(ripple1Anim, 0);
    startRipple(ripple2Anim, 1100);

    // 4. Logo gentle floating bob
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoFloatAnim, {
          toValue: -7,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(logoFloatAnim, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    ).start();

    // 5. Ambient aura pulsing
    Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulseAnim, {
          toValue: 1.15,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(auraPulseAnim, {
          toValue: 0.92,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    ).start();

    // 6. Glowing leading bead pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(beadPulseAnim, {
          toValue: 1.35,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(beadPulseAnim, {
          toValue: 0.9,
          duration: 450,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    ).start();

    // 7. Shimmer light beam running across the bar
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: false
      })
    ).start();

    // 8. Progress percentage tracker & status messages
    const listenerId = progressAnim.addListener(({ value }) => {
      const p = Math.min(100, Math.round(value * 100));
      setPercent(p);

      if (p < 25) {
        setStatusMessage('Connecting to secure cloud nodes...');
      } else if (p < 55) {
        setStatusMessage('Synchronizing wholesale catalog & rates...');
      } else if (p < 85) {
        setStatusMessage('Validating merchant security certificates...');
      } else {
        setStatusMessage('Initialization complete. Welcome!');
      }
    });

    // 9. High-tech smooth progress fill over 2100ms
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2100,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false
    }).start(({ finished }) => {
      if (finished) {
        // Smooth exit fade out
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true
        }).start(() => {
          onFinish?.();
        });
      }
    });

    return () => {
      progressAnim.removeListener(listenerId);
    };
  }, [
    fadeAnim,
    scaleAnim,
    rotateOuterAnim,
    rotateInnerAnim,
    rotateCoreAnim,
    ripple1Anim,
    ripple2Anim,
    auraPulseAnim,
    logoFloatAnim,
    beadPulseAnim,
    shimmerAnim,
    progressAnim,
    onFinish
  ]);

  // Rotations
  const spinOuter = rotateOuterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  const spinInner = rotateInnerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg']
  });

  const spinCore = rotateCoreAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  // Sonar radar wave interpolations
  const ripple1Scale = ripple1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.85]
  });

  const ripple1Opacity = ripple1Anim.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0, 0.45, 0.15, 0]
  });

  const ripple2Scale = ripple2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.85]
  });

  const ripple2Opacity = ripple2Anim.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0, 0.45, 0.15, 0]
  });

  // Progress Bar Width
  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH]
  });

  // Glowing Head Bead Position
  const beadLeft = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, BAR_WIDTH - 12]
  });

  // Shimmer Translation
  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-80, BAR_WIDTH + 80]
  });

  return (
    <View style={styles.container}>
      {/* BACKGROUND AMBIENT RADIAL LIGHTS */}
      <View style={styles.ambientGoldGlow} />
      <View style={styles.ambientEmeraldGlow} />
      <View style={styles.ambientCyanGlow} />

      <Animated.View
        style={[
          styles.mainContent,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        {/* CENTERPIECE: RADAR WAVES + GYROSCOPIC ORBITAL RINGS + FLOATING LOGO */}
        <Animated.View style={[styles.centerpieceWrapper, { transform: [{ translateY: logoFloatAnim }] }]}>
          {/* Sonar Radar Waves */}
          <Animated.View
            style={[
              styles.radarRipple,
              {
                transform: [{ scale: ripple1Scale }],
                opacity: ripple1Opacity
              }
            ]}
          />
          <Animated.View
            style={[
              styles.radarRipple,
              {
                transform: [{ scale: ripple2Scale }],
                opacity: ripple2Opacity
              }
            ]}
          />

          {/* Glowing Aura Behind Logo */}
          <Animated.View
            style={[
              styles.auraCircle,
              {
                transform: [{ scale: auraPulseAnim }]
              }
            ]}
          />

          {/* Outer Ring with Golden Satellite Particle */}
          <Animated.View
            style={[
              styles.orbitalRingOuter,
              {
                transform: [{ rotate: spinOuter }]
              }
            ]}
          >
            <View style={styles.outerSatellite}>
              <View style={styles.satelliteSparkle} />
            </View>
          </Animated.View>

          {/* Inner Counter-Rotating Ring with Cyan Satellite */}
          <Animated.View
            style={[
              styles.orbitalRingInner,
              {
                transform: [{ rotate: spinInner }]
              }
            ]}
          >
            <View style={styles.innerSatellite} />
          </Animated.View>

          {/* Core Micro-Ring with Emerald Satellite */}
          <Animated.View
            style={[
              styles.orbitalRingCore,
              {
                transform: [{ rotate: spinCore }]
              }
            ]}
          >
            <View style={styles.coreSatellite} />
          </Animated.View>

          {/* Brand Logo Circular Glass Shield */}
          <View style={styles.logoBadgeContainer}>
            <Image source={logoSource} style={styles.logoImage} resizeMode="contain" />
            <View style={styles.logoSpecularHighlight} />
          </View>
        </Animated.View>

        {/* BRAND IDENTITY TITLES */}
        <View style={styles.brandBlock}>
          <Text style={styles.brandTitle}>EggKart</Text>

          <View style={styles.brandPill}>
            <MaterialCommunityIcons name="star-four-points" size={10} color="#F59E0B" />
            <Text style={styles.brandPillText}>AP ENTERPRISES • WHOLESALE</Text>
            <MaterialCommunityIcons name="star-four-points" size={10} color="#F59E0B" />
          </View>

          <Text style={styles.brandSub}>Commercial Poultry & Foodservice Distribution</Text>
        </View>

        {/* FANCY CYBER-NEON PROGRESS LOADER CARD */}
        <View style={[styles.fancyCard, { width: BAR_WIDTH }]}>
          {/* Header Row: Live Radar Dot + Status + Digital Percentage */}
          <View style={styles.cardHeaderRow}>
            <View style={styles.statusGroup}>
              <View style={styles.liveIndicatorRing}>
                <View style={styles.liveIndicatorDot} />
              </View>
              <Text style={styles.statusLabel} numberOfLines={1}>
                {statusMessage}
              </Text>
            </View>

            <View style={styles.digitalPercentBadge}>
              <Text style={styles.digitalPercentText}>{percent}%</Text>
            </View>
          </View>

          {/* Neo-Glow Progress Track */}
          <View style={styles.trackContainer}>
            <View style={styles.trackBackground}>
              {/* Active Gradient Fill Bar */}
              <Animated.View style={[styles.trackFill, { width: barWidth }]} />

              {/* Sweeping Shimmer Beam */}
              <Animated.View
                style={[
                  styles.shimmerRay,
                  {
                    transform: [{ translateX: shimmerTranslateX }]
                  }
                ]}
              />

              {/* Laser Notch Grid Overlay (10 Segments) */}
              <View style={styles.notchOverlay}>
                {Array.from({ length: 9 }).map((_, i) => (
                  <View key={i} style={styles.notchTick} />
                ))}
              </View>
            </View>

            {/* Glowing Leading Head Bead */}
            <Animated.View
              style={[
                styles.leadingBeadContainer,
                {
                  transform: [{ translateX: beadLeft }]
                }
              ]}
            >
              <Animated.View
                style={[
                  styles.leadingBeadCorona,
                  {
                    transform: [{ scale: beadPulseAnim }]
                  }
                ]}
              />
              <View style={styles.leadingBeadCore} />
            </Animated.View>
          </View>

          {/* 3 Step Milestone Nodes */}
          <View style={styles.milestoneGrid}>
            {/* Step 1: Gateway */}
            <View style={styles.milestoneNode}>
              <View
                style={[
                  styles.nodeCircle,
                  percent >= 30 && styles.nodeCircleActive
                ]}
              >
                <MaterialCommunityIcons
                  name={percent >= 30 ? 'check' : 'server-network'}
                  size={10}
                  color={percent >= 30 ? '#059669' : '#64748B'}
                />
              </View>
              <Text style={[styles.nodeText, percent >= 30 && styles.nodeTextActive]}>
                Gateway
              </Text>
            </View>

            {/* Connector Line 1 */}
            <View style={[styles.connectorLine, percent >= 45 && styles.connectorLineActive]} />

            {/* Step 2: Catalog */}
            <View style={styles.milestoneNode}>
              <View
                style={[
                  styles.nodeCircle,
                  percent >= 65 && styles.nodeCircleActive
                ]}
              >
                <MaterialCommunityIcons
                  name={percent >= 65 ? 'check' : 'layers-outline'}
                  size={10}
                  color={percent >= 65 ? '#059669' : '#64748B'}
                />
              </View>
              <Text style={[styles.nodeText, percent >= 65 && styles.nodeTextActive]}>
                Catalog
              </Text>
            </View>

            {/* Connector Line 2 */}
            <View style={[styles.connectorLine, percent >= 85 && styles.connectorLineActive]} />

            {/* Step 3: Verified */}
            <View style={styles.milestoneNode}>
              <View
                style={[
                  styles.nodeCircle,
                  percent >= 95 && styles.nodeCircleActive
                ]}
              >
                <MaterialCommunityIcons
                  name={percent >= 95 ? 'shield-check' : 'shield-outline'}
                  size={10}
                  color={percent >= 95 ? '#059669' : '#64748B'}
                />
              </View>
              <Text style={[styles.nodeText, percent >= 95 && styles.nodeTextActive]}>
                Ready
              </Text>
            </View>
          </View>

          {/* Diagnostics Meta Bar */}
          <View style={styles.diagnosticsRow}>
            <View style={styles.diagItem}>
              <MaterialCommunityIcons name="flash" size={10} color="#10B981" />
              <Text style={styles.diagText}>24ms PING</Text>
            </View>
            <View style={styles.diagDivider} />
            <View style={styles.diagItem}>
              <MaterialCommunityIcons name="lock" size={10} color="#38BDF8" />
              <Text style={styles.diagText}>TLS 1.3</Text>
            </View>
            <View style={styles.diagDivider} />
            <View style={styles.diagItem}>
              <MaterialCommunityIcons name="shield-check" size={10} color="#F59E0B" />
              <Text style={styles.diagText}>SECURE B2B</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#060913',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'hidden'
  },
  ambientGoldGlow: {
    position: 'absolute',
    top: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(245, 158, 11, 0.09)',
    transform: [{ scaleX: 1.5 }]
  },
  ambientEmeraldGlow: {
    position: 'absolute',
    bottom: -110,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    transform: [{ scaleX: 1.4 }]
  },
  ambientCyanGlow: {
    position: 'absolute',
    left: -120,
    top: '35%',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(56, 189, 248, 0.05)'
  },
  mainContent: {
    alignItems: 'center',
    width: '100%',
    zIndex: 10
  },
  centerpieceWrapper: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 16
  },
  radarRipple: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    backgroundColor: 'rgba(245, 158, 11, 0.03)'
  },
  auraCircle: {
    position: 'absolute',
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(245, 158, 11, 0.24)',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.9,
    shadowRadius: 32,
    elevation: 12
  },
  orbitalRingOuter: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    alignItems: 'center',
    justifyContent: 'flex-start'
  },
  outerSatellite: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
    marginTop: -4,
    shadowColor: '#F59E0B',
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  satelliteSparkle: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF'
  },
  orbitalRingInner: {
    position: 'absolute',
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 1.2,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    alignItems: 'center',
    justifyContent: 'flex-end'
  },
  innerSatellite: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#38BDF8',
    marginBottom: -3,
    shadowColor: '#38BDF8',
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 5
  },
  orbitalRingCore: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    alignItems: 'flex-start',
    justifyContent: 'center'
  },
  coreSatellite: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
    marginLeft: -2.5,
    shadowColor: '#10B981',
    shadowOpacity: 1,
    shadowRadius: 5,
    elevation: 4
  },
  logoBadgeContainer: {
    width: 92,
    height: 92,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
    position: 'relative'
  },
  logoImage: {
    width: '100%',
    height: '100%'
  },
  logoSpecularHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'rgba(255, 255, 255, 0.15)'
  },
  brandBlock: {
    alignItems: 'center',
    gap: 7,
    marginBottom: 22
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    textAlign: 'center'
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)'
  },
  brandPillText: {
    color: '#FDE68A',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2
  },
  brandSub: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center'
  },
  fancyCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    marginRight: 8
  },
  liveIndicatorRing: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  liveIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4
  },
  statusLabel: {
    color: '#E2E8F0',
    fontSize: 11.5,
    fontWeight: '600'
  },
  digitalPercentBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)'
  },
  digitalPercentText: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '900',
    fontVariant: ['tabular-nums']
  },
  trackContainer: {
    width: '100%',
    position: 'relative',
    height: 14,
    justifyContent: 'center'
  },
  trackBackground: {
    width: '100%',
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    position: 'relative'
  },
  trackFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: radius.pill,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6
  },
  shimmerRay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    transform: [{ skewX: '-25deg' }]
  },
  notchOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center'
  },
  notchTick: {
    width: 1,
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.4)'
  },
  leadingBeadContainer: {
    position: 'absolute',
    top: 1,
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  leadingBeadCorona: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.35)',
    shadowColor: '#F59E0B',
    shadowOpacity: 1,
    shadowRadius: 8
  },
  leadingBeadCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOpacity: 1,
    shadowRadius: 5,
    elevation: 8
  },
  milestoneGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)'
  },
  milestoneNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  connectorLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 4
  },
  connectorLineActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.4)'
  },
  nodeCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)'
  },
  nodeCircleActive: {
    backgroundColor: '#10B981',
    borderColor: '#34D399',
    shadowColor: '#10B981',
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4
  },
  nodeText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700'
  },
  nodeTextActive: {
    color: '#34D399'
  },
  diagnosticsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)'
  },
  diagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  diagText: {
    color: '#64748B',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5
  },
  diagDivider: {
    width: 1,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)'
  }
});
