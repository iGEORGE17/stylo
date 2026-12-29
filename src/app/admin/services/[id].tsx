import { zodResolver } from '@hookform/resolvers/zod';
import { Scissors } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { SERVICE_ICON_LABEL, ServiceIcon } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Footer, Screen, ScreenHeader } from '@/components/ui/screen';
import { SelectField } from '@/components/ui/select-field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { Toggle } from '@/components/ui/toggle';
import { colors } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useDeleteService, useSaveService, useService } from '@/features/services/queries';
import { serviceFormSchema, type ServiceFormValues } from '@/features/services/schema';
import { formatDuration, SERVICE_DURATION_OPTIONS } from '@/lib/duration';
import { formatNairaInput, parseNairaInput } from '@/lib/money';
import { SERVICE_ICONS, type Service } from '@/types/domain';

const NEW_SERVICE: ServiceFormValues = {
  name: '',
  description: '',
  price: '',
  durationMinutes: 30,
  icon: null,
  isActive: true,
};

export default function ServiceFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const service = useService(isNew ? undefined : id);
  const header = <ScreenHeader title={isNew ? 'Add service' : 'Edit service'} />;

  if (isNew) return <ServiceForm header={header} />;
  if (service.isPending) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (service.isError) {
    return (
      <Screen header={header}>
        <ErrorState error={service.error} onRetry={() => service.refetch()} />
      </Screen>
    );
  }
  if (!service.data) {
    return (
      <Screen header={header}>
        <EmptyState icon={Scissors} title="Service not found" message="It may have been deleted." />
      </Screen>
    );
  }
  return <ServiceForm header={header} service={service.data} />;
}

function ServiceForm({ header, service }: { header: React.ReactNode; service?: Service }) {
  const router = useRouter();
  const saveService = useSaveService();
  const deleteService = useDeleteService();
  const busy = saveService.isPending || deleteService.isPending;

  const { control, handleSubmit } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    mode: 'onTouched',
    defaultValues: service
      ? {
          name: service.name,
          description: service.description ?? '',
          price: formatNairaInput(service.priceKobo),
          durationMinutes: service.durationMinutes,
          icon: service.icon,
          isActive: service.isActive,
        }
      : NEW_SERVICE,
  });

  const onSave = handleSubmit((values) => {
    if (busy) return;
    saveService.mutate(
      {
        id: service?.id,
        input: {
          name: values.name.trim(),
          description: values.description.trim() || null,
          priceKobo: parseNairaInput(values.price)!,
          durationMinutes: values.durationMinutes,
          icon: values.icon,
          isActive: values.isActive,
        },
      },
      { onSuccess: () => router.back() },
    );
  });

  const onDelete = () => {
    if (!service) return;
    Alert.alert(`Delete ${service.name}?`, 'Customers will no longer see it. This cannot be undone.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteService.mutate(service.id, { onSuccess: () => router.back() }),
      },
    ]);
  };

  const error = saveService.error ?? deleteService.error;

  return (
    <Screen
      header={header}
      contentClassName="gap-md px-page-x pb-lg"
      footer={
        <Footer>
          {error && (
            <AppText variant="body-sm" tone="error" className="text-center" accessibilityLiveRegion="polite">
              {getErrorMessage(error)}
            </AppText>
          )}
          <Button label="Save service" loading={saveService.isPending} disabled={busy} onPress={onSave} />
          {service && (
            <Button
              label="Delete service"
              variant="destructive"
              loading={deleteService.isPending}
              disabled={busy}
              onPress={onDelete}
            />
          )}
        </Footer>
      }
    >
      <FormTextField control={control} name="name" label="Service name" placeholder="e.g. Haircut & beard" />
      <FormTextField
        control={control}
        name="description"
        label="Description"
        optional
        multiline
        maxLength={300}
        placeholder="Short description of the service..."
      />

      <View className="flex-row gap-sm">
        <View className="flex-1">
          <FormTextField control={control} name="price" label="Price" prefix="₦" keyboardType="number-pad" placeholder="0" />
        </View>
        <View className="flex-1">
          <Controller
            control={control}
            name="durationMinutes"
            render={({ field, fieldState }) => (
              <SelectField
                label="Duration"
                accessibilityLabel="Duration"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                options={durationOptions(field.value)}
              />
            )}
          />
        </View>
      </View>

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <View className="gap-sm">
            <AppText variant="label-md">
              Icon
              <AppText variant="body-sm" tone="secondary">
                {' (optional)'}
              </AppText>
            </AppText>
            <View className="flex-row gap-sm" accessibilityRole="radiogroup">
              {SERVICE_ICONS.map((icon) => {
                const selected = field.value === icon;
                return (
                  <Pressable
                    key={icon}
                    accessibilityRole="radio"
                    accessibilityLabel={`${SERVICE_ICON_LABEL[icon]} icon`}
                    accessibilityState={{ selected }}
                    onPress={() => field.onChange(selected ? null : icon)}
                    className={`h-12 flex-1 items-center justify-center rounded-md border ${selected ? 'border-primary bg-primary' : 'border-border bg-surface active:bg-surface-muted'}`}
                  >
                    <ServiceIcon name={icon} color={selected ? colors['on-primary'] : colors['on-surface']} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      />

      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <Card className="flex-row items-center justify-between gap-md">
            <View className="flex-1">
              <AppText variant="title-md">Active service</AppText>
              <AppText variant="body-sm" tone="secondary">
                Visible to customers for booking
              </AppText>
            </View>
            <Toggle size="md" value={field.value} onValueChange={field.onChange} accessibilityLabel="Active service" />
          </Card>
        )}
      />
    </Screen>
  );
}

function durationOptions(current: number) {
  const values = SERVICE_DURATION_OPTIONS.includes(current)
    ? SERVICE_DURATION_OPTIONS
    : [...SERVICE_DURATION_OPTIONS, current].sort((a, b) => a - b);
  return values.map((minutes) => ({ value: minutes, label: formatDuration(minutes) }));
}
