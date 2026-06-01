import { axiosClientNexus } from "@/core/http-client";

export async function downloadFileshareApi(token: string): Promise<void> {
	const result = await axiosClientNexus.get<Blob>(`/files/dl/${token}`, {
		responseType: "blob",
	});

	const disposition = result.headers["content-disposition"] as
		| string
		| undefined;
	let fileName = token;
	if (disposition) {
		const match = disposition.match(/filename="?([^"]+)"?/);
		if (match) fileName = match[1];
	}

	const url = URL.createObjectURL(result.data);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	URL.revokeObjectURL(url);
}
