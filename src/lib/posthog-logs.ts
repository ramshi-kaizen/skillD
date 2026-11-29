import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
	BatchLogRecordProcessor,
	LoggerProvider,
} from "@opentelemetry/sdk-logs";

const posthogToken =
	process.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN ||
	import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const posthogHost =
	process.env.VITE_PUBLIC_POSTHOG_HOST ||
	import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

let loggerProvider: LoggerProvider | null = null;
let shutdownHandlerRegistered = false;

function warnForMissingConfiguration(variableName: string) {
	if (import.meta.env.DEV) {
		console.warn(
			`${variableName} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variableName} is configured`,
		);
	}
}

export function getPostHogLogLogger() {
	// Server-only: this module is also evaluated in the browser via start.ts, where Node APIs such as process.once do not exist.
	if (typeof window !== "undefined") {
		return null;
	}

	if (!posthogToken) {
		warnForMissingConfiguration("VITE_PUBLIC_POSTHOG_PROJECT_TOKEN");
		return null;
	}

	if (!posthogHost) {
		warnForMissingConfiguration("VITE_PUBLIC_POSTHOG_HOST");
		return null;
	}

	if (!loggerProvider) {
		loggerProvider = new LoggerProvider({
			resource: resourceFromAttributes({
				"service.name": "skilled-tanstack-start",
			}),
			processors: [
				new BatchLogRecordProcessor({
					exporter: new OTLPLogExporter({
						url: new URL("/i/v1/logs", posthogHost).toString(),
						headers: {
							Authorization: `Bearer ${posthogToken}`,
						},
					}),
					exportTimeoutMillis: 3_000,
				}),
			],
		});

		if (!shutdownHandlerRegistered) {
			shutdownHandlerRegistered = true;
			process.once("beforeExit", () => {
				void shutdownPostHogLogs();
			});
		}

		const logger = loggerProvider.getLogger("posthog-wizard");
		logger.emit({
			severityText: "INFO",
			body: "PostHog log exporter configured",
			attributes: {
				event: "posthog_log_exporter_configured",
				runtime: "nodejs",
			},
		});
		return logger;
	}

	return loggerProvider.getLogger("posthog-wizard");
}

export async function shutdownPostHogLogs() {
	await loggerProvider?.shutdown().catch(() => undefined);
}
