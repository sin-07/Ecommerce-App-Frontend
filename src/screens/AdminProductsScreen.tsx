import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, ErrorView } from '../components/StateViews';
import { AppButton } from '../components/AppButton';
import { API_BASE_URL, api, getCleanErrorMessage } from '../constants/api';
import { colors, radius, shadows } from '../constants/theme';
import { Product } from '../constants/types';
import { useTheme } from '../contexts/ThemeContext';
import { RootStackParamList } from '../navigation/types';
import { haptics } from '../utils/haptics';
import { toast } from '../utils/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'AdminProducts'>;
type Filter = 'all' | 'Beverages' | 'Eggs' | 'Existing Products' | 'low-stock' | 'featured';
type Pagination = { total: number; page: number; limit: number; totalPages: number };

const filters: Array<{ key: Filter; label: string; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'] }> = [
  { key: 'all', label: 'All', icon: 'view-grid-outline' },
  { key: 'Beverages', label: 'Beverages', icon: 'cup-water' },
  { key: 'Eggs', label: 'Eggs', icon: 'egg-outline' },
  { key: 'Existing Products', label: 'Wholesale', icon: 'cube-outline' },
  { key: 'low-stock', label: 'Low Stock', icon: 'alert-circle-outline' },
  { key: 'featured', label: 'Featured', icon: 'lightning-bolt-outline' }
];

const imageUrl = (raw?: string) => (raw ? (raw.startsWith('http') ? raw : `${API_BASE_URL.replace('/api', '')}${raw}`) : '');

const FadeCard: React.FC<{ index: number; children: React.ReactNode }> = ({ index, children }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, delay: Math.min(6, index) * 45, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 220, delay: Math.min(6, index) * 45, useNativeDriver: true })
    ]).start();
  }, [index, opacity, translateY]);
  return <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>;
};

