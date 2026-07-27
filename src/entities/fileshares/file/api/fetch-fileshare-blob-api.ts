import { axiosClientNexus } from "@/core/http-client";

/**
 * Читает содержимое файла как Blob — для предпросмотра картинки без сохранения
 * на диск. Эндпоинт тот же, что и у скачивания, поэтому просмотр так же
 * увеличивает счётчик загрузок.
 *
 * Подставить ссылку прямо в `<img src>` нельзя: доступ закрыт httpOnly-кукой,
 * а `<img>` не отправляет credentials на другой origin (gateway). Через axios
 * работает и `withCredentials`, и общий перехватчик 401 → refresh.
 */
export async function fetchFileshareBlobApi(token: string): Promise<Blob> {
	const result = await axiosClientNexus.get<Blob>(`/files/dl/${token}`, {
		responseType: "blob",
	});

	return result.data;
}
