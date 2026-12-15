// components/IpSettingsModal.tsx
import React, { useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { getBaseUrl, setBaseUrl } from '../api/client';
import { F, R } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function IpSettingsModal({ visible, onClose }: Props) {
  const { C, mode } = useTheme();
  const [ip, setIp] = useState(getBaseUrl().replace('http://', '').replace('https://', ''));

  const handleSave = async () => {
    await setBaseUrl(ip);
    onClose();
  };

  // Reset IP when modal opens
React.useEffect(() => {
  if (visible) {
    setIp(getBaseUrl().replace('http://', '').replace('https://', ''));
  }
}, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={[s.modal, { backgroundColor: C.surface }]}>
          <View style={[s.modalShadow, { shadowColor: C.shadowDark }]} />
          <View style={[s.modalInner, { shadowColor: C.shadowLight }]}>

            <Text style={[s.title, { color: mode === 'dark' ? '#f5f5f5' : '#1a1a1a' }]}>
              ESP32 IP Settings
            </Text>

            <View style={[s.inputContainer, { backgroundColor: C.raised, borderColor: C.border }]}>
              <TextInput
                style={[s.input, { color: mode === 'dark' ? '#f5f5f5' : '#1a1a1a' }]}
                value={ip}
                onChangeText={setIp}
                placeholder="192.168.4.1"
                placeholderTextColor={C.dim}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                accessibilityLabel="ESP32 controller address"
              />
            </View>

            <View style={s.buttons}>
              <Pressable
                accessibilityRole="button"
                style={[s.btn, { backgroundColor: C.raised }]}
                onPress={onClose}
              >
                <Text style={[s.btnText, { color: mode === 'dark' ? '#f5f5f5' : '#1a1a1a' }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[s.btn, s.btnSave, { backgroundColor: C.amber }]}
                onPress={handleSave}
              >
                <Text style={[s.btnText, { color: C.onAccent }]}>Save</Text>
              </Pressable>
            </View>

          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    marginHorizontal: 24,
    borderRadius: R.lg,
    overflow: 'hidden',
  },
  modalShadow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0,
    shadowRadius: 12,
    elevation: 0,
  },
  modalInner: {
    padding: 24,
    shadowOffset: { width: -3, height: -3 },
    shadowOpacity: 0,
    shadowRadius: 8,
  },
  title: {
    fontFamily: F.bold,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  inputContainer: {
    borderRadius: R.md,
    borderWidth: 1,
    marginBottom: 20,
  },
  input: {
    fontFamily: F.mono,
    fontSize: 14,
    padding: 14,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: R.sm,
    alignItems: 'center',
  },
  btnSave: {
    flex: 1,
  },
  btnText: {
    fontFamily: F.bold,
    fontSize: 14,
  },
});
