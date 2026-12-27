import * as Clipboard from 'expo-clipboard';
import { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { TagSet } from '@/core/types';
import { serializeWpilibField } from '@/core/wpilib';

import { spacing, useTheme } from './theme';
import { Button } from './ui';

/** Read-only view of the exact WPILib field JSON that would be exported (R-5.8). */
export function JsonView({ set }: { set: TagSet }) {
  const t = useTheme();
  const text = useMemo(() => serializeWpilibField(set), [set]);
  const [copied, setCopied] = useState(false);

  return (
    <View style={styles.container}>
      <Button
        title={copied ? 'Copied' : 'Copy to clipboard'}
        variant="secondary"
        onPress={async () => {
          await Clipboard.setStringAsync(text);
          setCopied(true);
        }}
      />
      <ScrollView style={[styles.box, { borderColor: t.border, backgroundColor: t.surface }]}>
        <Text selectable testID="field-json" style={[styles.code, { color: t.text }]}>
          {text}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: spacing.sm, padding: spacing.md },
  box: { flex: 1, borderWidth: 1, borderRadius: 8, padding: spacing.sm },
  code: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 12,
  },
});
