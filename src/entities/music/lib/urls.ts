import { envConfig } from "@/shared/config";

/**
 * Аудио трека: inline с Range — для <audio>; download — скачать файлом.
 * id файла в адресе: после замены файла плеер не возьмёт старый из кеша.
 */
export function trackFileUrl(
	trackId: string,
	fileId: string,
	download = false,
): string {
	const url = `${envConfig.service.nexus}/music/tracks/${trackId}/file?v=${fileId}`;
	return download ? `${url}&download=1` : url;
}

/**
 * Обложка для <img>. id обложки в адресе: новая обложка — новый адрес, а
 * сервер отдаёт их с неизменяемым кешем.
 */
export function trackCoverUrl(trackId: string, coverId: string): string {
	return `${envConfig.service.nexus}/music/tracks/${trackId}/cover?v=${coverId}`;
}
