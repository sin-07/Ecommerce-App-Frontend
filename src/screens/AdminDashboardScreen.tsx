import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { MaterialCommunityIcons, Ionicons, Feather } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdminAnalyticsSection } from '../components/AdminAnalyticsSection';
import { AdminDashboardSkeleton } from '../components/AdminDashboardSkeleton';
import { AnimatedHamburgerButton } from '../components/AnimatedHamburgerButton';
import { AdminQuickRestockModal } from '../components/AdminQuickRestockModal';
import { AdminUser, AdminUserManagementModal } from '../components/AdminUserManagementModal';
import { AppButton } from '../components/AppButton';
import { DeveloperNoteModal } from '../components/DeveloperNoteModal';
import { EmptyState, ErrorView } from '../components/StateViews';
import { API_BASE_URL, api, getCleanErrorMessage } from '../constants/api';
import { radius, shadows } from '../constants/theme';
import { Order, Product } from '../constants/types';
import { useTheme } from '../contexts/ThemeContext';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { RootStackParamList } from '../navigation/types';
import { logout } from '../redux/slices/authSlice';
import { formatINR } from '../utils/currency';
import { haptics } from '../utils/haptics';
import { toast } from '../utils/toast';

const logoSource = require('../../assets/Ap-Enterprises.jpeg');

type DashboardData = {
  users: number;
  totalProducts: number;
  activeProducts: number;
  lowStock: number;
  outOfStock: number;
  featuredProducts: number;
  totalOrders: number;
  revenue: number;
};

type Props = NativeStackScreenProps<RootStackParamList, 'AdminDashboard'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(320, SCREEN_WIDTH * 0.82);

