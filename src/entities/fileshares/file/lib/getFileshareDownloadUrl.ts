import { envConfig } from "@/shared/config";

/**
 * Абсолютная ссылка на скачивание — та, что уходит наружу получателю.
 *
 * Эндпоинт публичный: гейтвей пропускает /files/dl/** мимо auth_request,
 * поэтому аккаунт получателю не нужен, а бэкенд отдаёт содержимое с
 * Content-Disposition: attachment.
 *
 * В отличие от предпросмотра здесь обязателен origin: envConfig.service.nexus —
 * относительный путь (`/api/nexus/v1`), внутри приложения этого достаточно, но
 * такую строку нельзя ни отправить в мессенджер, ни открыть с другой машины.
 */
export function getFileshareDownloadUrl(token: string): string {
	return `${window.location.origin}${envConfig.service.nexus}/files/dl/${encodeURIComponent(token)}`;
}
