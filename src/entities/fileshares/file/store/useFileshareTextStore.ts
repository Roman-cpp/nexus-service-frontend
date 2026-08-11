import { useQuery } from "@tanstack/react-query";
import { fetchFileshareTextApi } from "../api/fetch-fileshare-text-api";
import { fileshareKeys } from "./useFilesStore";

interface UseFileshareTextStoreParams {
	/** `null`/`undefined` — запрос не выполняется */
	token?: string | null;
}

/**
 * Отдельный хук, а не поле в `useFileshareStore`: тому для работы нужен список
 * файлов, и подключение его ради одного текста тянуло бы лишний запрос `/files`.
 */
export const useFileshareTextStore = ({
	token,
}: UseFileshareTextStoreParams = {}) => {
	const text = useQuery({
		queryKey: fileshareKeys.text(token ?? ""),
		queryFn: () => fetchFileshareTextApi(token ?? ""),
		enabled: Boolean(token),
		// Содержимое шары неизменяемо: новый файл — новый токен.
		staleTime: Number.POSITIVE_INFINITY,
	});

	return {
		text: text.data?.text ?? null,
		/** Показано только начало файла — целиком его отдаёт «Скачать» в меню. */
		isTextTruncated: text.data?.truncated ?? false,
		isTextLoading: text.isPending,
		isTextError: text.isError,
	};
};
