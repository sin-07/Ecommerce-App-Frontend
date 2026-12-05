import { Linking } from 'react-native';
import { toast } from '../utils/toast';

export const HELPLINE_NUMBER_RAW = '+919189249329';
export const HELPLINE_NUMBER_DISPLAY = '+91 9189249329';
export const HELPLINE_TEL_URL = `tel:${HELPLINE_NUMBER_RAW}`;
export const HELPLINE_WHATSAPP_URL = 'https://wa.me/919189249329';

export const openHelplineCall = async () => {
  try {
    await Linking.openURL(HELPLINE_TEL_URL);
  } catch {
    toast.error(`Please dial ${HELPLINE_NUMBER_DISPLAY} to reach AP Enterprises support.`);
  }
};

export const openHelplineWhatsApp = async () => {
  try {
    await Linking.openURL(HELPLINE_WHATSAPP_URL);
  } catch {
    toast.error(`Unable to open WhatsApp. Reach us at ${HELPLINE_NUMBER_DISPLAY}.`);
  }
};
