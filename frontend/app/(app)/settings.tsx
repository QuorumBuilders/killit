import { AppearancePicker } from "@/components/appearance-picker";
import { ShellPage } from "@/features/shell/shell-page";

export default function Settings() {
  return <ShellPage title="Settings"><AppearancePicker /></ShellPage>;
}
