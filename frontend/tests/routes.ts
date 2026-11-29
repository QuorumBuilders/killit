import RootLayout from "@/app/_layout";
import AuthLayout from "@/app/(auth)/_layout";
import Login from "@/app/(auth)/login";
import Register from "@/app/(auth)/register";
import Verify from "@/app/(auth)/verify-email";
import RequestReset from "@/app/(auth)/password-reset";
import ConfirmReset from "@/app/(auth)/password-reset/confirm";
import Foundation from "@/app/foundation";
import Entry from "@/app/index";
import Student from "@/app/student";
import Check from "@/app/verify";

export const routes = {
  _layout: RootLayout, index: Entry, student: Student, foundation: Foundation, verify: Check,
  "(auth)/_layout": AuthLayout, "(auth)/login": Login, "(auth)/register": Register, "(auth)/verify-email": Verify,
  "(auth)/password-reset/index": RequestReset, "(auth)/password-reset/confirm": ConfirmReset,
};
