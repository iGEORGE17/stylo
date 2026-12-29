import { View } from 'react-native';

import { AppText, type TextVariant } from './app-text';

interface DetailRowProps {
  label: string;
  value: string;
  /** body-sm in the booking summary, body-md on the receipt and admin details. */
  labelVariant?: TextVariant;
  valueVariant?: TextVariant;
  tabular?: boolean;
  className?: string;
}

/** "Service ........ Haircut" row used in summaries and receipts. */
export function DetailRow({
  label,
  value,
  labelVariant = 'body-md',
  valueVariant = 'label-md',
  tabular,
  className = '',
}: DetailRowProps) {
  return (
    <View className={`flex-row items-start justify-between gap-md ${className}`}>
      <AppText variant={labelVariant} tone="secondary" className="shrink-0">
        {label}
      </AppText>
      <AppText variant={valueVariant} tabular={tabular} className="flex-1 text-right">
        {value}
      </AppText>
    </View>
  );
}
