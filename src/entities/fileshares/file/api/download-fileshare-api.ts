import { axiosClientNexus } from "@/core/http-client";
import { parseContentDispositionFileName } from "../lib/parseContentDispositionFileName";

export async function downloadFileshareApi(token: string): Promise<void> {
	const result = await axiosClientNexus.get<Blob>(
		`/files/dl/${encodeURIComponent(token)}`,
		{ responseType: "blob" },
	);

	const disposition = result.headers["content-disposition"] as
		| string
		| undefined;

	const url = URL.createObjectURL(result.data);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = parseContentDispositionFileName(disposition) ?? token;
	anchor.click();
	URL.revokeObjectURL(url);
}
