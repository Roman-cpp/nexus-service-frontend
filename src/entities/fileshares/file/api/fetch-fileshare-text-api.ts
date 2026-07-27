import { axiosClientNexus } from "@/core/http-client";

/**
 * Читает содержимое файла как текст — для предпросмотра без сохранения на диск.
 * Эндпоинт тот же, что и у скачивания (другого бэкенд не отдаёт), поэтому
 * просмотр так же увеличивает счётчик загрузок.
 *
 * `responseType: "text"` отключает и автоматический JSON-парсинг в axios,
 * так что markdown, начинающийся с `{`, останется строкой.
 */
export async function fetchFileshareTextApi(token: string): Promise<string> {
	const result = await axiosClientNexus.get<string>(`/files/dl/${token}`, {
		responseType: "text",
	});

	return result.data;
}
