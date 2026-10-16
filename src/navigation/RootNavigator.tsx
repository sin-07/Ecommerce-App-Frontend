import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { restoreSession } from '../redux/slices/authSlice';
import { AccountScreen } from '../screens/AccountScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';
import { AdminProductsScreen } from '../screens/AdminProductsScreen';
import { AddProductScreen } from '../screens/AddProductScreen';
import { CatalogScreen } from '../screens/CatalogScreen';
import { CartScreen } from '../screens/CartScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { SellerDashboardScreen } from '../screens/SellerDashboardScreen';
import { ForceUpdateScreen } from '../screens/ForceUpdateScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { WishlistScreen } from '../screens/WishlistScreen';
import { checkAppUpdate, AppUpdateStatus } from '../utils/appVersion';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user, restoring } = useAppSelector((state) => state.auth);
  const { colors } = useTheme();
  const [splashFinished, setSplashFinished] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus | null>(null);

  const performVersionCheck = async () => {
    try {
      const res = await checkAppUpdate();
      setUpdateStatus(res);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    dispatch(restoreSession());
    performVersionCheck();
  }, [dispatch]);

  const showSplash = restoring || !splashFinished;
  const isForceUpdate = Boolean(updateStatus?.updateRequired);

  const navTheme = useMemo(() => {
    return {
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        primary: colors.primary,
        background: colors.bg,
        card: colors.card,
        text: colors.text,
        border: colors.border
      }
    };
  }, [colors]);

  const screenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.card },
      headerTintColor: colors.text,
      headerTitleStyle: { fontWeight: '800' as const },
      headerShadowVisible: false,
      animation: 'slide_from_right' as const,
      contentStyle: { backgroundColor: colors.bg }
    }),
    [colors]
  );

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={screenOptions}>
        {showSplash ? (
          <Stack.Screen name="Splash" options={{ headerShown: false }}>
            {(props) => <SplashScreen {...props} onFinish={() => setSplashFinished(true)} />}
          </Stack.Screen>
        ) : isForceUpdate ? (
          <Stack.Screen name="ForceUpdate" options={{ headerShown: false }}>
            {() => (
              <ForceUpdateScreen
                config={updateStatus?.config ?? null}
                installedVersion={updateStatus?.installedVersion ?? '1.0.0'}
                onRecheck={performVersionCheck}
              />
            )}
          </Stack.Screen>
        ) : null}

        {!showSplash && !isForceUpdate && user?.role === 'admin' ? (
          <>
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AdminProducts" component={AdminProductsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AddProduct" component={AddProductScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SellerDashboard" component={SellerDashboardScreen} options={{ title: 'Edit Product' }} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
            <Stack.Screen name="Orders" component={OrdersScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ title: 'Product Details' }} />
            <Stack.Screen name="Catalog" component={CatalogScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />
          </>
        ) : null}

        {!showSplash && !isForceUpdate && user?.role === 'seller' ? (
          <>
            <Stack.Screen name="SellerDashboard" component={SellerDashboardScreen} options={{ title: 'Seller Dashboard' }} />
            <Stack.Screen name="AddProduct" component={AddProductScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ title: 'Product Details' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
            <Stack.Screen name="Orders" component={OrdersScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Catalog" component={CatalogScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />
          </>
        ) : null}

        {!showSplash && !isForceUpdate && (!user || user?.role === 'buyer') ? (
          <>
            <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Catalog" component={CatalogScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ title: 'Product Details' }} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Cart" component={CartScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Orders" component={OrdersScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Account" component={AccountScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        ) : null}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
