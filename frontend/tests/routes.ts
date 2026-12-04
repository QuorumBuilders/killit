import RootLayout from "@/app/_layout";
import AuthLayout from "@/app/(auth)/_layout";
import Login from "@/app/(auth)/login";
import Register from "@/app/(auth)/register";
import Verify from "@/app/(auth)/verify-email";
import RequestReset from "@/app/(auth)/password-reset";
import ConfirmReset from "@/app/(auth)/password-reset/confirm";
import ProtectedLayout from "@/app/(app)/_layout";
import Courses from "@/app/(app)/courses";
import Foundation from "@/app/(app)/foundation";
import History from "@/app/(app)/history";
import Home from "@/app/(app)/home";
import PlayIt from "@/app/(app)/playit";
import Practice from "@/app/(app)/practice";
import Profile from "@/app/(app)/profile";
import Resources from "@/app/(app)/resources";
import Settings from "@/app/(app)/settings";
import Student from "@/app/(app)/student";
import Check from "@/app/(app)/verify";
import Entry from "@/app/index";

export const routes = {
  _layout: RootLayout, index: Entry,
  "(auth)/_layout": AuthLayout, "(auth)/login": Login, "(auth)/register": Register, "(auth)/verify-email": Verify,
  "(auth)/password-reset/index": RequestReset, "(auth)/password-reset/confirm": ConfirmReset,
  "(app)/_layout": ProtectedLayout, "(app)/student": Student, "(app)/foundation": Foundation, "(app)/verify": Check,
  "(app)/home": Home, "(app)/practice": Practice, "(app)/playit": PlayIt, "(app)/courses": Courses,
  "(app)/resources": Resources, "(app)/history": History, "(app)/settings": Settings, "(app)/profile": Profile,
};
