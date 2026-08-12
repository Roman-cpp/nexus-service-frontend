import { useQuery } from "@tanstack/react-query";
import axios from "axios";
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
		// Содержимое перечитывается только по явной инвалидации — её делает
		// мутация сохранения (useFileshareStore.updateFileshareContent).
		// Токен версией содержимого больше не является: при правке файла он
		// сохраняется, чтобы не ломать выданные публичные ссылки. Правка из
		// другой вкладки этим кешем не видна до перезагрузки — осознанный
		// размен, файлы правит их владелец.
		staleTime: Number.POSITIVE_INFINITY,
		// 415 — окончательный ответ про этот файл, а не сбой связи:
		// повторять запрос незачем, ответ не изменится.
		retry: (failureCount, error) => !isUnsupported(error) && failureCount < 1,
	});

	return {
		text: text.data?.text ?? null,
		/** Показано только начало файла — целиком его отдаёт «Скачать» в меню. */
		isTextTruncated: text.data?.truncated ?? false,
		isTextLoading: text.isPending,
		isTextError: text.isError,
		/** Файл двоичный — показывать его как текст нечем. */
		isTextUnsupported: isUnsupported(text.error),
	};
};

function isUnsupported(error: unknown): boolean {
	return axios.isAxiosError(error) && error.response?.status === 415;
}
