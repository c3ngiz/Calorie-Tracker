import { IconX } from '@/components/Icons';
import { useColorScheme } from 'nativewind';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getThemeColors } from '@/constants/theme';
import { Z_CLASS, Z_INDEX, getLayerStyle } from '@/constants/zIndex';

interface SheetModalProps {
  visible: boolean;
  onClose: () => void;
  position?: 'bottom' | 'top';
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  showHandle?: boolean;
  keyboardAvoiding?: boolean;
  scrollable?: boolean;
  closeAccessibilityLabel?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Reusable top or bottom modal drawer with unified backdrop, safe-area padding,
 * and automatic keyboard avoidance for sheets containing text inputs.
 */
export function SheetModal({
  visible,
  onClose,
  position = 'bottom',
  title,
  subtitle,
  eyebrow,
  showHandle,
  keyboardAvoiding = false,
  scrollable = false,
  closeAccessibilityLabel = 'Close sheet',
  headerRight,
  children,
}: SheetModalProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getThemeColors(colorScheme);

  const isTop = position === 'top';
  const shouldShowHandle = showHandle ?? !isTop;

  const sheetPaddingStyle = isTop
    ? { paddingTop: Math.max(insets.top, 12) + 8, maxHeight: '90%' as const }
    : { paddingBottom: Math.max(insets.bottom, 16) + 8, maxHeight: '90%' as const };

  const sheetContent = (
    <View
      className={`${
        isTop ? 'rounded-b-[23px] pb-4' : 'rounded-t-[23px] pt-3.5'
      } bg-white px-5 dark:bg-[#2E333F] ${Z_CLASS.modal}`}
      style={[getLayerStyle('modal'), sheetPaddingStyle]}
    >
      {shouldShowHandle ? (
        <View className="mb-3 items-center">
          <View className="h-1 w-8 rounded-full bg-[#C5CDDC] dark:bg-[#64738F]" />
        </View>
      ) : null}

      {title || headerRight ? (
        <View className={subtitle ? 'mb-1' : 'mb-3.5'}>
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1">
              {eyebrow ? (
                <Text className="text-[10px] font-bold tracking-[1.35px] text-[#2954E8] uppercase dark:text-[#ADB9FF]">
                  {eyebrow}
                </Text>
              ) : null}
              {title ? (
                <Text
                  className={`${
                    eyebrow ? 'mt-0.5 ' : ''
                  }text-[22px] font-bold tracking-tight text-[#141822] dark:text-[#F2F5FC]`}
                >
                  {title}
                </Text>
              ) : null}
            </View>

            {headerRight ?? (
              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityLabel={closeAccessibilityLabel}
                className="h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-[#F2F4F8] active:opacity-80 dark:bg-[#373D4B]"
              >
                <IconX size={18} color={colors.textPrimary} strokeWidth={1.8} />
              </Pressable>
            )}
          </View>
        </View>
      ) : null}

      {subtitle ? (
        <Text className="mb-3.5 text-[13px] font-medium text-[#575F70] dark:text-[#B6C2D7]">
          {subtitle}
        </Text>
      ) : null}

      {scrollable ? (
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1">
        <Pressable
          onPress={onClose}
          className={`absolute inset-0 ${Z_CLASS.backdrop}`}
          style={{ zIndex: Z_INDEX.backdrop, elevation: 0, backgroundColor: colors.backdrop }}
        />

        {keyboardAvoiding && !isTop ? (
          <KeyboardAvoidingView
            behavior="padding"
            automaticOffset={false}
            pointerEvents="box-none"
            className={`flex-1 justify-end ${Z_CLASS.modal}`}
            style={{ zIndex: Z_INDEX.modal, elevation: 0 }}
          >
            {sheetContent}
          </KeyboardAvoidingView>
        ) : (
          <View
            pointerEvents="box-none"
            className={`flex-1 ${isTop ? 'justify-start' : 'justify-end'} ${Z_CLASS.modal}`}
            style={{ zIndex: Z_INDEX.modal, elevation: 0 }}
          >
            {sheetContent}
          </View>
        )}
      </View>
    </Modal>
  );
}
