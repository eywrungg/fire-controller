// components/SplashScreen.tsx
// PyroWatch animated loading screen
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const { width, height } = Dimensions.get('window');

type Props = { onFinish: () => void };

export function SplashScreen({ onFinish }: Props) {
  // Animation values
  const logoScale    = useRef(new Animated.Value(0.4)).current;
  const logoOpacity  = useRef(new Animated.Value(0)).current;
  const ringScale1   = useRef(new Animated.Value(0)).current;
  const ringOpacity1 = useRef(new Animated.Value(0)).current;
  const ringScale2   = useRef(new Animated.Value(0)).current;
  const ringOpacity2 = useRef(new Animated.Value(0)).current;
  const textOpacity  = useRef(new Animated.Value(0)).current;
  const textY        = useRef(new Animated.Value(20)).current;
  const subOpacity   = useRef(new Animated.Value(0)).current;
  const barWidth     = useRef(new Animated.Value(0)).current;
  const exitOpacity  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const sequence = Animated.sequence([
      // Phase 1: Logo appears with scale
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1, useNativeDriver: true,
          tension: 60, friction: 8,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1, duration: 500, useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
      ]),

      // Phase 2: Ripple rings expand
      Animated.parallel([
        Animated.timing(ringScale1, {
          toValue: 1, duration: 600, useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(ringOpacity1, {
          toValue: 1, duration: 200, useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(ringOpacity1, {
          toValue: 0, duration: 400, useNativeDriver: true,
        }),
        Animated.timing(ringScale2, {
          toValue: 1, duration: 600, useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(ringOpacity2, {
          toValue: 0.5, duration: 200, useNativeDriver: true,
        }),
      ]),
      Animated.timing(ringOpacity2, {
        toValue: 0, duration: 300, useNativeDriver: true,
      }),

      // Phase 3: Text slides up
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1, duration: 400, useNativeDriver: true,
        }),
        Animated.timing(textY, {
          toValue: 0, duration: 400, useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5)),
        }),
      ]),

      // Phase 4: Subtitle + loading bar
      Animated.parallel([
        Animated.timing(subOpacity, {
          toValue: 1, duration: 300, useNativeDriver: true,
        }),
        Animated.timing(barWidth, {
          toValue: 1, duration: 1200, useNativeDriver: false,
          easing: Easing.inOut(Easing.ease),
        }),
      ]),

      // Phase 5: Hold then fade out
      Animated.delay(300),
      Animated.timing(exitOpacity, {
        toValue: 0, duration: 500, useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }),
    ]);
    sequence.start(({ finished }) => { if (finished) onFinish(); });
    return () => sequence.stop();
  }, [barWidth, exitOpacity, logoOpacity, logoScale, onFinish, ringOpacity1, ringOpacity2, ringScale1, ringScale2, subOpacity, textOpacity, textY]);

  const barInterpolated = barWidth.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[s.root, { opacity: exitOpacity }]}>
      {/* Background image */}
      <Image
        source={require('../assets/images/splash.png')}
        style={s.bg}
        resizeMode="cover"
      />

      {/* Overlay */}
      <View style={s.overlay} />

      {/* Ring 1 */}
      <Animated.View style={[s.ring, {
        opacity: ringOpacity1,
        transform: [{ scale: ringScale1.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.2] }) }],
      }]} />

      {/* Ring 2 */}
      <Animated.View style={[s.ring, s.ring2, {
        opacity: ringOpacity2,
        transform: [{ scale: ringScale2.interpolate({ inputRange: [0, 1], outputRange: [0.3, 3] }) }],
      }]} />

      {/* Center content */}
      <View style={s.center}>
        {/* Logo icon */}
        <Animated.Image
          source={require('../assets/images/logo.png')}
          style={[s.icon, {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          }]}
          resizeMode="contain"
        />

        {/* App name */}
        <Animated.View style={[s.titleWrap, {
          opacity: textOpacity,
          transform: [{ translateY: textY }],
        }]}>
          <Text style={s.titlePyro}>PYRO</Text>
          <Text style={s.titleWatch}>WATCH</Text>
        </Animated.View>

        {/* Subtitle */}
        <Animated.Text style={[s.subtitle, { opacity: subOpacity }]}>
          FIRE DETECTION SYSTEM
        </Animated.Text>

        {/* Loading bar */}
        <Animated.View style={[s.barWrap, { opacity: subOpacity }]}>
          <View style={s.barTrack}>
            <Animated.View style={[s.barFill, { width: barInterpolated }]} />
          </View>
          <Text style={s.barLabel}>INITIALIZING...</Text>
        </Animated.View>
      </View>

      {/* Bottom version */}
      <Animated.Text style={[s.version, { opacity: subOpacity }]}>
        v1.0.0
      </Animated.Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    width,
    height,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4, 7, 14, 0.55)',
  },

  ring: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    borderWidth: 1.5,
    borderColor: '#ffaa00',
  },
  ring2: {
    borderColor: '#ff2244',
    borderWidth: 1,
  },

  center: {
    alignItems: 'center',
    gap: 8,
  },

  icon: {
    width: 120,
    height: 120,
    marginBottom: 8,
  },

  titleWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  titlePyro: {
    fontFamily: 'Courier New',
    fontSize: 42,
    fontWeight: '700',
    color: '#ffaa00',
    letterSpacing: 6,
  },
  titleWatch: {
    fontFamily: 'Courier New',
    fontSize: 42,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 6,
  },

  subtitle: {
    fontFamily: 'Courier New',
    fontSize: 10,
    color: '#ffaa00',
    letterSpacing: 4,
    opacity: 0.8,
    marginTop: 4,
  },

  barWrap: {
    alignItems: 'center',
    gap: 8,
    marginTop: 32,
    width: 220,
  },
  barTrack: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(255,170,0,0.15)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#ffaa00',
    borderRadius: 1,
    shadowColor: '#ffaa00',
    shadowOpacity: 0,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  barLabel: {
    fontFamily: 'Courier New',
    fontSize: 8,
    color: '#ffaa00',
    letterSpacing: 3,
    opacity: 0.5,
  },

  version: {
    position: 'absolute',
    bottom: 40,
    fontFamily: 'Courier New',
    fontSize: 9,
    color: 'rgba(255,170,0,0.3)',
    letterSpacing: 2,
  },
});
