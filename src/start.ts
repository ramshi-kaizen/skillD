import { clerkMiddleware } from "@clerk/tanstack-react-start/server";
import { createCsrfMiddleware, createStart } from "@tanstack/react-start";
import { getPostHogLogLogger } from "./lib/posthog-logs";

const posthogLogLogger = getPostHogLogLogger();

const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => {
	posthogLogLogger?.emit({
		severityText: "INFO",
		body: "TanStack Start server initialized",
		attributes: {
			event: "tanstack_start_server_initialized",
			middleware_count: 2,
		},
	});

	return {
		requestMiddleware: [csrfMiddleware, clerkMiddleware()],
	};
});
