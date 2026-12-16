import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "vn.q89.laikep",
  appName: "Quản lý tài chính cá nhân",
  webDir: "dist-capacitor",
  plugins: {
    LocalNotifications: { smallIcon: "ic_stat_icon", iconColor: "#0b5d49" },
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ["google.com"],
    },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
