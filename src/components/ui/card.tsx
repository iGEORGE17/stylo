import { View, type ViewProps } from 'react-native';

/** Outlined surface card: white, 1px #EAE8E2 border, 16px radius. */
export function Card({ className = '', ...props }: ViewProps & { className?: string }) {
  return <View className={`rounded-lg border border-border bg-surface p-md ${className}`} {...props} />;
}
