import { axiosClientNexus } from "@/core/http-client";
import { parseContentDispositionFileName } from "../lib/parseContentDispositionFileName";

/**
 * Архив собирается на бэкенде потоково и может занять заметно больше
 * времени, чем обычный запрос, — как и у загрузки файла, таймаут снят.
 */
export async function downloadAllFileSharesApi(): Promise<void> {
	const result = await axiosClientNexus.get<Blob>("/files/archive", {
		responseType: "blob",
		timeout: 0,
	});

	const disposition = result.headers["content-disposition"] as
		| string
		| undefined;

	const url = URL.createObjectURL(result.data);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = parseContentDispositionFileName(disposition) ?? "files.zip";
	anchor.click();
	URL.revokeObjectURL(url);
}
