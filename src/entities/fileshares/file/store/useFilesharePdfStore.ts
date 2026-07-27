import { useFileshareObjectUrlStore } from "./useFileshareObjectUrlStore";

interface UseFilesharePdfStoreParams {
	/** `null`/`undefined` — запрос не выполняется */
	token?: string | null;
}

/**
 * Object URL для встроенного просмотрщика PDF. Тип проставляем явно: без
 * `application/pdf` браузер откроет `<iframe>` как загрузку файла.
 */
export const useFilesharePdfStore = ({
	token,
}: UseFilesharePdfStoreParams = {}) => {
	const { url, isLoading, isError } = useFileshareObjectUrlStore({
		token,
		mimeType: "application/pdf",
	});

	return {
		pdfUrl: url,
		isPdfLoading: isLoading,
		isPdfError: isError,
	};
};
