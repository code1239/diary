import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useColors } from "@/lib/ui-context";
import { fonts } from "@/lib/theme";

type Variant = "body" | "muted" | "small" | "label" | "title" | "heading" | "serif" | "error";

export function Text({ variant = "body", style, ...props }: TextProps & { variant?: Variant }) {
  const { c } = useColors();
  const base: Record<Variant, TextStyle> = {
    body: { fontFamily: fonts.ui, fontSize: 15, color: c.text },
    muted: { fontFamily: fonts.ui, fontSize: 14, color: c.muted },
    small: { fontFamily: fonts.ui, fontSize: 12, color: c.muted },
    label: { fontFamily: fonts.uiMedium, fontSize: 14, color: c.ink },
    title: { fontFamily: fonts.bookSemi, fontSize: 30, color: c.ink },
    heading: { fontFamily: fonts.bookSemi, fontSize: 20, color: c.ink },
    serif: { fontFamily: fonts.book, fontSize: 17, color: c.text },
    error: { fontFamily: fonts.ui, fontSize: 14, color: c.danger },
  };
  return <RNText {...props} style={[base[variant], style]} />;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
  icon,
  style,
  accessibilityLabel,
}: {
  title?: string;
  onPress?: PressableProps["onPress"];
  variant?: "primary" | "quiet" | "outline" | "danger";
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { c } = useColors();
  const bg = variant === "primary" ? c.pen : "transparent";
  const fg = variant === "primary" ? c.onPen : variant === "danger" ? c.danger : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 44,
          paddingHorizontal: 16,
          borderRadius: 8,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          backgroundColor: bg,
          borderWidth: variant === "outline" ? 1 : 0,
          borderColor: c.rule,
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      {title ? <RNText style={{ color: fg, fontFamily: fonts.uiMedium, fontSize: 15 }}>{title}</RNText> : null}
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  const { c } = useColors();
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...props}
      style={[
        {
          minHeight: 46,
          borderWidth: 1,
          borderColor: c.ruleStrong,
          borderRadius: 8,
          paddingHorizontal: 12,
          backgroundColor: c.sheet,
          color: c.text,
          fontFamily: fonts.ui,
          fontSize: 16,
        },
        props.style,
      ]}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{label}</Text>
      {children}
      {hint ? <Text variant="small">{hint}</Text> : null}
    </View>
  );
}

export function Rule({ strong }: { strong?: boolean }) {
  const { c } = useColors();
  return <View style={{ height: 1, backgroundColor: strong ? c.ruleStrong : c.rule }} />;
}

export function Centered({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }}>{children}</View>;
}

export function Loading() {
  const { c } = useColors();
  return (
    <Centered>
      <ActivityIndicator color={c.pen} />
    </Centered>
  );
}
