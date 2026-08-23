import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, getCleanErrorMessage } from '../../constants/api';
import { CartItem } from '../../constants/types';

type CartState = {
  items: CartItem[];
  loading: boolean;
  pendingItems: Record<string, boolean>; // productId -> boolean
  error: string | null;
};

const initialState: CartState = {
  items: [],
  loading: false,
  pendingItems: {},
  error: null
};

const mapCart = (payload: any): CartItem[] => {
  if (!payload || !Array.isArray(payload.items)) return [];
  return payload.items.filter(
    (item: any) =>
      item &&
      item.product &&
      (typeof item.product === 'object' ? Boolean(item.product._id) : typeof item.product === 'string' && item.product.trim().length > 0)
  );
};
const CART_STORAGE_KEY = '@b2b-cart-v1';

const persistCart = async (items: CartItem[]) => {
  try {
    await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors so cart API flow remains usable.
  }
};

export const hydrateCart = createAsyncThunk('cart/hydrate', async () => {
  try {
    const raw = await AsyncStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [] as CartItem[];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [] as CartItem[];
    return parsed.filter(
      (item: any) =>
        item &&
        item.product &&
        (typeof item.product === 'object' ? Boolean(item.product._id) : typeof item.product === 'string' && item.product.trim().length > 0)
    ) as CartItem[];
  } catch {
    return [] as CartItem[];
  }
});

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/cart');
    const items = mapCart(res.data.data);
    await persistCart(items);
    return items;
  } catch (error: any) {
    const cleanMsg = getCleanErrorMessage(error, 'Failed to fetch cart');
    if (__DEV__) console.error('[CartThunk] fetchCart failed:', error?.message || cleanMsg);
    return rejectWithValue(cleanMsg);
  }
});

export const addCartItem = createAsyncThunk(
  'cart/addItem',
  async (payload: { productId: string; quantity: number }, { rejectWithValue }) => {
    try {
      const res = await api.post('/cart/items', payload);
      const items = mapCart(res.data.data);
      await persistCart(items);
      return items;
    } catch (error: any) {
      const cleanMsg = getCleanErrorMessage(error, 'Failed to add item to cart');
      if (__DEV__) console.error('[CartThunk] addCartItem failed:', error?.message || cleanMsg);
      return rejectWithValue(cleanMsg);
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateItem',
  async (payload: { productId: string; quantity: number }, { rejectWithValue }) => {
    try {
      const res = await api.put('/cart/items', payload);
      const items = mapCart(res.data.data);
      await persistCart(items);
      return items;
    } catch (error: any) {
      const cleanMsg = getCleanErrorMessage(error, 'Failed to update item quantity');
      if (__DEV__) console.error('[CartThunk] updateCartItem failed:', error?.message || cleanMsg);
      return rejectWithValue(cleanMsg);
    }
  }
);

export const removeCartItem = createAsyncThunk('cart/removeItem', async (productId: string, { rejectWithValue }) => {
  try {
    const res = await api.delete(`/cart/items/${productId}`);
    const items = mapCart(res.data.data);
    await persistCart(items);
    return items;
  } catch (error: any) {
    const cleanMsg = getCleanErrorMessage(error, 'Failed to remove item from cart');
    if (__DEV__) console.error('[CartThunk] removeCartItem failed:', error?.message || cleanMsg);
    return rejectWithValue(cleanMsg);
  }
});

export const clearCart = createAsyncThunk('cart/clear', async (_, { rejectWithValue }) => {
  try {
    await api.delete('/cart');
    const items = [] as CartItem[];
    await persistCart(items);
    return items;
  } catch (error: any) {
    const cleanMsg = getCleanErrorMessage(error, 'Failed to clear cart');
    if (__DEV__) console.error('[CartThunk] clearCart failed:', error?.message || cleanMsg);
    return rejectWithValue(cleanMsg);
  }
});

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(hydrateCart.fulfilled, (state, action) => {
        if (!state.items.length && action.payload.length) {
          state.items = action.payload;
        }
      })
      // ADD ITEM PENDING / FULFILLED / REJECTED
      .addCase(addCartItem.pending, (state, action) => {
        state.pendingItems[action.meta.arg.productId] = true;
      })
      .addCase(addCartItem.fulfilled, (state, action) => {
        delete state.pendingItems[action.meta.arg.productId];
        state.items = action.payload;
      })
      .addCase(addCartItem.rejected, (state, action) => {
        delete state.pendingItems[action.meta.arg.productId];
      })
      // UPDATE ITEM PENDING / FULFILLED / REJECTED
      .addCase(updateCartItem.pending, (state, action) => {
        state.pendingItems[action.meta.arg.productId] = true;
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        delete state.pendingItems[action.meta.arg.productId];
        state.items = action.payload;
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        delete state.pendingItems[action.meta.arg.productId];
      })
      // REMOVE ITEM PENDING / FULFILLED / REJECTED
      .addCase(removeCartItem.pending, (state, action) => {
        state.pendingItems[action.meta.arg] = true;
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        delete state.pendingItems[action.meta.arg];
        state.items = action.payload;
      })
      .addCase(removeCartItem.rejected, (state, action) => {
        delete state.pendingItems[action.meta.arg];
      })
      // CLEAR CART
      .addCase(clearCart.fulfilled, (state, action) => {
        state.items = action.payload;
        state.pendingItems = {};
      });
  }
});

export default cartSlice.reducer;
