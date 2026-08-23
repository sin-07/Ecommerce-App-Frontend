import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { api, API_BASE_URL, getCleanErrorMessage } from '../constants/api';
import { radius, shadows } from '../constants/theme';
import { Product } from '../constants/types';
import { useTheme } from '../contexts/ThemeContext';
import { formatINR } from '../utils/currency';
import { haptics } from '../utils/haptics';
import { toast } from '../utils/toast';

interface Props {
  visible: boolean;
  product: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminQuickRestockModal: React.FC<Props> = ({
  visible,
  product,
  onClose,
  onSuccess
}) => {
  const { colors } = useTheme();
  const [addedStock, setAddedStock] = useState('25');
  const [submitting, setSubmitting] = useState(false);

  const scale = useRef(new Animated.Value(0.35)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      scale.setValue(0.35);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          friction: 4.8,
          tension: 90,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true
        })
      ]).start();
    }
  }, [visible, scale, opacity]);

  const handleClose = () => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.06,
        duration: 70,
        useNativeDriver: true
      }),
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0.3,
          duration: 160,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true
        })
      ])
    ]).start(() => onClose());
  };

  if (!product) return null;

  const currentStock = Number(product.stock || 0);
  const addQty = Math.max(1, Number(addedStock) || 0);
  const newStock = currentStock + addQty;

  const handleQuickAdd = (qty: number) => {
    haptics.selection();
    setAddedStock(String(qty));
  };

  const handleSaveRestock = async () => {
    if (!product || addQty <= 0) return;
    setSubmitting(true);
    haptics.mediumImpact();

    try {
      // Direct REST API stock update via updateProduct endpoint
      const formData = new FormData();
      formData.append('stock', String(newStock));
      formData.append('availabilityStatus', 'active');
      formData.append('isActive', 'true');

      await api.put(`/admin/products/${product._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      haptics.successNotification();
      toast.show(`Warehouse stock updated: ${product.name} now has ${newStock} units.`, 'success');
      onSuccess();
      handleClose();
    } catch (err: any) {
      haptics.errorNotification();
      toast.show(getCleanErrorMessage(err, 'Failed to update warehouse stock.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resolvedImage = product.imageUrl
    ? product.imageUrl.startsWith('http')
      ? product.imageUrl
      : `${API_BASE_URL.replace('/api', '')}${product.imageUrl}`
    : '';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15, 23, 42, 0.65)', opacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              opacity,
              transform: [{ scale }]
            }
          ]}
        >
          {/* MODAL HEADER */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerIcon, { backgroundColor: colors.infoSurface }]}>
                <MaterialCommunityIcons name="cube-send" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.modalTitle, { color: colors.navy }]}>Quick Warehouse Restock</Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Immediate inventory replenishment
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* PRODUCT CARD SUMMARY */}
          <View style={[styles.productSummaryBox, { backgroundColor: '#F8FAFC', borderColor: colors.border }]}>
            {resolvedImage ? (
              <Image source={{ uri: resolvedImage }} style={styles.productImg} resizeMode="cover" />
            ) : (
              <View style={[styles.placeholderImg, { backgroundColor: colors.infoSurface }]}>
                <MaterialCommunityIcons name="cube-outline" size={24} color={colors.primary} />
              </View>
            )}
            <View style={styles.productSummaryCopy}>
              <Text style={[styles.productName, { color: colors.navy }]} numberOfLines={1}>
                {product.name}
              </Text>
              <Text style={[styles.productMeta, { color: colors.textSecondary }]}>
                {product.category} • {formatINR(product.price)} / {product.unit || 'unit'}
              </Text>
              <View style={styles.currentStockRow}>
                <Text style={[styles.stockLabel, { color: colors.textSecondary }]}>Current Stock:</Text>
                <Text
                  style={[
                    styles.stockValue,
                    { color: currentStock <= 0 ? colors.danger : currentStock < 10 ? colors.citrus : colors.success }
                  ]}
                >
                  {currentStock} {product.unit || 'units'}
                </Text>
              </View>
            </View>
          </View>

          {/* QUICK ADD PRESETS */}
          <Text style={[styles.inputLabel, { color: colors.navy }]}>Add Quantity</Text>
          <View style={styles.chipsRow}>
            {[10, 25, 50, 100, 200].map((qty) => (
              <TouchableOpacity
                key={qty}
                style={[
                  styles.chipBtn,
                  { backgroundColor: '#F1F5F9', borderColor: colors.border },
                  addedStock === String(qty) && [styles.chipBtnActive, { backgroundColor: colors.primary }]
                ]}
                onPress={() => handleQuickAdd(qty)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: addedStock === String(qty) ? '#FFFFFF' : colors.textSecondary }
                  ]}
                >
                  +{qty}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* CUSTOM INPUT */}
          <View style={[styles.inputBox, { backgroundColor: '#F8FAFC', borderColor: colors.border }]}>
            <MaterialCommunityIcons name="plus-box-outline" size={20} color={colors.primary} />
            <TextInput
              style={[styles.input, { color: colors.navy }]}
              value={addedStock}
              onChangeText={setAddedStock}
              keyboardType="number-pad"
              placeholder="Custom quantity"
              placeholderTextColor={colors.textMuted}
            />
            <Text style={[styles.inputUnit, { color: colors.textSecondary }]}>{product.unit || 'units'}</Text>
          </View>

          {/* RESULTING TOTAL STOCK PREVIEW */}
          <View style={[styles.previewRow, { backgroundColor: colors.infoSurface, borderColor: colors.infoBorder }]}>
            <MaterialCommunityIcons name="check-circle-outline" size={18} color={colors.primary} />
            <Text style={[styles.previewText, { color: colors.primary }]}>
              New Total: <Text style={{ fontWeight: '900' }}>{newStock} {product.unit || 'units'}</Text>
            </Text>
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.cancelBtn, { borderColor: colors.border }]}
              onPress={onClose}
              disabled={submitting}
            >
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
              onPress={handleSaveRestock}
              disabled={submitting || addQty <= 0}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmText}>Confirm Restock</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: 20,
    ...shadows.modal
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  headerIcon: {
    width: 36,
    height: 36,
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
  productSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 12,
    marginBottom: 16
  },
  productImg: {
    width: 48,
    height: 48,
    borderRadius: radius.sm
  },
  placeholderImg: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  productSummaryCopy: {
    flex: 1,
    gap: 2
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '800'
  },
  productMeta: {
    fontSize: 11
  },
  currentStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2
  },
  stockLabel: {
    fontSize: 11
  },
  stockValue: {
    fontSize: 12,
    fontWeight: '800'
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap'
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1
  },
  chipBtnActive: {
    borderColor: 'transparent'
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700'
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 14
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    padding: 0
  },
  inputUnit: {
    fontSize: 12,
    fontWeight: '600'
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    marginBottom: 18
  },
  previewText: {
    fontSize: 12.5
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700'
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.md
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800'
  }
});
