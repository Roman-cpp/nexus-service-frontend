import type { AxiosError, AxiosResponse } from "axios";

const METHOD_COLORS: Record<string, string> = {
	GET: "color: #61afef",
	POST: "color: #98c379",
	PUT: "color: #e5c07b",
	PATCH: "color: #c678dd",
	DELETE: "color: #e06c75",
};

function logPayload(data: unknown) {
	if (typeof data !== "string") {
		console.log("Payload:", data ?? null);
		return;
	}
	try {
		console.log("Payload:", data ? JSON.parse(data) : null);
	} catch {
		console.log("Payload:", data);
	}
}

export function logSuccessfulResponse(response: AxiosResponse) {
	const elapsed = Date.now() - (response.config.metadata?.startTime ?? 0);
	const method = response.config.method?.toUpperCase() ?? "?";
	const url = response.config.url;

	console.groupCollapsed(
		`%c${method}%c ${url} %c${response.status}%c ${elapsed}ms`,
		METHOD_COLORS[method] ?? "",
		"color: inherit",
		"color: #98c379",
		"color: #abb2bf",
	);
	logPayload(response.config.data);
	console.log("Response:", response.data);
	console.groupEnd();
}

export function logErrorResponse(error: AxiosError) {
	const elapsed = Date.now() - (error.config?.metadata?.startTime ?? 0);
	const method = error.config?.method?.toUpperCase() ?? "?";
	const url = error.config?.url;
	const status = error.response?.status ?? "Network Error";

	console.group(
		`%c${method}%c ${url} %c${status}%c ${elapsed}ms`,
		METHOD_COLORS[method] ?? "",
		"color: inherit",
		"color: #e06c75",
		"color: #abb2bf",
	);
	logPayload(error.config?.data);
	console.error("Error:", error.response?.data ?? error.message);
	console.groupEnd();
}
