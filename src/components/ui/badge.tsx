import { View } from 'react-native';

import { STATUS_LABEL } from '@/features/appointments/status';
import type { AppointmentStatus } from '@/types/domain';

import { AppText, type TextTone } from './app-text';

type BadgeTone = 'success' | 'pending' | 'muted' | 'error' | 'outline';

const STYLES: Record<BadgeTone, { container: string; text: TextTone }> = {
  success: { container: 'bg-olive-tint', text: 'olive' },
  pending: { container: 'bg-pending-tint', text: 'pending' },
  muted: { container: 'bg-surface-muted', text: 'muted' },
  error: { container: 'bg-error-tint', text: 'error-tint' },
  outline: { container: 'bg-surface border border-border', text: 'secondary' },
};

export function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  const style = STYLES[tone];
  return (
    <View className={`self-start rounded-full px-sm py-xs ${style.container}`}>
      <AppText variant="label-sm" tone={style.text} tabular>
        {label}
      </AppText>
    </View>
  );
}

const STATUS_TONE: Record<AppointmentStatus, BadgeTone> = {
  pending: 'pending',
  confirmed: 'success',
  completed: 'muted',
  cancelled: 'error',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}
