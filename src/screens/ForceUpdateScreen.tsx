import React, { useEffect } from 'react';
import {
  BackHandler,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppVersionConfig } from '../utils/appVersion';
import { radius } from '../constants/theme';

const logoSource = require('../../assets/Ap-Enterprises.jpeg');

interface ForceUpdateScreenProps {
  config: AppVersionConfig | null;
  installedVersion: string;
  onRecheck?: () => void;
}

export const ForceUpdateScreen: React.FC<ForceUpdateScreenProps> = ({
  config,
  installedVersion,
  onRecheck
}) => {
  // Prevent Android hardware back button from bypassing this screen
  useEffect(() => {
    const onBackPress = () => {
      BackHandler.exitApp();
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, []);

  const handleOpenPlayStore = async () => {
    const playStoreAppUrl =
      config?.playStoreUrl || 'market://details?id=com.apenterprises.b2b';
    const playStoreWebUrl =
      config?.playStoreWebUrl || 'https://play.google.com/store/apps/details?id=com.apenterprises.b2b';

    try {
      const supported = await Linking.canOpenURL(playStoreAppUrl);
      if (supported) {
        await Linking.openURL(playStoreAppUrl);
      } else {
        await Linking.openURL(playStoreWebUrl);
      }
    } catch {
      await Linking.openURL(playStoreWebUrl);
    }
  };

  const releaseNotes = config?.releaseNotes || [
    'Critical security and communication upgrades',
    'Streamlined startup with clean minimalist loader',
    'Official business email verification & order sync'
  ];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
        {/* Brand Icon Shield */}
        <View style={styles.logoWrap}>
          <Image source={logoSource} style={styles.logoImage} resizeMode="contain" />
        </View>

        {/* Urgent Alert Badge */}
        <View style={styles.alertBadge}>
          <MaterialCommunityIcons name="alert-decagram" size={15} color="#DC2626" />
          <Text style={styles.alertBadgeText}>UPDATE REQUIRED TO CONTINUE</Text>
        </View>

        {/* Title & Description */}
        <Text style={styles.title}>{config?.title || 'Update Required'}</Text>
        <Text style={styles.subtitle}>
          {config?.message ||
            'A mandatory update is available for EggKart. To continue using the application, placing wholesale orders, and viewing real-time rates, please update to the latest version.'}
        </Text>

        {/* Version Difference Cards */}
        <View style={styles.versionRow}>
          <View style={styles.versionCard}>
            <Text style={styles.versionLabel}>YOUR VERSION</Text>
            <Text style={styles.versionOld}>v{installedVersion}</Text>
          </View>
          <MaterialCommunityIcons name="arrow-right-bold" size={20} color="#F59E0B" />
          <View style={[styles.versionCard, styles.versionCardActive]}>
            <Text style={[styles.versionLabel, styles.versionLabelActive]}>LATEST REQUIRED</Text>
            <Text style={styles.versionNew}>v{config?.minVersion || '1.0.1'}</Text>
          </View>
        </View>

        {/* What's New Box */}
        <View style={styles.notesBox}>
          <Text style={styles.notesTitle}>What&apos;s new in this update:</Text>
          {releaseNotes.map((note, index) => (
            <View key={index} style={styles.noteItem}>
              <MaterialCommunityIcons name="check-circle" size={16} color="#10B981" />
              <Text style={styles.noteText}>{note}</Text>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsBlock}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleOpenPlayStore}
            activeOpacity={0.88}
          >
            <MaterialCommunityIcons name="google-play" size={22} color="#0B0F19" />
            <Text style={styles.primaryBtnText}>Update on Google Play</Text>
          </TouchableOpacity>

          {onRecheck && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={onRecheck}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="refresh" size={18} color="#94A3B8" />
              <Text style={styles.secondaryBtnText}>I Have Already Updated (Recheck)</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.exitBtn}
            onPress={() => BackHandler.exitApp()}
            activeOpacity={0.7}
          >
            <Text style={styles.exitBtnText}>Exit App</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19'
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48
  },
  logoWrap: {
    width: 90,
    height: 90,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 20
  },
  logoImage: {
    width: '100%',
    height: '100%'
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.35)',
    marginBottom: 16
  },
  alertBadgeText: {
    color: '#F87171',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1
  },
  title: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 10
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 8
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
    width: '100%'
  },
  versionCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  versionCardActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.35)'
  },
  versionLabel: {
    color: '#64748B',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4
  },
  versionLabelActive: {
    color: '#F59E0B'
  },
  versionOld: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '800'
  },
  versionNew: {
    color: '#FDE68A',
    fontSize: 15,
    fontWeight: '900'
  },
  notesBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 28,
    gap: 10
  },
  notesTitle: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  noteText: {
    color: '#CBD5E1',
    fontSize: 12,
    flex: 1,
    lineHeight: 18
  },
  actionsBlock: {
    width: '100%',
    gap: 12,
    alignItems: 'center'
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F59E0B',
    paddingVertical: 15,
    borderRadius: radius.pill,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6
  },
  primaryBtnText: {
    color: '#0B0F19',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.3
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16
  },
  secondaryBtnText: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '700'
  },
  exitBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16
  },
  exitBtnText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600'
  }
});