export const AdminProductsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [items, setItems] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const deleteScale = useRef(new Animated.Value(0.35)).current;
  const deleteOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (deleteTarget) {
      deleteScale.setValue(0.35);
      deleteOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(deleteScale, {
          toValue: 1,
          friction: 4.8,
          tension: 90,
          useNativeDriver: true
        }),
        Animated.timing(deleteOpacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [deleteTarget, deleteScale, deleteOpacity]);

  const closeDeleteModal = () => {
    if (deleting) return;
    Animated.sequence([
      Animated.timing(deleteScale, {
        toValue: 1.06,
        duration: 70,
        useNativeDriver: true
      }),
      Animated.parallel([
        Animated.timing(deleteScale, {
          toValue: 0.3,
          duration: 160,
          useNativeDriver: true
        }),
        Animated.timing(deleteOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true
        })
      ])
    ]).start(() => setDeleteTarget(null));
  };

  const latestReqId = useRef(0);

  const loadProducts = useCallback(
    async (page = 1, options?: { silent?: boolean }) => {
      if (!options?.silent) setLoading(true);
      setError('');
      const reqId = ++latestReqId.current;

      try {
        const params: any = { page, limit: 12, search: search.trim(), sort };
        if (filter === 'Beverages' || filter === 'Eggs' || filter === 'Existing Products') {
          params.category = filter;
        } else if (filter === 'low-stock') {
          params.status = 'low-stock';
        } else if (filter === 'featured') {
          params.isFeatured = true;
        }

        const response = await api.get('/admin/products', { params });
        if (reqId === latestReqId.current) {
          setItems(response.data.data || []);
          setPagination(response.data.pagination || { total: 0, page, limit: 12, totalPages: 1 });
        }
      } catch (requestError: any) {
        if (reqId === latestReqId.current) {
          const message = getCleanErrorMessage(requestError, 'Unable to load products.');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (reqId === latestReqId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [filter, search, sort]
  );

  useEffect(() => {
    const timer = setTimeout(() => loadProducts(1), 280);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => loadProducts(1, { silent: true }));
    return unsubscribe;
  }, [loadProducts, navigation]);

  // Android Back Handler: close modal if open
  useEffect(() => {
    const backAction = () => {
      if (deleteTarget) {
        closeDeleteModal();
        return true;
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
        return true;
      }
      navigation.navigate('AdminDashboard' as any);
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => subscription.remove();
  }, [deleteTarget, navigation]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    haptics.mediumImpact();
    try {
      await api.delete(`/admin/products/${target._id}`);
      haptics.successNotification();
      toast.success('Product permanently deleted from catalog.');
      setItems((prev) => prev.filter((p) => p._id !== target._id));
      setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      setDeleteTarget(null);
    } catch (requestError: any) {
      haptics.errorNotification();
      toast.error(getCleanErrorMessage(requestError, 'Unable to delete product. Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleChangeAvailability = async (item: Product, status: 'active' | 'out_of_stock' | 'unavailable') => {
    setTogglingId(item._id);
    haptics.selection();
    try {
      await api.patch(`/admin/products/${item._id}/status`, { availabilityStatus: status });
      const label =
        status === 'active'
          ? 'Available (Active)'
          : status === 'out_of_stock'
          ? 'Out of Stock'
          : 'Unavailable (Disabled)';
      toast.success(`Product marked as ${label}`);
      setItems((prev) =>
        prev.map((p) =>
          p._id === item._id
            ? { ...p, availabilityStatus: status, isActive: status !== 'unavailable' }
            : p
        )
      );
    } catch (err: any) {
      haptics.errorNotification();
      toast.error(getCleanErrorMessage(err, 'Failed to update product availability'));
    } finally {
      setTogglingId(null);
    }
  };

  const renderItem = ({ item, index }: { item: Product; index: number }) => {
    const uri = imageUrl(item.imageUrl);
    const availStatus: 'active' | 'out_of_stock' | 'unavailable' =
      item.availabilityStatus || (item.isActive === false ? 'unavailable' : item.stock <= 0 ? 'out_of_stock' : 'active');
    const isOutOfStock = availStatus === 'out_of_stock';
    const isUnavailable = availStatus === 'unavailable';
    const isActive = availStatus === 'active';
    const lowStock = item.stock > 0 && item.stock < 10;
    const unit = item.unit || 'unit';
    const isToggling = togglingId === item._id;

    return (
      <FadeCard index={index}>
        <View style={styles.productCard}>
          <View style={styles.productTop}>
            {uri ? (
              <Image source={{ uri }} style={styles.productImage} resizeMode="cover" />
            ) : (
              <View style={styles.productImageFallback}>
                <MaterialCommunityIcons
                  name={item.category?.toLowerCase().includes('egg') ? 'egg-outline' : 'bottle-soda-classic-outline'}
                  size={28}
                  color={colors.primary}
                />
              </View>
            )}
            <View style={styles.productCopy}>
              <View style={styles.badges}>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: isActive ? colors.successSurface : isOutOfStock ? '#FEF3C7' : '#FEE2E2',
                      borderColor: isActive ? colors.successBorder : isOutOfStock ? '#FDE68A' : '#FECACA'
                    }
                  ]}
                >
                  <MaterialCommunityIcons
                    name={isActive ? 'check-circle-outline' : isOutOfStock ? 'alert-circle-outline' : 'close-circle-outline'}
                    size={12}
                    color={isActive ? colors.success : isOutOfStock ? '#D97706' : '#DC2626'}
                  />
                  <Text
                    style={[
                      styles.badgeText,
                      { color: isActive ? colors.success : isOutOfStock ? '#D97706' : '#DC2626' }
                    ]}
                  >
                    {isActive ? 'Available' : isOutOfStock ? 'Out of Stock' : 'Unavailable'}
                  </Text>
                </View>
                {item.isFeatured ? (
                  <View style={[styles.badge, styles.featuredBadge]}>
                    <MaterialCommunityIcons name="lightning-bolt" size={12} color="#B45309" />
                    <Text style={[styles.badgeText, { color: '#B45309' }]}>Featured</Text>
                  </View>
                ) : null}
                {item.packSize ? (
                  <View style={[styles.badge, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
                    <Text style={[styles.badgeText, { color: '#92400E' }]}>{item.packSize}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.productName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.productCategory}>{item.category || 'General'}</Text>
            </View>
          </View>

          <View style={styles.metricRow}>
            <View>
              <Text style={styles.metricLabel}>Price</Text>
              <Text style={styles.metricValue}>
                ₹{Number(item.price).toFixed(2)}/{unit}
              </Text>
            </View>
            <View>
              <Text style={styles.metricLabel}>Stock</Text>
              <Text style={[styles.metricValue, (isOutOfStock || lowStock) && styles.metricWarning]}>
                {isOutOfStock ? '0 (Out)' : `${item.stock} ${unit}s`}
              </Text>
            </View>
            <View>
              <Text style={styles.metricLabel}>MOQ</Text>
              <Text style={styles.metricValue}>
                {item.minOrderQuantity || 1} {unit}
              </Text>
            </View>
            <View>
              <Text style={styles.metricLabel}>Status</Text>
              <Text
                style={[
                  styles.metricValue,
                  isOutOfStock ? styles.metricWarning : isUnavailable ? styles.metricDanger : lowStock ? styles.metricWarning : styles.metricGood
                ]}
              >
                {isOutOfStock ? 'Out of Stock' : isUnavailable ? 'Unavailable' : lowStock ? 'Low Stock' : 'Active'}
              </Text>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            {/* ROW 1: PRIMARY ACTIONS (Edit & Stock Status) */}
            <View style={styles.actionsRow}>
              {/* EDIT PRODUCT */}
              <Pressable
                style={[styles.actionBtn, styles.editButton]}
                onPress={() => navigation.navigate('AddProduct', { product: item })}
                accessibilityLabel={`Edit ${item.name}`}
              >
                <MaterialCommunityIcons name="pencil-outline" size={15} color={colors.primary} />
                <Text style={[styles.actionBtnText, { color: colors.primary }]}>Edit Details</Text>
              </Pressable>

              {/* STOCK STATUS TOGGLE */}
              {isActive ? (
                <Pressable
                  style={[styles.actionBtn, styles.stockWarningBtn]}
                  disabled={isToggling}
                  onPress={() => handleChangeAvailability(item, 'out_of_stock')}
                >
                  {isToggling ? (
                    <ActivityIndicator size="small" color="#D97706" style={{ transform: [{ scale: 0.7 }] }} />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#D97706" />
                      <Text style={[styles.actionBtnText, { color: '#D97706' }]} numberOfLines={1}>
                        {isOutOfStock ? 'Out of Stock' : 'Mark Out of Stock'}
                      </Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  style={[styles.actionBtn, styles.stockSuccessBtn]}
                  disabled={isToggling}
                  onPress={() => handleChangeAvailability(item, 'active')}
                >
                  {isToggling ? (
                    <ActivityIndicator size="small" color={colors.success} style={{ transform: [{ scale: 0.7 }] }} />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="check-circle-outline" size={14} color={colors.success} />
                      <Text style={[styles.actionBtnText, { color: colors.success }]} numberOfLines={1}>
                        {isOutOfStock ? 'Restore Stock' : 'Make Available'}
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>

            {/* ROW 2: SECONDARY ACTIONS (Visibility Toggle & Permanent Delete) */}
            <View style={styles.actionsRow}>
              {!isUnavailable ? (
                <Pressable
                  style={[styles.actionBtn, styles.disableBtn]}
                  disabled={isToggling}
                  onPress={() => handleChangeAvailability(item, 'unavailable')}
                >
                  <MaterialCommunityIcons name="eye-off-outline" size={14} color="#DC2626" />
                  <Text style={[styles.actionBtnText, { color: '#DC2626' }]}>Disable Listing</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={[styles.actionBtn, styles.enableBtn]}
                  disabled={isToggling}
                  onPress={() => handleChangeAvailability(item, 'active')}
                >
                  <MaterialCommunityIcons name="eye-outline" size={14} color={colors.primary} />
                  <Text style={[styles.actionBtnText, { color: colors.primary }]}>Enable Listing</Text>
                </Pressable>
              )}

              {/* PERMANENT DELETE */}
              <Pressable
                style={[styles.actionBtn, styles.deleteButton]}
                onPress={() => setDeleteTarget(item)}
                accessibilityLabel={`Delete ${item.name}`}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={15} color={colors.danger} />
                <Text style={[styles.actionBtnText, { color: colors.danger }]}>Delete SKU</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </FadeCard>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* HEADER BAR */}
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('AdminDashboard' as any);
            }
          }}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Product Management</Text>
          <Text style={styles.headerSubtitle}>Manage Beverages, Eggs & Wholesale catalog.</Text>
        </View>
        <Pressable
          accessibilityLabel="Add product"
          onPress={() => navigation.navigate('AddProduct')}
          style={styles.addButton}
        >
          <Ionicons name="add" size={22} color={colors.white} />
        </Pressable>
      </View>

      {/* SEARCH BAR */}
      <View style={styles.searchField}>
        <Ionicons name="search" size={19} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search product name, SKU, category..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {search.length > 0 ? (
          <Pressable onPress={() => setSearch('')} hitSlop={6}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {/* FILTER ROW */}
      <View>
        <Text style={styles.filterLabel}>FILTER BY CATEGORY & STATUS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {filters.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.filterChip, filter === item.key && styles.filterChipActive]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={15}
                color={filter === item.key ? colors.white : colors.textSecondary}
              />
              <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* METRICS & SORT BAR */}
      <View style={styles.listMeta}>
        <Text style={styles.resultText}>
          {pagination.total} product{pagination.total === 1 ? '' : 's'} found
        </Text>
        <Pressable
          style={styles.sortButton}
          onPress={() =>
            setSort((curr) => (curr === 'newest' ? 'price-low' : curr === 'price-low' ? 'price-high' : 'newest'))
          }
        >
          <Ionicons name="swap-vertical" size={15} color={colors.primary} />
          <Text style={styles.sortText}>
            {sort === 'newest' ? 'Sort: Newest' : sort === 'price-low' ? 'Price: Low' : 'Price: High'}
          </Text>
        </Pressable>
      </View>

      {error && !items.length ? (
        <View style={styles.errorWrap}>
          <ErrorView message={error} onRetry={() => loadProducts(1)} />
        </View>
      ) : (
        <Animated.FlatList
          data={items}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          removeClippedSubviews={Platform.OS === 'android'}
          maxToRenderPerBatch={8}
          initialNumToRender={6}
          windowSize={7}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(28, insets.bottom + 22) }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadProducts(pagination.page);
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            loading ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading catalog items...</Text>
              </View>
            ) : (
              <EmptyState
                icon="package-variant-closed"
                title="No Products Match"
                description="Try another search term, change the category filter, or add a new product."
                actionLabel="Add New Product"
                onAction={() => navigation.navigate('AddProduct')}
              />
            )
          }
          ListFooterComponent={
            pagination.totalPages > 1 ? (
              <View style={styles.pagination}>
                <Pressable
                  disabled={pagination.page <= 1}
                  onPress={() => loadProducts(pagination.page - 1)}
                  style={[styles.pageButton, pagination.page <= 1 && styles.pageButtonDisabled]}
                >
                  <Ionicons
                    name="chevron-back"
                    size={16}
                    color={pagination.page <= 1 ? colors.textMuted : colors.primary}
                  />
                  <Text style={styles.pageButtonText}>Previous</Text>
                </Pressable>
                <Text style={styles.pageText}>
                  Page {pagination.page} of {pagination.totalPages}
                </Text>
                <Pressable
                  disabled={pagination.page >= pagination.totalPages}
                  onPress={() => loadProducts(pagination.page + 1)}
                  style={[styles.pageButton, pagination.page >= pagination.totalPages && styles.pageButtonDisabled]}
                >
                  <Text style={styles.pageButtonText}>Next</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={pagination.page >= pagination.totalPages ? colors.textMuted : colors.primary}
                  />
                </Pressable>
              </View>
            ) : undefined
          }
        />
      )}

      {/* CONFIRM DELETE MODAL */}
      <Modal
        visible={Boolean(deleteTarget)}
        transparent
        animationType="none"
        onRequestClose={closeDeleteModal}
      >
        <View style={styles.modalBackdrop}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15, 23, 42, 0.65)', opacity: deleteOpacity }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={closeDeleteModal} />
          </Animated.View>
          <Animated.View
            style={[
              styles.confirmCard,
              {
                opacity: deleteOpacity,
                transform: [{ scale: deleteScale }]
              }
            ]}
          >
            <View style={styles.confirmIcon}>
              <MaterialCommunityIcons name="trash-can-outline" size={26} color={colors.danger} />
            </View>
            <Text style={styles.confirmTitle}>Delete Product?</Text>
            <Text style={styles.confirmText}>
              Are you sure you want to permanently delete &ldquo;{deleteTarget?.name}&rdquo;? This action cannot be
              undone and will permanently remove this product from the database and catalog.
            </Text>
            <View style={styles.confirmActions}>
              <View style={styles.confirmHalf}>
                <AppButton
                  title="Cancel"
                  variant="secondary"
                  disabled={deleting}
                  onPress={closeDeleteModal}
                />
              </View>
              <View style={styles.confirmHalf}>
                <AppButton
                  title={deleting ? 'Deleting...' : 'Delete'}
                  icon="trash-can-outline"
                  variant="danger"
                  loading={deleting}
                  onPress={confirmDelete}
                />
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerCopy: { flex: 1 },
  headerTitle: { color: colors.text, fontSize: 22, fontWeight: '900' },
  headerSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating
  },
  searchField: {
    height: 48,
    marginHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    ...shadows.card
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 13.5 },
  filterLabel: {
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.9,
    fontWeight: '900',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8
  },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  filterChip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
  filterTextActive: { color: colors.white },
  listMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8
  },
  resultText: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
  sortButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sortText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  list: { paddingHorizontal: 16, gap: 10 },
  productCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 10,
    ...shadows.card
  },
  productTop: { flexDirection: 'row', gap: 10 },
  productImage: { width: 78, height: 78, borderRadius: radius.md, backgroundColor: colors.cardAlt },
  productImageFallback: {
    width: 78,
    height: 78,
    borderRadius: radius.md,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center'
  },
  productCopy: { flex: 1, gap: 3 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  featuredBadge: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder },
  badgeText: { fontSize: 9.5, fontWeight: '800' },
  productName: { color: colors.text, fontSize: 14.5, lineHeight: 19, fontWeight: '900' },
  productCategory: { color: colors.textSecondary, fontSize: 11.5 },
  metricRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  metricLabel: { color: colors.textMuted, fontSize: 9.5 },
  metricValue: { color: colors.text, fontSize: 12.5, fontWeight: '900', marginTop: 1 },
  metricWarning: { color: '#D97706' },
  metricDanger: { color: colors.danger },
  metricGood: { color: colors.success },
  actionsContainer: {
    gap: 8,
    marginTop: 4
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8
  },
  actionBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 4
  },
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  editButton: {
    backgroundColor: colors.infoSurface,
    borderColor: colors.infoBorder
  },
  stockWarningBtn: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A'
  },
  stockSuccessBtn: {
    backgroundColor: colors.successSurface,
    borderColor: colors.successBorder
  },
  disableBtn: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA'
  },
  enableBtn: {
    backgroundColor: colors.infoSurface,
    borderColor: colors.infoBorder
  },
  deleteButton: {
    backgroundColor: colors.dangerSurface,
    borderColor: colors.dangerBorder
  },
  deleteText: { color: colors.danger, fontSize: 12, fontWeight: '900' },
  loadingCard: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { color: colors.textSecondary, fontSize: 13 },
  errorWrap: { paddingHorizontal: 16, alignItems: 'center' },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10 },
  pageButton: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2
  },
  pageButtonDisabled: { backgroundColor: colors.cardAlt },
  pageButtonText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  pageText: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  confirmCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 20,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: 12,
    ...shadows.floating
  },
  confirmIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.dangerSurface,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  confirmText: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  confirmActions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 6 },
  confirmHalf: { flex: 1 }
});
