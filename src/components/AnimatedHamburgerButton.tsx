import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle
} from 'react-native';
import { colors } from '../constants/theme';

export interface AnimatedHamburgerButtonProps {
  isOpen: boolean;
  onPress: () => void;
  color?: string;
  activeColor?: string;
  backgroundColor?: string;
  activeBackgroundColor?: string;
  borderColor?: string;
  activeBorderColor?: string;
  size?: number;
  lineWidth?: number;
  lineHeight?: number;
  lineSpacing?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const AnimatedHamburgerButton: React.FC<AnimatedHamburgerButtonProps> = ({
  isOpen,
  onPress,
  color = colors.navy,
  activeColor = colors.primary,
  backgroundColor = colors.card,
  activeBackgroundColor = '#EFF6FF',
  borderColor = colors.borderLight,
  activeBorderColor = '#BFDBFE',
  size = 38,
  lineWidth = 18,
  lineHeight = 2.2,
  lineSpacing = 5.5,
  accessibilityLabel,
  style,
  testID = 'animated-hamburger-btn'
}) => {
  const anim = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const zeroVal = useRef(new Animated.Value(0)).current;

  // Animate transition when isOpen state changes (200-300ms ease-in-out)
  useEffect(() => {
    Animated.timing(anim, {
      toValue: isOpen ? 1 : 0,
      duration: 260,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true
    }).start();
  }, [isOpen, anim]);

  // Subtle press / scale micro-interaction
  const handlePressIn = () => {
    Animated.timing(pressScale, {
      toValue: 0.9,
      duration: 80,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      tension: 250,
      useNativeDriver: true
    }).start();
  };

  // Top Line: moves to center and rotates +45deg into upper cross diagonal
  const topTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-lineSpacing, 0]
  });
  const topRotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

  // Middle Line: smoothly fades and scales out horizontally
  const middleOpacity = anim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [1, 0.1, 0]
  });
  const middleScaleX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0]
  });

  // Bottom Line: moves to center and rotates -45deg into lower cross diagonal
  const bottomTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [lineSpacing, 0]
  });
  const bottomRotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-45deg']
  });

  // Active background & line color opacity crossfades (native driver supported)
  const activeOverlayOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1]
  });
  const inactiveOverlayOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0]
  });

  const boxSize = 24;
  const leftPos = (boxSize - lineWidth) / 2;
  const topPos = (boxSize - lineHeight) / 2;

  const renderLine = (
    translateY: Animated.AnimatedInterpolation<number | string>,
    rotate?: Animated.AnimatedInterpolation<string>,
    opacity?: Animated.AnimatedInterpolation<number>,
    scaleX?: Animated.AnimatedInterpolation<number>
  ) => {
    const transform: any[] = [{ translateY }];
    if (rotate) transform.push({ rotate });
    if (scaleX) transform.push({ scaleX });

    return (
      <Animated.View
        style={[
          styles.lineWrap,
          {
            width: lineWidth,
            height: lineHeight,
            left: leftPos,
            top: topPos,
            borderRadius: lineHeight / 2,
            opacity: opacity ?? 1,
            transform
          }
        ]}
      >
        {/* Inactive line color */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: color,
              borderRadius: lineHeight / 2,
              opacity: inactiveOverlayOpacity
            }
          ]}
        />
        {/* Active line color */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: activeColor,
              borderRadius: lineHeight / 2,
              opacity: activeOverlayOpacity
            }
          ]}
        />
      </Animated.View>
    );
  };

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || (isOpen ? 'Close sidebar menu' : 'Open sidebar menu')}
      accessibilityState={{ expanded: isOpen }}
    >
      <Animated.View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            backgroundColor,
            borderColor,
            transform: [{ scale: pressScale }]
          },
          style
        ]}
      >
        {/* Active background & border overlay for seamless color transition */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.activeOverlay,
            {
              backgroundColor: activeBackgroundColor,
              borderColor: activeBorderColor,
              opacity: activeOverlayOpacity
            }
          ]}
        />

        {/* 3 morphing lines */}
        <View style={[styles.iconBox, { width: boxSize, height: boxSize }]} pointerEvents="none">
          {renderLine(topTranslateY, topRotate)}
          {renderLine(zeroVal, undefined, middleOpacity, middleScaleX)}
          {renderLine(bottomTranslateY, bottomRotate)}
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
    overflow: 'hidden',
    position: 'relative'
  },
  activeOverlay: {
    borderRadius: 10,
    borderWidth: 1
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  lineWrap: {
    position: 'absolute',
    overflow: 'hidden'
  }
});
