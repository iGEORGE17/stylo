import { zodResolver } from '@hookform/resolvers/zod';
import { View } from 'react-native';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageTitle, Screen } from '@/components/ui/screen';
import { SelectField } from '@/components/ui/select-field';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Toggle } from '@/components/ui/toggle';
import { getErrorMessage } from '@/data/errors';
import { useSaveWorkingDays, useWorkingDays } from '@/features/availability/queries';
import { workingHoursFormSchema, type WorkingHoursFormValues } from '@/features/availability/schema';
import { TIME_OPTIONS } from '@/features/availability/time-options';
import { dayName } from '@/lib/time';
import type { WorkingDay } from '@/types/domain';

/** Monday first, as in the design. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function WorkingHoursScreen() {
  const workingDays = useWorkingDays();
  const intro = <PageTitle title="Working hours" subtitle="Set when customers can book." />;

  if (workingDays.isPending || workingDays.isError) {
    return (
      <Screen contentClassName="gap-lg px-page-x pb-lg pt-md">
        {intro}
        {workingDays.isPending ? (
          <LoadingState />
        ) : (
          <ErrorState error={workingDays.error} onRetry={() => workingDays.refetch()} />
        )}
      </Screen>
    );
  }

  return <WorkingHoursForm intro={intro} days={workingDays.data} />;
}

function WorkingHoursForm({ intro, days }: { intro: React.ReactNode; days: WorkingDay[] }) {
  const router = useRouter();
  const saveWorkingDays = useSaveWorkingDays();
  const ordered = WEEK_ORDER.map((day) => days.find((candidate) => candidate.dayOfWeek === day)!);
  const { control, handleSubmit, reset, formState } = useForm<WorkingHoursFormValues>({
    resolver: zodResolver(workingHoursFormSchema),
    defaultValues: { days: ordered },
  });

  const onSave = handleSubmit((values) => {
    if (saveWorkingDays.isPending) return;
    saveWorkingDays.mutate(values.days, { onSuccess: () => reset(values) });
  });

  return (
    <Screen contentClassName="gap-lg px-page-x pb-lg pt-md">
      {intro}
      <View className="gap-sm">
        {ordered.map((day, index) => (
          <DayCard key={day.dayOfWeek} control={control} index={index} />
        ))}
      </View>

      <View className="gap-sm">
        {formState.errors.days && (
          <AppText variant="body-sm" tone="error" className="text-center" accessibilityLiveRegion="polite">
            Check the highlighted days: opening time must be before closing time.
          </AppText>
        )}
        {saveWorkingDays.isError && (
          <AppText variant="body-sm" tone="error" className="text-center">
            {getErrorMessage(saveWorkingDays.error)}
          </AppText>
        )}
        {saveWorkingDays.isSuccess && !formState.isDirty && (
          <AppText variant="body-sm" tone="success" className="text-center" accessibilityLiveRegion="polite">
            Working hours saved.
          </AppText>
        )}
        <Button label="Save changes" loading={saveWorkingDays.isPending} onPress={onSave} />
        <Button label="Block a date or time" variant="secondary" onPress={() => router.push('/admin/blocked')} />
      </View>
    </Screen>
  );
}

function DayCard({ control, index }: { control: Control<WorkingHoursFormValues>; index: number }) {
  const day = useWatch({ control, name: `days.${index}` });
  const name = dayName(day.dayOfWeek);
  const toggle = (
    <Controller
      control={control}
      name={`days.${index}.isOpen`}
      render={({ field }) => (
        <Toggle value={field.value} onValueChange={field.onChange} accessibilityLabel={`${name} open`} />
      )}
    />
  );

  if (!day.isOpen) {
    return (
      <Card className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-sm">
          <AppText variant="title-md">{name}</AppText>
          <Badge label="Closed" tone="muted" />
        </View>
        {toggle}
      </Card>
    );
  }

  return (
    <Card className="gap-sm">
      <View className="flex-row items-center justify-between">
        <AppText variant="title-md">{name}</AppText>
        {toggle}
      </View>
      <View className="flex-row gap-sm">
        <View className="flex-1">
          <Controller
            control={control}
            name={`days.${index}.openMinutes`}
            render={({ field }) => (
              <SelectField
                size="sm"
                accessibilityLabel={`${name} opening time`}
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
            name={`days.${index}.closeMinutes`}
            render={({ field, fieldState }) => (
              <SelectField
                size="sm"
                accessibilityLabel={`${name} closing time`}
                value={field.value}
                onChange={field.onChange}
                options={TIME_OPTIONS}
                error={fieldState.error?.message}
              />
            )}
          />
        </View>
      </View>
    </Card>
  );
}
