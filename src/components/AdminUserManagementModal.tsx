import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api, getCleanErrorMessage } from '../constants/api';
import { radius, shadows } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { haptics } from '../utils/haptics';
import { toast } from '../utils/toast';

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  role: string;
  isActive: boolean;
  createdAt?: string;
}

interface Props {
  visible: boolean;
  users: AdminUser[];
  onClose: () => void;
  onRefreshUsers: () => void;
}

type RoleFilter = 'all' | 'buyer' | 'seller' | 'admin';

export const AdminUserManagementModal: React.FC<Props> = ({
  visible,
  users,
  onClose,
  onRefreshUsers
}) => {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.companyName || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, search]);

  const handleToggleStatus = async (user: AdminUser) => {
    setTogglingId(user._id);
    haptics.mediumImpact();
    try {
      await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      haptics.successNotification();
      toast.show(
        user.isActive ? `Paused access for ${user.name}` : `Restored access for ${user.name}`,
        'success'
      );
      onRefreshUsers();
    } catch (err: any) {
      haptics.errorNotification();
      toast.show(getCleanErrorMessage(err, 'Failed to update user status'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const getRoleTone = (role: string) => {
    switch (role) {
      case 'admin':
        return { bg: colors.dangerSurface, text: colors.danger, border: colors.dangerBorder, label: 'ADMIN' };
      case 'seller':
        return { bg: colors.warningSurface, text: colors.citrus, border: colors.warningBorder, label: 'SELLER' };
      default:
        return { bg: colors.infoSurface, text: colors.primary, border: colors.infoBorder, label: 'BUYER' };
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.modalCard,
            { backgroundColor: colors.card, borderColor: colors.border }
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* MODAL HEADER */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: colors.infoSurface }]}>
                <MaterialCommunityIcons name="account-group" size={22} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.modalTitle, { color: colors.navy }]}>Customer & User Directory</Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  {users.length} registered wholesale accounts
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* SEARCH INPUT */}
          <View style={[styles.searchBox, { backgroundColor: '#F8FAFC', borderColor: colors.border }]}>
            <MaterialCommunityIcons name="magnify" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.navy }]}
              placeholder="Search by name, company, email or phone..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={6}>
                <MaterialCommunityIcons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* ROLE FILTER PILLS */}
          <View style={styles.filterRow}>
            {(['all', 'buyer', 'seller', 'admin'] as RoleFilter[]).map((role) => (
              <TouchableOpacity
                key={role}
                style={[
                  styles.filterPill,
                  { backgroundColor: '#F1F5F9', borderColor: colors.border },
                  roleFilter === role && [styles.filterPillActive, { backgroundColor: colors.primary }]
                ]}
                onPress={() => {
                  haptics.selection();
                  setRoleFilter(role);
                }}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: roleFilter === role ? '#FFFFFF' : colors.textSecondary }
                  ]}
                >
                  {role.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* USER LIST SCROLL */}
          <ScrollView style={styles.userList} showsVerticalScrollIndicator={false}>
            {filteredUsers.length === 0 ? (
              <View style={styles.emptyWrap}>
                <MaterialCommunityIcons name="account-search-outline" size={42} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.navy }]}>No users found</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  Try clearing search or changing the role filter.
                </Text>
              </View>
            ) : (
              filteredUsers.map((u) => {
                const tone = getRoleTone(u.role);
                const isToggling = togglingId === u._id;
                const initials = (u.name || 'User')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <View
                    key={u._id}
                    style={[
                      styles.userCard,
                      { backgroundColor: '#F8FAFC', borderColor: colors.border }
                    ]}
                  >
                    {/* AVATAR INITIALS */}
                    <View style={[styles.avatar, { backgroundColor: tone.bg }]}>
                      <Text style={[styles.avatarText, { color: tone.text }]}>{initials}</Text>
                    </View>

                    {/* USER DETAILS */}
                    <View style={styles.userInfo}>
                      <View style={styles.userNameRow}>
                        <Text style={[styles.userName, { color: colors.navy }]} numberOfLines={1}>
                          {u.name || 'Unnamed Account'}
                        </Text>
                        <View style={[styles.roleBadge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
                          <Text style={[styles.roleText, { color: tone.text }]}>{tone.label}</Text>
                        </View>
                      </View>

                      {u.companyName ? (
                        <Text style={[styles.userCompany, { color: colors.primary }]} numberOfLines={1}>
                          🏢 {u.companyName}
                        </Text>
                      ) : null}

                      <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                        ✉️ {u.email}
                      </Text>

                      {u.phone ? (
                        <Text style={[styles.userPhone, { color: colors.textMuted }]} numberOfLines={1}>
                          📞 {u.phone}
                        </Text>
                      ) : null}
                    </View>

                    {/* STATUS TOGGLE */}
                    <View style={styles.toggleWrap}>
                      {isToggling ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <Switch
                          value={u.isActive}
                          onValueChange={() => handleToggleStatus(u)}
                          trackColor={{ false: '#CBD5E1', true: colors.success }}
                          thumbColor="#FFFFFF"
                        />
                      )}
                      <Text
                        style={[
                          styles.statusLabel,
                          { color: u.isActive ? colors.success : colors.danger }
                        ]}
                      >
                        {u.isActive ? 'Active' : 'Paused'}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 18,
    ...shadows.modal
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800'
  },
  modalSubtitle: {
    fontSize: 11.5,
    marginTop: 1
  },
  closeBtn: {
    padding: 4
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    padding: 0
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  filterPillActive: {
    borderColor: 'transparent'
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700'
  },
  userList: {
    maxHeight: 400
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 12,
    marginBottom: 8
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '900'
  },
  userInfo: {
    flex: 1,
    gap: 2
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  userName: {
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  roleText: {
    fontSize: 9.5,
    fontWeight: '800'
  },
  userCompany: {
    fontSize: 11.5,
    fontWeight: '700'
  },
  userEmail: {
    fontSize: 11
  },
  userPhone: {
    fontSize: 11
  },
  toggleWrap: {
    alignItems: 'center',
    gap: 2
  },
  statusLabel: {
    fontSize: 9.5,
    fontWeight: '700'
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 6
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800'
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center'
  }
});
