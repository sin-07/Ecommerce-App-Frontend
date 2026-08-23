import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, shadows } from '../constants/theme';
import { haptics } from '../utils/haptics';
import { toast, ToastType } from '../utils/toast';

type ToastState = {
  visible: boolean;
  message: string;
  title?: string;
  type: ToastType;
};

const config: Record<
  ToastType,
  {
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    color: string;
    bg: string;
    border: string;
    label: string;
  }
> = {
  success: {
    icon: 'check-circle',
    color: colors.success,
    bg: colors.successSurface,
    border: colors.successBorder,
    label: 'Success'
  },
  error: {
    icon: 'close-circle',
    color: colors.danger,
    bg: colors.dangerSurface,
    border: colors.dangerBorder,
    label: 'Action Notice'
  },
  warning: {
    icon: 'alert-circle',
    color: '#B45309',
    bg: colors.warningSurface,
    border: colors.warningBorder,
    label: 'Attention Required'
  },
  info: {
    icon: 'information',
    color: colors.primary,
    bg: colors.infoSurface,
    border: colors.infoBorder,
    label: 'EggKart by AP Enterprises'
  }
};

export const ToastHost: React.FC = () => {
  const [state, setState] = useState<ToastState>({
    visible: false,
    message: '',
    type: 'info'
  });

  const scale = useRef(new Animated.Value(0.3)).current;
  const iconScale = useRef(new Animated.Value(0.4)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDismissing = useRef(false);

  const dismiss = () => {
    if (isDismissing.current) return;
    isDismissing.current = true;
    if (timer.current) clearTimeout(timer.current);

    // Bubbly pop-out disappearance: slight expand anticipation -> fast shrink pop
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.07,
        duration: 70,
        useNativeDriver: true
      }),
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0.25,
          duration: 160,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true
        }),
        Animated.timing(iconScale, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true
        })
      ])
    ]).start(() => {
      isDismissing.current = false;
      setState((prev) => ({ ...prev, visible: false }));
    });
  };

  useEffect(() => {
    const unsubscribe = toast.subscribe(({ message, type = 'info', title }) => {
      if (timer.current) clearTimeout(timer.current);
      isDismissing.current = false;

      setState({ visible: true, message, type, title });

      // Trigger subtle haptic on bubble pop-in
      if (type === 'success') {
        haptics.successNotification();
      } else if (type === 'error') {
        haptics.errorNotification();
      } else {
        haptics.lightImpact();
      }

      // Reset values for bubbly spring entrance
      scale.setValue(0.3);
      iconScale.setValue(0.4);
      opacity.setValue(0);

      Animated.parallel([
        // Bubbly spring overshoot entrance
        Animated.spring(scale, {
          toValue: 1,
          friction: 4.8,
          tension: 90,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true
        }),
        // Staggered icon pop animation
        Animated.sequence([
          Animated.delay(60),
          Animated.spring(iconScale, {
            toValue: 1,
            friction: 3.8,
            tension: 110,
            useNativeDriver: true
          })
        ])
      ]).start();

      timer.current = setTimeout(dismiss, 3600);
    });

    return () => {
      unsubscribe();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [opacity, scale, iconScale]);

  if (!state.visible) return null;

  const visual = config[state.type];

  return (
    <View style={styles.hostOverlay} pointerEvents="box-none">
      {/* Centered touch-dismiss focus backdrop */}
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
      </Animated.View>

      {/* Bubbly Animated Center Popup */}
      <Animated.View
        style={[
          styles.toastCard,
          {
            backgroundColor: visual.bg,
            borderColor: visual.border,
            opacity,
            transform: [{ scale }]
          }
        ]}
      >
        <Pressable style={styles.cardInner} onPress={dismiss}>
          {/* Bubbly Animated Icon Badge */}
          <Animated.View
            style={[
              styles.iconWrap,
              {
                backgroundColor: colors.card,
                borderColor: visual.border,
                transform: [{ scale: iconScale }]
              }
            ]}
          >
            <MaterialCommunityIcons name={visual.icon} size={26} color={visual.color} />
          </Animated.View>

          {/* Text Content */}
          <View style={styles.copy}>
            <Text style={styles.title}>{state.title || visual.label}</Text>
            <Text style={styles.message} numberOfLines={4} selectable>
              {state.message}
            </Text>
          </View>

          {/* Quick Close Button */}
          <Pressable
            accessibilityLabel="Dismiss notification"
            onPress={dismiss}
            style={styles.close}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </Pressable>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  hostOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999999,
    elevation: 999999,
    padding: 20
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.35)'
  },
  toastCard: {
    width: '100%',
    maxWidth: 380,
    minHeight: 74,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    ...shadows.modal
  },
  cardInner: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm
  },
  copy: {
    flex: 1,
    gap: 3
  },
  title: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: -0.2
  },
  message: {
    color: colors.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600'
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.75)'
  }
});
