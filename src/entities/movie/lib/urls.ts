import { envConfig } from "@/shared/config";

/**
 * Постер для <img>. Версия в адресе: новый постер — новый адрес, а сервер
 * отдаёт их с неизменяемым кешем.
 */
export function moviePosterUrl(id: string, version: number): string {
	return `${envConfig.service.nexus}/movies/${id}/poster?v=${version}`;
}
