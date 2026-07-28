import { envConfig } from "@/shared/config";

/**
 * Ссылка на предпросмотр — чистая строка, без запроса. Эндпоинт публичный
 * (как и скачивание), поэтому куки и refresh-перехватчик не нужны: URL можно
 * ставить прямо в `src` тега, а сколько байт качать — решает сам браузер.
 *
 * Кешируется браузером: ответ приходит с иммутабельным Cache-Control, а
 * содержимое шары не меняется — новый файл получает новый токен.
 */
export function getFilesharePreviewUrl(token: string): string {
	return `${envConfig.service.nexus}/files/preview/${encodeURIComponent(token)}`;
}
