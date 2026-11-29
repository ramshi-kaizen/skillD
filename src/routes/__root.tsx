import { ClerkProvider, useUser } from "@clerk/tanstack-react-start";
import { PostHogProvider, usePostHog } from "@posthog/react";
import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect, useRef } from "react";
import Crosshair from "#/components/Crosshair";
import Navbar from "#/components/Navbar";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

interface MyRouterContext {
  queryClient: QueryClient;
}

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogHost = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

if (import.meta.env.DEV && typeof window !== "undefined") {
  if (!posthogToken) {
    console.error(
      new Error(
        "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      ),
    );
  }

  if (!posthogHost) {
    console.error(
      new Error(
        "VITE_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_HOST is configured",
      ),
    );
  }
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Skilled - The Registry for Agentic Intelligence",
      },
      {
        name: "description",
        content:
          "Discover, publish, and operate reusable agent capabilities from th eroute-driven workspace.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
});

function PostHogIdentity() {
  const { isLoaded, isSignedIn, user } = useUser();
  const posthog = usePostHog();
  const previousUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!posthog || !isLoaded) return;

    const userId = isSignedIn ? (user?.id ?? null) : null;

    if (previousUserId.current && previousUserId.current !== userId) {
      posthog.reset();
    }

    if (userId && previousUserId.current !== userId) {
      posthog.identify(userId, {
        email: user?.primaryEmailAddress?.emailAddress,
        name: user?.fullName,
      });
    }

    previousUserId.current = userId;
  }, [
    isLoaded,
    isSignedIn,
    posthog,
    user?.fullName,
    user?.id,
    user?.primaryEmailAddress?.emailAddress,
  ]);

  return null;
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const app = (
    <ClerkProvider>
      {posthogToken && posthogHost ? <PostHogIdentity /> : null}
      <div id="root-layout">
        <header>
          <div className="frame">
            <Navbar />
            <Crosshair />
            <Crosshair />
          </div>
        </header>

        <main>
          <div className="frame"> {children}</div>
        </main>
      </div>

      <TanStackDevtools
        config={{
          position: "bottom-right",
        }}
        plugins={[
          {
            name: "Tanstack Router",
            render: <TanStackRouterDevtoolsPanel />,
          },
          TanStackQueryDevtools,
        ]}
      />
    </ClerkProvider>
  );

  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {posthogToken && posthogHost ? (
          <PostHogProvider
            apiKey={posthogToken}
            options={{
              api_host: posthogHost,
              capture_exceptions: true,
              debug: import.meta.env.DEV,
              tracing_headers:
                typeof window !== "undefined" ? [window.location.hostname] : [],
            }}
          >
            {app}
          </PostHogProvider>
        ) : (
          app
        )}
        <Scripts />
      </body>
    </html>
  );
}
