import { Pencil, Plus, Scissors } from 'lucide-react-native';
import { Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ServiceIconTile } from '@/components/booking/service-card';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageTitle, Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors, ICON_STROKE } from '@/constants/theme';
import { useServices } from '@/features/services/queries';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import type { Service } from '@/types/domain';

export default function ServicesScreen() {
  const router = useRouter();
  const services = useServices({ includeInactive: true });

  return (
    <Screen
      contentClassName="gap-lg px-page-x pb-lg pt-md"
      refreshControl={
        <RefreshControl
          refreshing={services.isRefetching}
          onRefresh={() => {
            services.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <PageTitle title="Services" subtitle="Manage what your salon offers." />
      <Button label="Add new service" icon={Plus} size="compact" onPress={() => router.push('/admin/services/new')} />

      {services.isPending ? (
        <LoadingState />
      ) : services.isError ? (
        <ErrorState error={services.error} onRetry={() => services.refetch()} />
      ) : services.data.length === 0 ? (
        <EmptyState
          icon={Scissors}
          title="No services available"
          message="Add your first salon service so customers can start booking."
        />
      ) : (
        <View className="gap-sm">
          {services.data.map((service) => (
            <ServiceListItem
              key={service.id}
              service={service}
              onPress={() => router.push(`/admin/services/${service.id}`)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function ServiceListItem({ service, onPress }: { service: Service; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${service.name}, ${service.isActive ? 'active' : 'inactive'}`}
      onPress={onPress}
      className="flex-row items-center justify-between gap-sm rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
    >
      <View className="flex-1 flex-row items-center gap-md">
        <ServiceIconTile service={service} />
        <View className="flex-1">
          <View className="flex-row flex-wrap items-center gap-sm">
            <AppText variant="title-md">{service.name}</AppText>
            <Badge label={service.isActive ? 'Active' : 'Inactive'} tone={service.isActive ? 'success' : 'muted'} />
          </View>
          <AppText variant="body-sm" tone="secondary" tabular>
            {`${formatDuration(service.durationMinutes)} · ${formatNaira(service.priceKobo)}`}
          </AppText>
        </View>
      </View>
      <View className="h-10 w-10 items-center justify-center">
        <Pencil size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
      </View>
    </Pressable>
  );
}
