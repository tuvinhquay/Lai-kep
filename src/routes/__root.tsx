import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { AppBackground } from "@/components/app-background";
import { FirebaseAuthProvider } from "@/components/firebase-auth-provider";
import { DolaGlobalWidget } from "@/components/dola-global-widget";
import appCss from "../styles.css?url";

const APP_NAME = "Quản lý Tài chính Cá nhân";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: APP_NAME },
      {
        name: "description",
        content:
          "Ứng dụng quản lý tài chính cá nhân: theo dõi từng sổ tiết kiệm, tiền tích lũy, lịch gửi, đáo hạn và kế hoạch tài chính.",
      },
      { name: "theme-color", content: "#f4f2ee" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: "/icons/app-icon.png.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: () => (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <FirebaseAuthProvider>
            <div className="app-shell min-h-screen">
              <AppBackground />
              <div className="app-content min-h-screen">
                <Outlet />
              </div>
              <DolaGlobalWidget />
            </div>
          </FirebaseAuthProvider>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