export const AdminDashboardScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { user } = useAppSelector((state) => state.auth);

  // Core Data States
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Global Search State
  const [globalSearch, setGlobalSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending' | 'packed' | 'shipped' | 'delivered' | 'cancelled'>('all');

  // Modals & Navigation States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userModalVisible, setUserModalVisible] = useState(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [developerNoteVisible, setDeveloperNoteVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Offer / Broadcast Notification Modal State
  const [broadcastModalVisible, setBroadcastModalVisible] = useState(false);
  const [broadcastType, setBroadcastType] = useState<'offer' | 'delivery' | 'system'>('offer');
  const [broadcastCategory, setBroadcastCategory] = useState<string>('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // Animations
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const refreshSpinAnim = useRef(new Animated.Value(0)).current;
  const logoutScaleAnim = useRef(new Animated.Value(0.35)).current;
  const logoutOpacityAnim = useRef(new Animated.Value(0)).current;

  // Safe Navigation throttle ref
  const isNavigatingRef = useRef(false);
  const navigateSafely = useCallback(
    (screenName: any, params?: any) => {
      if (isNavigatingRef.current) return;
      isNavigatingRef.current = true;
      if (drawerOpen) closeDrawer();
      navigation.navigate(screenName, params);
      setTimeout(() => {
        isNavigatingRef.current = false;
      }, 400);
    },
    [navigation, drawerOpen]
  );

  // Open & Close Drawer Animations
  const openDrawer = () => {
    haptics.lightImpact();
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 340,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true
      })
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 300,
        easing: Easing.bezier(0.32, 0, 0.67, 0),
        useNativeDriver: true
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true
      })
    ]).start(() => setDrawerOpen(false));
  };

  const openLogoutModal = () => {
    setLogoutModalVisible(true);
    logoutScaleAnim.setValue(0.35);
    logoutOpacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(logoutScaleAnim, {
        toValue: 1,
        friction: 4.8,
        tension: 90,
        useNativeDriver: true
      }),
      Animated.timing(logoutOpacityAnim, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true
      })
    ]).start();
  };

  const closeLogoutModal = () => {
    Animated.sequence([
      Animated.timing(logoutScaleAnim, {
        toValue: 1.06,
        duration: 70,
        useNativeDriver: true
      }),
      Animated.parallel([
        Animated.timing(logoutScaleAnim, {
          toValue: 0.3,
          duration: 160,
          useNativeDriver: true
        }),
        Animated.timing(logoutOpacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true
        })
      ])
    ]).start(() => setLogoutModalVisible(false));
  };

  // Android Back Button Handler
  useEffect(() => {
    const backAction = () => {
      if (drawerOpen) {
        closeDrawer();
        return true;
      }
      if (userModalVisible) {
        setUserModalVisible(false);
        return true;
      }
      if (restockProduct) {
        setRestockProduct(null);
        return true;
      }
      if (developerNoteVisible) {
        setDeveloperNoteVisible(false);
        return true;
      }
      if (broadcastModalVisible) {
        setBroadcastModalVisible(false);
        return true;
      }
      if (logoutModalVisible) {
        closeLogoutModal();
        return true;
      }
      if (navigation.canGoBack()) {
        navigation.goBack();
        return true;
      }
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => subscription.remove();
  }, [drawerOpen, userModalVisible, restockProduct, developerNoteVisible, broadcastModalVisible, logoutModalVisible, navigation]);

  // Master Data Loader from Real Backend
  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setError('');

      // Start spin animation
      Animated.timing(refreshSpinAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.linear,
        useNativeDriver: true
      }).start(() => refreshSpinAnim.setValue(0));

      try {
        const [dashboardRes, usersRes, ordersRes, productsRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/users'),
          api.get('/orders/admin').catch(() => ({ data: { data: [] } })),
          api.get('/admin/products', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } }))
        ]);

        setDashboard(dashboardRes.data.data);
        setUsers(usersRes.data.data || []);
        setRecentOrders(ordersRes.data?.data || []);
        setAllProducts(productsRes.data?.data || []);
      } catch (requestError: any) {
        const message = getCleanErrorMessage(requestError, 'Unable to load admin dashboard metrics.');
        if (!silent) {
          setError(message);
          toast.show(message, 'error');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshSpinAnim]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData(true);
    });
    return unsubscribe;
  }, [loadData, navigation]);

  // Dynamic Time Greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Formatted Current Date String
  const formattedToday = useMemo(() => {
    const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
    return new Date().toLocaleDateString('en-IN', options);
  }, []);

  // Pending and Low Stock Highlights
  const pendingOrdersCount = useMemo(() => {
    return recentOrders.filter((o) => o.status === 'pending' || o.status === 'packed').length;
  }, [recentOrders]);

  const deliveredOrdersCount = useMemo(() => {
    return recentOrders.filter((o) => o.status === 'delivered').length;
  }, [recentOrders]);

  const duePaymentOrders = useMemo(() => {
    return recentOrders.filter((o) => String(o.paymentStatus || '').toUpperCase() !== 'PAID');
  }, [recentOrders]);

  const duePaymentTotal = useMemo(() => {
    return duePaymentOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  }, [duePaymentOrders]);

  const lowStockProducts = useMemo(() => {
    return allProducts.filter((p) => p.stock <= 10 || p.availabilityStatus === 'out_of_stock');
  }, [allProducts]);

  // Helper to extract customer name & phone safely
  const getOrderBuyerName = useCallback((order: Order) => {
    if (typeof order.buyer === 'object' && order.buyer) {
      return order.buyer.name || order.buyer.companyName || order.customerName || 'Wholesale Buyer';
    }
    return order.customerName || 'Wholesale Buyer';
  }, []);

  const getOrderBuyerPhone = useCallback((order: Order) => {
    if (typeof order.buyer === 'object' && order.buyer?.phone) {
      return order.buyer.phone;
    }
    return order.phoneNumber || '';
  }, []);

  // Filtered Orders for Recent Orders List
  const filteredRecentOrders = useMemo(() => {
    return recentOrders.filter((order) => {
      const matchesStatus = orderStatusFilter === 'all' || order.status === orderStatusFilter;
      const q = globalSearch.trim().toLowerCase();
      const buyerName = getOrderBuyerName(order).toLowerCase();
      const orderId = String(order._id || '').toLowerCase();
      const matchesSearch = !q || buyerName.includes(q) || orderId.includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [recentOrders, orderStatusFilter, globalSearch, getOrderBuyerName]);

  // Status Badge Colors & Labels
  const getOrderStatusTone = (status: string) => {
    switch (String(status).toLowerCase()) {
      case 'delivered':
        return { bg: colors.successSurface, border: colors.successBorder, text: colors.success, label: 'Delivered' };
      case 'shipped':
      case 'dispatched':
        return { bg: colors.infoSurface, border: colors.infoBorder, text: colors.primary, label: 'Dispatched' };
      case 'packed':
        return { bg: colors.infoSurface, border: colors.infoBorder, text: colors.primary, label: 'Packed' };
      case 'cancelled':
        return { bg: colors.dangerSurface, border: colors.dangerBorder, text: colors.danger, label: 'Cancelled' };
      default:
        return { bg: colors.warningSurface, border: colors.warningBorder, text: '#B45309', label: 'Processing' };
    }
  };

  const getPaymentTone = (pStatus: string) => {
    const s = String(pStatus || 'DUE').toUpperCase();
    if (s === 'PAID') {
      return { bg: colors.successSurface, text: colors.success, border: colors.successBorder, label: 'PAID' };
    }
    return { bg: colors.warningSurface, text: colors.citrus, border: colors.warningBorder, label: 'DUE' };
  };

  // Sign out flow
  const handleConfirmLogout = async () => {
    setSigningOut(true);
    haptics.mediumImpact();
    try {
      await dispatch(logout()).unwrap();
      closeLogoutModal();
      toast.info('Signed out successfully');
      navigation.reset({ index: 0, routes: [{ name: 'Home' as any }] });
    } catch {
      closeLogoutModal();
      navigation.reset({ index: 0, routes: [{ name: 'Home' as any }] });
    } finally {
      setSigningOut(false);
    }
  };

  // WhatsApp helper for contacting buyer
  const handleWhatsAppCustomer = (phone?: string, orderId?: string) => {
    if (!phone) {
      toast.show('Customer contact phone is not recorded on this order.', 'warning');
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const text = encodeURIComponent(`Hello! Updating you regarding your wholesale order #${(orderId || '').slice(-6).toUpperCase()} from AP Enterprises.`);
    const url = `whatsapp://send?phone=${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}&text=${text}`;
    Linking.openURL(url).catch(() => {
      toast.show('WhatsApp is not installed on this device.', 'error');
    });
  };

  const spin = refreshSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.bg }]} edges={['top', 'left', 'right']}>
      {/* 1. TOP HEADER & BREADCRUMB */}
      <View style={[styles.topHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeftRow}>
          <AnimatedHamburgerButton
            isOpen={drawerOpen}
            onPress={drawerOpen ? closeDrawer : openDrawer}
            color={colors.navy}
            activeColor={colors.primary}
            backgroundColor="#F1F5F9"
            activeBackgroundColor="#EFF6FF"
            borderColor="transparent"
            activeBorderColor="#BFDBFE"
            accessibilityLabel={drawerOpen ? 'Close Enterprise Sidebar Drawer' : 'Open Enterprise Sidebar Drawer'}
            style={styles.menuBtn}
          />

          <View style={[styles.headerLogoWrap, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <Image source={logoSource} style={styles.headerLogoImg} resizeMode="contain" />
          </View>

          <View style={styles.breadcrumbWrap}>
            <Text style={[styles.breadcrumbSuper, { color: colors.primary }]}>EGGKART BY AP ENTERPRISES</Text>
            <Text style={[styles.breadcrumbTitle, { color: colors.navy }]}>Admin Operations Hub</Text>
          </View>
        </View>

        {/* TOP RIGHT ICONS */}
        <View style={styles.headerRightRow}>
          <TouchableOpacity
            style={[styles.headerIconBtn, { backgroundColor: '#F1F5F9' }]}
            onPress={() => navigateSafely('Notifications')}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="bell-outline" size={20} color={colors.navy} />
            {pendingOrdersCount > 0 && <View style={styles.badgeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.profileAvatarWrap, { borderColor: colors.primaryLight }]}
            onPress={() => setUserModalVisible(true)}
            hitSlop={8}
          >
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarInitials}>
                {(user?.name || 'Admin').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={styles.onlineStatusDot} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. BODY CONTENT */}
      {loading && !dashboard ? (
        <AdminDashboardSkeleton />
      ) : error && !dashboard ? (
        <View style={styles.errorContainer}>
          <ErrorView message={error} />
          <AppButton title="Retry Connection" icon="refresh" variant="secondary" onPress={() => loadData(false)} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData(false);
              }}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(34, insets.bottom + 28) }
          ]}
        >
          {/* 3. EXECUTIVE WELCOME & REALTIME BANNER */}
          <View style={[styles.welcomeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.welcomeTopRow}>
              <View style={styles.welcomeCopy}>
                <Text style={[styles.greetingText, { color: colors.navy }]}>
                  {greeting}, {user?.name?.split(' ')[0] || 'Administrator'} 👋
                </Text>
                <Text style={[styles.greetingSub, { color: colors.textSecondary }]}>
                  Here's what's happening with your wholesale supply operations today.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.refreshIconButton, { backgroundColor: colors.infoSurface }]}
                onPress={() => {
                  haptics.selection();
                  loadData(false);
                }}
                hitSlop={8}
              >
                <Animated.View style={{ transform: [{ rotate: spin }] }}>
                  <MaterialCommunityIcons name="refresh" size={20} color={colors.primary} />
                </Animated.View>
              </TouchableOpacity>
            </View>

            <View style={styles.welcomeBadgesRow}>
              <View style={[styles.livePill, { backgroundColor: colors.successSurface, borderColor: colors.successBorder }]}>
                <View style={[styles.pulseDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.livePillText, { color: colors.success }]}>Live Warehouse Synced</Text>
              </View>

              <View style={[styles.datePill, { backgroundColor: '#F1F5F9' }]}>
                <MaterialCommunityIcons name="calendar-month-outline" size={13} color={colors.textSecondary} />
                <Text style={[styles.datePillText, { color: colors.textSecondary }]}>{formattedToday}</Text>
              </View>
            </View>
          </View>

          {/* 4. SEARCH BAR */}
          <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="magnify" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.navy }]}
              placeholder="Search wholesale orders, customers or SKUs..."
              placeholderTextColor={colors.textMuted}
              value={globalSearch}
              onChangeText={setGlobalSearch}
            />
            {globalSearch.length > 0 && (
              <TouchableOpacity onPress={() => setGlobalSearch('')} hitSlop={6}>
                <MaterialCommunityIcons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* 5. 8 EXECUTIVE KPI METRIC CARDS (2x4 GRID) */}
          <View style={styles.kpiSection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.navy }]}>Commercial Key Metrics</Text>
              <Text style={[styles.sectionMeta, { color: colors.textSecondary }]}>Live Database Figures</Text>
            </View>

            <View style={styles.kpiGrid}>
              {/* 1. GROSS REVENUE */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.infoSurface }]}>
                    <MaterialCommunityIcons name="cash-multiple" size={20} color={colors.primary} />
                  </View>
                  <View style={[styles.kpiTrendBadge, { backgroundColor: colors.successSurface }]}>
                    <MaterialCommunityIcons name="arrow-up-bold" size={11} color={colors.success} />
                    <Text style={[styles.kpiTrendText, { color: colors.success }]}>+14.2%</Text>
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.navy }]}>
                  {formatINR(dashboard?.revenue || 0, false)}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Gross Invoiced Revenue</Text>
                <View style={styles.kpiSparklineRow}>
                  <View style={[styles.sparkBar, { height: 8, backgroundColor: colors.primaryLight }]} />
                  <View style={[styles.sparkBar, { height: 14, backgroundColor: colors.primaryLight }]} />
                  <View style={[styles.sparkBar, { height: 11, backgroundColor: colors.primaryLight }]} />
                  <View style={[styles.sparkBar, { height: 18, backgroundColor: colors.primaryLight }]} />
                  <View style={[styles.sparkBar, { height: 15, backgroundColor: colors.primaryLight }]} />
                  <View style={[styles.sparkBar, { height: 22, backgroundColor: colors.primary }]} />
                </View>
              </View>

              {/* 2. TOTAL ORDERS */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.warningSurface }]}>
                    <MaterialCommunityIcons name="clipboard-list-outline" size={20} color="#B45309" />
                  </View>
                  <View style={[styles.kpiTrendBadge, { backgroundColor: colors.successSurface }]}>
                    <MaterialCommunityIcons name="arrow-up-bold" size={11} color={colors.success} />
                    <Text style={[styles.kpiTrendText, { color: colors.success }]}>+8.5%</Text>
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.navy }]}>
                  {dashboard?.totalOrders || 0}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Wholesale Orders</Text>
                <View style={styles.kpiSparklineRow}>
                  <View style={[styles.sparkBar, { height: 10, backgroundColor: colors.warningSurface }]} />
                  <View style={[styles.sparkBar, { height: 12, backgroundColor: colors.warningSurface }]} />
                  <View style={[styles.sparkBar, { height: 16, backgroundColor: colors.warningSurface }]} />
                  <View style={[styles.sparkBar, { height: 14, backgroundColor: colors.warningSurface }]} />
                  <View style={[styles.sparkBar, { height: 19, backgroundColor: colors.warningSurface }]} />
                  <View style={[styles.sparkBar, { height: 22, backgroundColor: colors.citrus }]} />
                </View>
              </View>

              {/* 3. TOTAL PRODUCTS */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.infoSurface }]}>
                    <MaterialCommunityIcons name="cube-outline" size={20} color={colors.primary} />
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.navy }]}>
                  {dashboard?.totalProducts || 0}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Warehouse Catalog SKUs</Text>
              </View>

              {/* 4. ACTIVE LISTINGS */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.successSurface }]}>
                    <MaterialCommunityIcons name="check-decagram-outline" size={20} color={colors.success} />
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.navy }]}>
                  {dashboard?.activeProducts || 0}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Active Live Listings</Text>
              </View>

              {/* 5. PENDING ORDERS */}
              <TouchableOpacity
                style={[
                  styles.kpiCard,
                  { backgroundColor: colors.card, borderColor: pendingOrdersCount > 0 ? colors.warningBorder : colors.border }
                ]}
                onPress={() => {
                  setOrderStatusFilter('pending');
                  toast.show('Filtered to pending processing orders below.', 'info');
                }}
                activeOpacity={0.85}
              >
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.warningSurface }]}>
                    <MaterialCommunityIcons name="clock-alert-outline" size={20} color="#B45309" />
                  </View>
                  {pendingOrdersCount > 0 && (
                    <View style={[styles.kpiAlertBadge, { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder }]}>
                      <Text style={[styles.kpiAlertText, { color: '#B45309' }]}>Action</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.kpiMainNumber, { color: pendingOrdersCount > 0 ? '#B45309' : colors.navy }]}>
                  {pendingOrdersCount}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Orders Pending Delivery</Text>
              </TouchableOpacity>

              {/* 6. DELIVERED ORDERS */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.successSurface }]}>
                    <MaterialCommunityIcons name="truck-check-outline" size={20} color={colors.success} />
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.navy }]}>
                  {deliveredOrdersCount}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Orders Completed</Text>
              </View>

              {/* 7. UNCOLLECTED / DUE PAYMENTS */}
              <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.dangerSurface }]}>
                    <MaterialCommunityIcons name="currency-inr" size={20} color={colors.danger} />
                  </View>
                  <View style={[styles.kpiAlertBadge, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}>
                    <Text style={[styles.kpiAlertText, { color: colors.danger }]}>{duePaymentOrders.length} DUE</Text>
                  </View>
                </View>
                <Text style={[styles.kpiMainNumber, { color: colors.danger }]}>
                  {formatINR(duePaymentTotal, false)}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Outstanding Payments</Text>
              </View>

              {/* 8. LOW STOCK / OUT OF STOCK ALERT */}
              <TouchableOpacity
                style={[
                  styles.kpiCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: (dashboard?.lowStock || 0) + (dashboard?.outOfStock || 0) > 0 ? colors.dangerBorder : colors.border
                  }
                ]}
                onPress={() => navigateSafely('AdminProducts')}
                activeOpacity={0.85}
              >
                <View style={styles.kpiCardHeader}>
                  <View style={[styles.kpiIconCircle, { backgroundColor: colors.dangerSurface }]}>
                    <MaterialCommunityIcons name="alert-decagram-outline" size={20} color={colors.danger} />
                  </View>
                  {((dashboard?.lowStock || 0) + (dashboard?.outOfStock || 0)) > 0 && (
                    <View style={[styles.kpiAlertBadge, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}>
                      <Text style={[styles.kpiAlertText, { color: colors.danger }]}>Restock</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.kpiMainNumber,
                    { color: ((dashboard?.lowStock || 0) + (dashboard?.outOfStock || 0)) > 0 ? colors.danger : colors.navy }
                  ]}
                >
                  {(dashboard?.lowStock || 0) + (dashboard?.outOfStock || 0)}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Low / Out of Stock SKUs</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 6. QUICK ACTIONS BAR */}
          <View style={styles.quickActionsSection}>
            <Text style={[styles.sectionTitle, { color: colors.navy, marginBottom: 10 }]}>Quick Admin Actions</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickActionsScroll}>
              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: colors.primary }]}
                onPress={() => navigateSafely('AddProduct')}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="plus-box" size={20} color="#FFFFFF" />
                <Text style={styles.quickActionItemTextWhite}>Add Product</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => navigateSafely('AdminProducts')}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="cube-scan" size={20} color={colors.primary} />
                <Text style={[styles.quickActionItemText, { color: colors.navy }]}>Catalog SKUs</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: '#FDF2F8', borderColor: '#FBCFE8' }]}
                onPress={() => {
                  haptics.lightImpact();
                  setBroadcastModalVisible(true);
                }}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="bullhorn-outline" size={20} color="#DB2777" />
                <Text style={[styles.quickActionItemText, { color: '#BE185D' }]}>Send Offer / Alert</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => navigateSafely('Orders')}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="clipboard-check-outline" size={20} color={colors.primary} />
                <Text style={[styles.quickActionItemText, { color: colors.navy }]}>Manage Orders</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setUserModalVisible(true)}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="account-group-outline" size={20} color={colors.primary} />
                <Text style={[styles.quickActionItemText, { color: colors.navy }]}>Customer Directory</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setDeveloperNoteVisible(true)}
                activeOpacity={0.88}
              >
                <MaterialCommunityIcons name="code-braces" size={20} color={colors.textSecondary} />
                <Text style={[styles.quickActionItemText, { color: colors.textSecondary }]}>Dev System Notes</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* 7. INTERACTIVE COMMERCIAL ANALYTICS COMPONENT */}
          <AdminAnalyticsSection
            totalRevenue={dashboard?.revenue || 0}
            totalOrders={dashboard?.totalOrders || 0}
            recentOrders={recentOrders}
            products={allProducts}
            lowStockCount={lowStockProducts.length}
          />

          {/* 8. SMART INVENTORY & LOW STOCK WAREHOUSE ALERT */}
          {lowStockProducts.length > 0 && (
            <View style={[styles.lowStockSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.lowStockHeader}>
                <View style={styles.lowStockTitleWrap}>
                  <View style={[styles.lowStockIconCircle, { backgroundColor: colors.dangerSurface }]}>
                    <MaterialCommunityIcons name="alert-rhombus-outline" size={20} color={colors.danger} />
                  </View>
                  <View>
                    <Text style={[styles.lowStockTitle, { color: colors.navy }]}>Warehouse Low Stock Alerts</Text>
                    <Text style={[styles.lowStockSub, { color: colors.textSecondary }]}>
                      {lowStockProducts.length} items require replenishment
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => navigateSafely('AdminProducts')} hitSlop={6}>
                  <Text style={[styles.seeAllText, { color: colors.primary }]}>View All</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.lowStockList}>
                {lowStockProducts.slice(0, 3).map((prod) => (
                  <View
                    key={prod._id}
                    style={[
                      styles.lowStockItemRow,
                      { backgroundColor: '#F8FAFC', borderColor: colors.border }
                    ]}
                  >
                    <View style={styles.lowStockItemCopy}>
                      <Text style={[styles.lowStockProdName, { color: colors.navy }]} numberOfLines={1}>
                        {prod.name}
                      </Text>
                      <Text style={[styles.lowStockProdMeta, { color: colors.textSecondary }]}>
                        Category: {prod.category} • Current Stock:{' '}
                        <Text style={{ fontWeight: '800', color: prod.stock === 0 ? colors.danger : colors.citrus }}>
                          {prod.stock} {prod.unit || 'units'}
                        </Text>
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.quickRestockBtn, { backgroundColor: colors.primary }]}
                      onPress={() => {
                        haptics.selection();
                        setRestockProduct(prod);
                      }}
                    >
                      <MaterialCommunityIcons name="plus" size={14} color="#FFFFFF" />
                      <Text style={styles.quickRestockBtnText}>Restock</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* 9. RECENT ORDERS MANAGEMENT */}
          <View style={[styles.recentOrdersSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.recentOrdersHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.navy }]}>Recent Wholesale Orders</Text>
                <Text style={[styles.sectionMeta, { color: colors.textSecondary }]}>
                  {filteredRecentOrders.length} orders shown
                </Text>
              </View>
              <TouchableOpacity onPress={() => navigateSafely('Orders')} hitSlop={6}>
                <Text style={[styles.seeAllText, { color: colors.primary }]}>Full Order Queue →</Text>
              </TouchableOpacity>
            </View>

            {/* STATUS FILTER PILLS */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusFilterRow}>
              {(['all', 'pending', 'packed', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.orderFilterPill,
                    { backgroundColor: '#F1F5F9', borderColor: colors.border },
                    orderStatusFilter === st && [styles.orderFilterPillActive, { backgroundColor: colors.primary }]
                  ]}
                  onPress={() => {
                    haptics.selection();
                    setOrderStatusFilter(st);
                  }}
                >
                  <Text
                    style={[
                      styles.orderFilterText,
                      { color: orderStatusFilter === st ? '#FFFFFF' : colors.textSecondary }
                    ]}
                  >
                    {st === 'all' ? 'All Orders' : st.charAt(0).toUpperCase() + st.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* ORDERS LIST */}
            {filteredRecentOrders.length === 0 ? (
              <View style={styles.ordersEmptyBox}>
                <MaterialCommunityIcons name="clipboard-text-outline" size={40} color={colors.textMuted} />
                <Text style={[styles.ordersEmptyTitle, { color: colors.navy }]}>No matching orders</Text>
                <Text style={[styles.ordersEmptySub, { color: colors.textSecondary }]}>
                  No orders match the selected status filter.
                </Text>
              </View>
            ) : (
              filteredRecentOrders.slice(0, 5).map((order) => {
                const sTone = getOrderStatusTone(order.status);
                const pTone = getPaymentTone(order.paymentStatus || 'DUE');
                const buyerName = getOrderBuyerName(order);
                const buyerPhone = getOrderBuyerPhone(order);
                const dateStr = new Date(order.createdAt || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <View
                    key={order._id}
                    style={[
                      styles.orderRowCard,
                      { backgroundColor: '#F8FAFC', borderColor: colors.border }
                    ]}
                  >
                    {/* ORDER HEADER */}
                    <View style={styles.orderCardTop}>
                      <View style={styles.orderIdGroup}>
                        <Text style={[styles.orderIdText, { color: colors.navy }]}>
                          #{order._id ? order._id.slice(-6).toUpperCase() : 'ORD'}
                        </Text>
                        <Text style={[styles.orderDateText, { color: colors.textSecondary }]}>{dateStr}</Text>
                      </View>
                      <View style={styles.orderBadgesGroup}>
                        <View style={[styles.statusBadge, { backgroundColor: sTone.bg, borderColor: sTone.border }]}>
                          <Text style={[styles.statusBadgeText, { color: sTone.text }]}>{sTone.label}</Text>
                        </View>
                        <View style={[styles.paymentBadge, { backgroundColor: pTone.bg, borderColor: pTone.border }]}>
                          <Text style={[styles.paymentBadgeText, { color: pTone.text }]}>{pTone.label}</Text>
                        </View>
                      </View>
                    </View>

                    {/* BUYER INFO & ITEMS */}
                    <View style={styles.orderCustomerRow}>
                      <MaterialCommunityIcons name="account-outline" size={15} color={colors.primary} />
                      <Text style={[styles.buyerNameText, { color: colors.navy }]} numberOfLines={1}>
                        {buyerName}
                      </Text>
                      <Text style={[styles.orderItemsCountText, { color: colors.textSecondary }]}>
                        • {order.items?.length || 1} item(s)
                      </Text>
                    </View>

                    {/* ORDER FOOTER WITH AMOUNT & ACTIONS */}
                    <View style={styles.orderCardBottom}>
                      <Text style={[styles.orderAmountValue, { color: colors.navy }]}>
                        {formatINR(order.totalAmount || 0)}
                      </Text>

                      <View style={styles.orderActionButtonsRow}>
                        {buyerPhone ? (
                          <TouchableOpacity
                            style={[styles.whatsappIconBtn, { backgroundColor: '#DCFCE7' }]}
                            onPress={() => handleWhatsAppCustomer(buyerPhone, order._id)}
                            hitSlop={6}
                          >
                            <MaterialCommunityIcons name="whatsapp" size={16} color="#15803D" />
                          </TouchableOpacity>
                        ) : null}

                        <TouchableOpacity
                          style={[styles.manageOrderBtn, { backgroundColor: colors.infoSurface }]}
                          onPress={() => navigateSafely('Orders')}
                        >
                          <Text style={[styles.manageOrderBtnText, { color: colors.primary }]}>Details →</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* 10. LIVE ACTIVITY TIMELINE */}
          <View style={[styles.activitySection, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: colors.navy }]}>Real-Time Commercial Activity</Text>
              <Text style={[styles.sectionMeta, { color: colors.textSecondary }]}>Live Event Stream</Text>
            </View>

            <View style={styles.timelineList}>
              {recentOrders.slice(0, 4).map((ord, idx) => (
                <View key={`activity-${ord._id}-${idx}`} style={styles.timelineItem}>
                  <View style={styles.timelineLeft}>
                    <View style={[styles.timelineDot, { backgroundColor: colors.primary }]}>
                      <MaterialCommunityIcons name="cart-check" size={12} color="#FFFFFF" />
                    </View>
                    {idx < 3 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                  </View>
                  <View style={styles.timelineRight}>
                    <Text style={[styles.timelineTitle, { color: colors.navy }]}>
                      Order <Text style={{ fontWeight: '900' }}>#{ord._id ? ord._id.slice(-6).toUpperCase() : 'ORD'}</Text> received for {formatINR(ord.totalAmount || 0)}
                    </Text>
                    <Text style={[styles.timelineSub, { color: colors.textSecondary }]}>
                      Customer: {getOrderBuyerName(ord)} • Status: {String(ord.status || 'PENDING').toUpperCase()}
                    </Text>
                  </View>
                </View>
              ))}

              <View style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, { backgroundColor: colors.success }]}>
                    <MaterialCommunityIcons name="cube-outline" size={12} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.timelineRight}>
                  <Text style={[styles.timelineTitle, { color: colors.navy }]}>
                    Warehouse Catalog inventory initialized & ready for dispatch
                  </Text>
                  <Text style={[styles.timelineSub, { color: colors.textSecondary }]}>
                    AP Enterprises Central Warehouse Database
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      )}

      {/* 11. SIDEBAR COLLAPSIBLE DRAWER & OVERLAY */}
      {drawerOpen && (
        <Animated.View
          style={[styles.drawerOverlay, { opacity: overlayAnim }]}
          pointerEvents={drawerOpen ? 'auto' : 'none'}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeDrawer} />
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.drawerContainer,
          {
            backgroundColor: colors.card,
            borderRightColor: colors.border,
            transform: [{ translateX: drawerAnim }]
          }
        ]}
      >
        <SafeAreaView style={styles.drawerInner} edges={['top', 'bottom', 'left']}>
          {/* DRAWER BRAND HEADER */}
          <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
            <View style={styles.drawerBrandRow}>
              <View style={[styles.drawerLogoWrap, { borderColor: colors.border, backgroundColor: '#FFFFFF' }]}>
                <Image source={logoSource} style={styles.drawerLogoImg} resizeMode="contain" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.drawerBrandTitle, { color: colors.navy }]}>EggKart by AP Enterprises</Text>
                <View style={styles.enterprisePill}>
                  <Text style={styles.enterprisePillText}>ENTERPRISE CONSOLE</Text>
                </View>
              </View>
            </View>
            <TouchableOpacity style={styles.drawerCloseBtn} onPress={closeDrawer} hitSlop={8}>
              <MaterialCommunityIcons name="chevron-left" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* DRAWER MENU ITEMS */}
          <ScrollView style={styles.drawerScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.menuSectionHeader}>
              <Text style={[styles.menuSectionHeaderText, { color: colors.textSecondary }]}>OPERATIONS & CONTROL</Text>
            </View>

            <TouchableOpacity
              style={[styles.drawerItem, styles.drawerItemActive, { backgroundColor: colors.infoSurface }]}
              onPress={closeDrawer}
            >
              <MaterialCommunityIcons name="view-dashboard" size={20} color={colors.primary} />
              <Text style={[styles.drawerItemTextActive, { color: colors.primary }]}>Dashboard Overview</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => navigateSafely('AdminProducts')}
            >
              <MaterialCommunityIcons name="cube-outline" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>Products & Catalog</Text>
              {dashboard?.totalProducts ? (
                <View style={[styles.drawerCountBadge, { backgroundColor: '#F1F5F9' }]}>
                  <Text style={[styles.drawerCountText, { color: colors.textSecondary }]}>{dashboard.totalProducts}</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => navigateSafely('Orders')}
            >
              <MaterialCommunityIcons name="clipboard-list-outline" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>Wholesale Orders</Text>
              {pendingOrdersCount > 0 && (
                <View style={[styles.drawerCountBadge, { backgroundColor: colors.warningSurface }]}>
                  <Text style={[styles.drawerCountText, { color: '#B45309' }]}>{pendingOrdersCount} new</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                closeDrawer();
                setUserModalVisible(true);
              }}
            >
              <MaterialCommunityIcons name="account-group-outline" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>Customer Directory</Text>
              <View style={[styles.drawerCountBadge, { backgroundColor: '#F1F5F9' }]}>
                <Text style={[styles.drawerCountText, { color: colors.textSecondary }]}>{users.length}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => navigateSafely('AdminProducts')}
            >
              <MaterialCommunityIcons name="warehouse" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>Warehouse Inventory</Text>
              {lowStockProducts.length > 0 && (
                <View style={[styles.drawerCountBadge, { backgroundColor: colors.dangerSurface }]}>
                  <Text style={[styles.drawerCountText, { color: colors.danger }]}>{lowStockProducts.length} low</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.menuSectionHeader}>
              <Text style={[styles.menuSectionHeaderText, { color: colors.textSecondary }]}>SYSTEM & PREFERENCES</Text>
            </View>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => navigateSafely('Notifications')}
            >
              <MaterialCommunityIcons name="bell-outline" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>System Notifications</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                closeDrawer();
                setDeveloperNoteVisible(true);
              }}
            >
              <MaterialCommunityIcons name="code-braces" size={20} color={colors.navy} />
              <Text style={[styles.drawerItemText, { color: colors.navy }]}>Developer System Notes</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* DRAWER FOOTER & LOGOUT */}
          <View style={[styles.drawerFooter, { borderTopColor: colors.border, backgroundColor: '#F8FAFC' }]}>
            <View style={styles.drawerProfileRow}>
              <View style={[styles.avatarCircleSmall, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarInitialsSmall}>
                  {(user?.name || 'AD').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.drawerUserName, { color: colors.navy }]} numberOfLines={1}>
                  {user?.name || 'Administrator'}
                </Text>
                <Text style={[styles.drawerUserRole, { color: colors.textSecondary }]}>
                  {user?.email || 'admin@apenterprises.com'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.drawerLogoutBtn}
              onPress={() => {
                closeDrawer();
                openLogoutModal();
              }}
            >
              <MaterialCommunityIcons name="logout" size={18} color={colors.danger} />
              <Text style={[styles.drawerLogoutText, { color: colors.danger }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>

      {/* 12. QUICK RESTOCK MODAL */}
      <AdminQuickRestockModal
        visible={Boolean(restockProduct)}
        product={restockProduct}
        onClose={() => setRestockProduct(null)}
        onSuccess={() => loadData(true)}
      />

      {/* 13. USER DIRECTORY MODAL */}
      <AdminUserManagementModal
        visible={userModalVisible}
        users={users}
        onClose={() => setUserModalVisible(false)}
        onRefreshUsers={() => loadData(true)}
      />

      {/* 14. DEVELOPER NOTE MODAL */}
      <DeveloperNoteModal
        visible={developerNoteVisible}
        onClose={() => setDeveloperNoteVisible(false)}
      />

      {/* 14B. SEND OFFER / PUSH BROADCAST MODAL */}
      <Modal
        visible={broadcastModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!sendingBroadcast) setBroadcastModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.broadcastCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.broadcastHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <MaterialCommunityIcons name="bullhorn-outline" size={22} color="#DB2777" />
                <View>
                  <Text style={[styles.broadcastTitle, { color: colors.navy }]}>Send Buyer Notification</Text>
                  <Text style={[styles.broadcastSub, { color: colors.textSecondary }]}>
                    Pushes to mobile notification bar & inbox
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setBroadcastModalVisible(false)}
                disabled={sendingBroadcast}
                style={[styles.headerIconBtn, { backgroundColor: colors.cardAlt }]}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.broadcastChipsRow}>
              {(
                [
                  { key: 'offer', label: 'Offer / Deal' },
                  { key: 'delivery', label: 'Delivery Notice' },
                  { key: 'system', label: 'Announcement' }
                ] as const
              ).map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.broadcastChip,
                    {
                      borderColor: broadcastType === opt.key ? colors.primary : colors.border,
                      backgroundColor: broadcastType === opt.key ? colors.infoSurface : colors.cardAlt
                    }
                  ]}
                  onPress={() => setBroadcastType(opt.key)}
                >
                  <Text
                    style={[
                      styles.broadcastChipText,
                      { color: broadcastType === opt.key ? colors.primary : colors.textSecondary }
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.broadcastChipsRow}>
              {[
                { label: 'All Categories', value: '' },
                { label: 'Eggs', value: 'Eggs' },
                { label: 'Beverages', value: 'Beverages' },
                { label: 'Wholesale', value: 'Existing Products' }
              ].map((cat) => (
                <TouchableOpacity
                  key={cat.label}
                  style={[
                    styles.broadcastChip,
                    {
                      borderColor: broadcastCategory === cat.value ? '#D97706' : colors.border,
                      backgroundColor: broadcastCategory === cat.value ? '#FFFBEB' : colors.cardAlt
                    }
                  ]}
                  onPress={() => setBroadcastCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.broadcastChipText,
                      { color: broadcastCategory === cat.value ? '#B45309' : colors.textSecondary }
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[
                styles.broadcastInput,
                { backgroundColor: colors.cardAlt, borderColor: colors.border, color: colors.text }
              ]}
              placeholder="Title (e.g. Fresh Farm Eggs Offer - Free Delivery!)"
              placeholderTextColor={colors.textMuted}
              value={broadcastTitle}
              onChangeText={setBroadcastTitle}
            />

            <TextInput
              style={[
                styles.broadcastInput,
                styles.broadcastTextarea,
                { backgroundColor: colors.cardAlt, borderColor: colors.border, color: colors.text }
              ]}
              placeholder="Message (e.g. Order Beverages ₹15,000+ for FREE delivery or Eggs anytime!)"
              placeholderTextColor={colors.textMuted}
              value={broadcastMessage}
              onChangeText={setBroadcastMessage}
              multiline
              numberOfLines={3}
            />

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmCancelBtn, { borderColor: colors.border }]}
                onPress={() => setBroadcastModalVisible(false)}
                disabled={sendingBroadcast}
              >
                <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmLogoutBtn, { backgroundColor: colors.primary }, sendingBroadcast && { opacity: 0.6 }]}
                disabled={sendingBroadcast}
                onPress={async () => {
                  const cleanTitle = broadcastTitle.trim();
                  const cleanMessage = broadcastMessage.trim();
                  if (!cleanTitle || !cleanMessage) {
                    toast.show('Please enter both a notification title and message.', 'error');
                    return;
                  }
                  setSendingBroadcast(true);
                  haptics.mediumImpact();
                  try {
                    const res = await api.post('/admin/notifications/broadcast', {
                      title: cleanTitle,
                      message: cleanMessage,
                      type: broadcastType,
                      category: broadcastCategory || null,
                      targetRole: 'buyer'
                    });
                    const count = res.data?.data?.recipientCount ?? 0;
                    haptics.successNotification();
                    toast.show(`Notification sent to ${count} buyer${count === 1 ? '' : 's'}!`, 'success');
                    setBroadcastTitle('');
                    setBroadcastMessage('');
                    setBroadcastModalVisible(false);
                  } catch (err: any) {
                    haptics.errorNotification();
                    toast.show(getCleanErrorMessage(err, 'Failed to send notification broadcast.'), 'error');
                  } finally {
                    setSendingBroadcast(false);
                  }
                }}
              >
                {sendingBroadcast ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmLogoutText}>Send Push Alert</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 15. LOGOUT CONFIRMATION MODAL */}
      <Modal visible={logoutModalVisible} transparent animationType="none" onRequestClose={closeLogoutModal}>
        <View style={styles.modalOverlay}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15, 23, 42, 0.65)', opacity: logoutOpacityAnim }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={closeLogoutModal} />
          </Animated.View>
          <Animated.View
            style={[
              styles.confirmModalCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: logoutOpacityAnim,
                transform: [{ scale: logoutScaleAnim }]
              }
            ]}
          >
            <View style={[styles.confirmModalIconWrap, { backgroundColor: colors.dangerSurface }]}>
              <MaterialCommunityIcons name="logout-variant" size={28} color={colors.danger} />
            </View>
            <Text style={[styles.confirmModalTitle, { color: colors.navy }]}>Confirm Sign Out</Text>
            <Text style={[styles.confirmModalSubtitle, { color: colors.textSecondary }]}>
              Are you sure you want to end your current administrator session?
            </Text>
            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmCancelBtn, { borderColor: colors.border }]}
                onPress={closeLogoutModal}
                disabled={signingOut}
              >
                <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmLogoutBtn, { backgroundColor: colors.danger }]}
                onPress={handleConfirmLogout}
                disabled={signingOut}
              >
                <Text style={styles.confirmLogoutText}>{signingOut ? 'Signing out...' : 'Sign Out'}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1
  },
  headerLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerLogoWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerLogoImg: {
    width: '100%',
    height: '100%'
  },
  breadcrumbWrap: {
    gap: 1,
    flex: 1
  },
  breadcrumbSuper: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  breadcrumbTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: -0.2
  },
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  badgeDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444'
  },
  profileAvatarWrap: {
    position: 'relative',
    borderWidth: 1.5,
    borderRadius: radius.pill,
    padding: 1
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900'
  },
  onlineStatusDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 14
  },
  welcomeCard: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  welcomeTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10
  },
  welcomeCopy: {
    flex: 1,
    gap: 4
  },
  greetingText: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3
  },
  greetingSub: {
    fontSize: 12,
    lineHeight: 17
  },
  refreshIconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  welcomeBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  livePillText: {
    fontSize: 11,
    fontWeight: '800'
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill
  },
  datePillText: {
    fontSize: 11,
    fontWeight: '700'
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
    ...shadows.sm
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    padding: 0
  },
  kpiSection: {
    gap: 10
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2
  },
  sectionMeta: {
    fontSize: 11,
    fontWeight: '600'
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10
  },
  kpiCard: {
    width: '48%',
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    gap: 4,
    ...shadows.card
  },
  kpiCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  kpiIconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  kpiTrendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill
  },
  kpiTrendText: {
    fontSize: 10,
    fontWeight: '800'
  },
  kpiAlertBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  kpiAlertText: {
    fontSize: 9.5,
    fontWeight: '800'
  },
  kpiMainNumber: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600'
  },
  kpiSparklineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 22,
    marginTop: 6
  },
  sparkBar: {
    width: 5,
    borderRadius: 2
  },
  quickActionsSection: {
    gap: 2
  },
  quickActionsScroll: {
    gap: 8,
    paddingVertical: 4
  },
  quickActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    ...shadows.sm
  },
  quickActionItemTextWhite: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800'
  },
  quickActionItemText: {
    fontSize: 12.5,
    fontWeight: '700'
  },
  lowStockSection: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  lowStockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  lowStockTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  lowStockIconCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  lowStockTitle: {
    fontSize: 14,
    fontWeight: '800'
  },
  lowStockSub: {
    fontSize: 11
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '800'
  },
  lowStockList: {
    gap: 8
  },
  lowStockItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 10
  },
  lowStockItemCopy: {
    flex: 1,
    gap: 2
  },
  lowStockProdName: {
    fontSize: 13,
    fontWeight: '800'
  },
  lowStockProdMeta: {
    fontSize: 11
  },
  quickRestockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm
  },
  quickRestockBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800'
  },
  recentOrdersSection: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  recentOrdersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statusFilterRow: {
    gap: 6,
    paddingVertical: 2
  },
  orderFilterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  orderFilterPillActive: {
    borderColor: 'transparent'
  },
  orderFilterText: {
    fontSize: 11,
    fontWeight: '700'
  },
  ordersEmptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 4
  },
  ordersEmptyTitle: {
    fontSize: 14,
    fontWeight: '800'
  },
  ordersEmptySub: {
    fontSize: 11.5
  },
  orderRowCard: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 8
  },
  orderCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  orderIdGroup: {
    gap: 2
  },
  orderIdText: {
    fontSize: 13,
    fontWeight: '900'
  },
  orderDateText: {
    fontSize: 10.5
  },
  orderBadgesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  statusBadgeText: {
    fontSize: 9.5,
    fontWeight: '800'
  },
  paymentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  paymentBadgeText: {
    fontSize: 9,
    fontWeight: '800'
  },
  orderCustomerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  buyerNameText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1
  },
  orderItemsCountText: {
    fontSize: 11
  },
  orderCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2
  },
  orderAmountValue: {
    fontSize: 14.5,
    fontWeight: '900'
  },
  orderActionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  whatsappIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  manageOrderBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm
  },
  manageOrderBtnText: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  activitySection: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 12,
    ...shadows.card
  },
  timelineList: {
    gap: 12,
    marginTop: 4
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10
  },
  timelineLeft: {
    alignItems: 'center',
    width: 20
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 4
  },
  timelineRight: {
    flex: 1,
    gap: 2
  },
  timelineTitle: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17
  },
  timelineSub: {
    fontSize: 10.5
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16
  },
  // DRAWER STYLES
  drawerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    zIndex: 998
  },
  drawerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    borderRightWidth: 1,
    zIndex: 999,
    ...shadows.modal
  },
  drawerInner: {
    flex: 1
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1
  },
  drawerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  drawerLogoWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center'
  },
  drawerLogoImg: {
    width: '100%',
    height: '100%'
  },
  drawerBrandTitle: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2
  },
  enterprisePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2
  },
  enterprisePillText: {
    color: '#93C5FD',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.5
  },
  drawerCloseBtn: {
    padding: 4
  },
  drawerScroll: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10
  },
  menuSectionHeader: {
    paddingHorizontal: 8,
    paddingTop: 12,
    paddingBottom: 6
  },
  menuSectionHeaderText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
    marginBottom: 4
  },
  drawerItemActive: {},
  drawerItemText: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1
  },
  drawerItemTextActive: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1
  },
  drawerCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill
  },
  drawerCountText: {
    fontSize: 10.5,
    fontWeight: '800'
  },
  drawerFooter: {
    padding: 14,
    borderTopWidth: 1,
    gap: 10
  },
  drawerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  avatarCircleSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarInitialsSmall: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900'
  },
  drawerUserName: {
    fontSize: 12.5,
    fontWeight: '800'
  },
  drawerUserRole: {
    fontSize: 10.5
  },
  drawerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4
  },
  drawerLogoutText: {
    fontSize: 12.5,
    fontWeight: '800'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  confirmModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    ...shadows.modal
  },
  confirmModalIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  confirmModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6
  },
  confirmModalSubtitle: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18
  },
  confirmModalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%'
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmCancelText: {
    fontSize: 13,
    fontWeight: '700'
  },
  confirmLogoutBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmLogoutText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800'
  },
  broadcastCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    ...shadows.modal
  },
  broadcastHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  broadcastTitle: {
    fontSize: 16,
    fontWeight: '900'
  },
  broadcastSub: {
    fontSize: 11.5,
    marginTop: 1
  },
  broadcastChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  broadcastChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1
  },
  broadcastChipText: {
    fontSize: 11.5,
    fontWeight: '700'
  },
  broadcastInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5
  },
  broadcastTextarea: {
    minHeight: 82,
    textAlignVertical: 'top'
  }
});
