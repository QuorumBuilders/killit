import { useState } from "react";
import { type Control, type FieldPath, type FieldValues, useController } from "react-hook-form";
import { Platform, Pressable, Text, TextInput, type TextInputProps, View } from "react-native";

import { useTheme } from "@/components/theme-provider";
import palette from "@/constants/theme-colors.json";
import { Feedback } from "./auth-ui";

type Props<Values extends FieldValues> = {
  control: Control<Values>; name: FieldPath<Values>; label: string; placeholder?: string;
  kind?: "text" | "email" | "password" | "otp"; autoComplete?: TextInputProps["autoComplete"];
  disabled?: boolean; onSubmit?: () => void;
};

export function AuthField<Values extends FieldValues>({ control, name, label, placeholder, kind = "text", autoComplete, disabled, onSubmit }: Props<Values>) {
  const { field, fieldState } = useController({ control, name });
  const { resolvedTheme } = useTheme();
  const colors = palette[resolvedTheme];
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const otp = kind === "otp";
  const secret = kind === "password";
  return (
    <View className="gap-1 mb-2">
      {label && <Text className="font-label text-[16px] text-foreground">{label}</Text>}
      <View testID={`field-${name}`} className={`min-h-[52px] flex-row items-center rounded-xl border-2 bg-surface ${
        focused ? "border-ring" : fieldState.error ? "border-destructive" : "border-input"}`}>
        <TextInput ref={field.ref} accessibilityLabel={label} accessibilityHint={fieldState.error?.message}
          className={`min-h-[48px] min-w-0 flex-1 px-3 py-2 text-foreground web:caret-ring web:outline-none web:placeholder-shown:text-foreground ${otp ? "font-label text-[22px] tracking-[2px] font-mono font-bold text-neutral-500" : "font-body text-[16px]"}`}
          value={field.value} onChangeText={field.onChange} editable={!disabled}
          onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); field.onBlur(); }}
          placeholder={placeholder ?? (otp ? "00000" : undefined)} placeholderTextColor={colors["muted-foreground"]}
          selectionColor={colors.ring} cursorColor={colors.ring} keyboardAppearance={resolvedTheme}
          autoCapitalize={kind === "text" ? "words" : "none"} autoCorrect={false} spellCheck={false}
          keyboardType={otp ? "number-pad" : kind === "email" ? "email-address" : "default"}
          inputMode={otp ? "numeric" : kind === "email" ? "email" : "text"} maxLength={otp ? 6 : undefined}
          autoComplete={autoComplete ?? (otp ? (Platform.OS === "android" ? "sms-otp" : "one-time-code") : kind === "email" ? "email" : "off")}
          secureTextEntry={secret && !visible} returnKeyType={onSubmit ? "go" : "done"} onSubmitEditing={onSubmit} />
        {secret && <Pressable accessibilityRole="button" accessibilityLabel={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-expanded={visible} disabled={disabled} onPress={() => setVisible(!visible)}
          className="min-h-[44px] min-w-[52px] items-center justify-center rounded-lg px-2 web:focus-visible:ring-2 web:focus-visible:ring-ring">
          <Text className="font-label text-[14px] text-foreground">{visible ? "Hide" : "Show"}</Text>
        </Pressable>}
      </View>
      <Feedback message={fieldState.error?.message} />
    </View>
  );
}
