import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { fetchFileshareBlobApi } from "../api/fetch-fileshare-blob-api";
import { fileshareKeys } from "./useFilesStore";

interface UseFileshareObjectUrlStoreParams {
	/** `null`/`undefined` — запрос не выполняется */
	token?: string | null;
	/**
	 * Принудительный MIME-тип для object URL. Нужен, когда способ показа
	 * зависит от типа: например, PDF со ссылкой типа `application/octet-stream`
	 * браузер предложит скачать вместо того, чтобы открыть во встроенном
	 * просмотрщике.
	 */
	mimeType?: string;
}

/**
 * Общая основа предпросмотра бинарных файлов: в кеше держим Blob, а object URL
 * создаём на время жизни компонента. URL нужно отзывать через
 * `revokeObjectURL`, а после отзыва закешированная строка указывала бы в
 * никуда — следующий открывший файл получил бы битое содержимое.
 */
export const useFileshareObjectUrlStore = ({
	token,
	mimeType,
}: UseFileshareObjectUrlStoreParams = {}) => {
	const blob = useQuery({
		queryKey: fileshareKeys.blob(token ?? ""),
		queryFn: () => fetchFileshareBlobApi(token ?? ""),
		enabled: Boolean(token),
		// Содержимое шары неизменяемо: новый файл — новый токен.
		staleTime: Number.POSITIVE_INFINITY,
		// Файлы лежат в памяти целиком, поэтому кеш не держим бессрочно.
		gcTime: 5 * 60 * 1000,
	});

	const [url, setUrl] = useState<string | null>(null);
	const data = blob.data;

	useEffect(() => {
		if (!data) {
			setUrl(null);
			return;
		}

		// `slice` возвращает представление того же буфера, поэтому подмена типа
		// не копирует содержимое файла.
		const source =
			mimeType && data.type !== mimeType
				? data.slice(0, data.size, mimeType)
				: data;

		const objectUrl = URL.createObjectURL(source);
		setUrl(objectUrl);

		return () => URL.revokeObjectURL(objectUrl);
	}, [data, mimeType]);

	return {
		url,
		// URL появляется эффектом, то есть рендером позже данных: без второго
		// условия между ними мелькала бы ошибка «не удалось открыть».
		isLoading: blob.isPending || (blob.isSuccess && url === null),
		isError: blob.isError,
	};
};
