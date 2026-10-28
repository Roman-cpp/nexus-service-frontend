import { isAxiosError } from "axios";
import type { HttpErrorResponse } from "@/shared/model";
import { PdfFileError } from "./useUploadBookPdf";

/** Текст ошибки загрузки PDF для тоста. */
export function uploadErrorMessage(err: unknown): string {
	if (err instanceof PdfFileError) return err.message;
	if (isAxiosError<HttpErrorResponse>(err)) {
		const body = err.response?.data?.error;
		const field = body?.violations?.find((v) => v.field === "file");
		if (field) return field.message;
		if (body?.code === "QUOTA_EXCEEDED" || body?.code === "PAYLOAD_TOO_LARGE") {
			return body.message;
		}
		if (err.response?.status === 413) return "Файл слишком большой";
	}
	return "Не удалось загрузить PDF";
}
