import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarOff, Trash } from 'lucide-react-native';
import { Alert, View } from 'react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SelectField } from '@/components/ui/select-field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { Toggle } from '@/components/ui/toggle';
import { getErrorMessage } from '@/data/errors';
import { useBlockedSlots, useCreateBlockedSlot, useDeleteBlockedSlot } from '@/features/availability/queries';
import { blockedSlotFormSchema, type BlockedSlotFormValues } from '@/features/availability/schema';
import { TIME_OPTIONS } from '@/features/availability/time-options';
import { dateRange, formatLongDate, formatShortDate, formatTime, MINUTES_PER_DAY, salonNow } from '@/lib/time';
import type { BlockedSlot } from '@/types/domain';

const BLOCKABLE_DAYS = 90;

export default function BlockAvailabilityScreen() {
  const today = salonNow().date;
  const blockedSlots = useBlockedSlots(today);
  const createBlock = useCreateBlockedSlot();
  const deleteBlock = useDeleteBlockedSlot();
  const dateOptions = dateRange(today, BLOCKABLE_DAYS).map((date) => ({ value: date, label: formatLongDate(date) }));

  const { control, handleSubmit, reset } = useForm<BlockedSlotFormValues>({
    resolver: zodResolver(blockedSlotFormSchema),
    defaultValues: { date: today, isFullDay: false, startMinutes: 12 * 60, endMinutes: 14 * 60, reason: '' },
  });
  const isFullDay = useWatch({ control, name: 'isFullDay' });

  const onBlock = handleSubmit((values) => {
    if (createBlock.isPending) return;
    createBlock.mutate(
      {
        date: values.date,
        isFullDay: values.isFullDay,
        startMinutes: values.isFullDay ? 0 : values.startMinutes,
        endMinutes: values.isFullDay ? MINUTES_PER_DAY : values.endMinutes,
        reason: values.reason.trim() || null,
      },
      { onSuccess: () => reset({ ...values, reason: '' }) },
    );
  });

  const confirmDelete = (slot: BlockedSlot) =>
    Alert.alert('Remove this blocked period?', `${describeBlock(slot)} will open for booking again.`, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteBlock.mutate(slot.id) },
    ]);

  return (
    <Screen header={<ScreenHeader title="Block availability" />}>
      <View className="gap-md">
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <SelectField
              label="Date"
              accessibilityLabel="Date"
              icon="calendar"
              value={field.value}
              onChange={field.onChange}
              options={dateOptions}
            />
          )}
        />
        <Controller
          control={control}
          name="isFullDay"
          render={({ field }) => (
            <Card className="flex-row items-center justify-between">
              <AppText variant="title-md">Full day</AppText>
              <Toggle value={field.value} onValueChange={field.onChange} accessibilityLabel="Block full day" />
            </Card>
          )}
        />
        {!isFullDay && (
          <View className="flex-row gap-sm">
            <View className="flex-1">
              <Controller
                control={control}
                name="startMinutes"
                render={({ field }) => (
                  <SelectField
                    label="Start time"
                    accessibilityLabel="Start time"
                    value={field.value}
                    onChange={field.onChange}
                    options={TIME_OPTIONS}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="endMinutes"
                render={({ field, fieldState }) => (
                  <SelectField
                    label="End time"
                    accessibilityLabel="End time"
                    value={field.value}
                    onChange={field.onChange}
                    options={TIME_OPTIONS}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </View>
          </View>
        )}
        <FormTextField
          control={control}
          name="reason"
          label="Reason"
          optional
          maxLength={120}
          placeholder="e.g. Public holiday or maintenance"
        />
        {createBlock.isError && (
          <AppText variant="body-sm" tone="error">
            {getErrorMessage(createBlock.error)}
          </AppText>
        )}
        <Button label="Block time" loading={createBlock.isPending} onPress={onBlock} />
      </View>

      <View className="gap-sm">
        <AppText variant="title-lg" accessibilityRole="header">
          Upcoming blocked periods
        </AppText>
        {deleteBlock.isError && (
          <AppText variant="body-sm" tone="error">
            {getErrorMessage(deleteBlock.error)}
          </AppText>
        )}
        {blockedSlots.isPending ? (
          <LoadingState />
        ) : blockedSlots.isError ? (
          <ErrorState error={blockedSlots.error} onRetry={() => blockedSlots.refetch()} />
        ) : blockedSlots.data.length === 0 ? (
          <EmptyState
            icon={CalendarOff}
            title="No blocked periods"
            message="Dates and times you block will appear here."
          />
        ) : (
          blockedSlots.data.map((slot) => (
            <Card key={slot.id} className="flex-row items-center justify-between gap-sm">
              <View className="flex-1 gap-xs">
                <AppText variant="title-md" tabular>
                  {describeBlock(slot)}
                </AppText>
                {slot.reason && (
                  <AppText variant="body-sm" tone="secondary">
                    {slot.reason}
                  </AppText>
                )}
              </View>
              <IconButton
                icon={Trash}
                variant="ghost"
                accessibilityLabel={`Remove blocked period ${describeBlock(slot)}`}
                disabled={deleteBlock.isPending}
                onPress={() => confirmDelete(slot)}
              />
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}

function describeBlock(slot: BlockedSlot): string {
  const when = slot.isFullDay ? 'Full day' : `${formatTime(slot.startMinutes)} – ${formatTime(slot.endMinutes)}`;
  return `${formatShortDate(slot.date)} · ${when}`;
}
