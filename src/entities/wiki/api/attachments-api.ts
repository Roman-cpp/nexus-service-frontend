import { axiosClientNexus } from "@/core/http-client";
import { envConfig } from "@/shared/config";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	WikiAttachment,
	WikiAttachmentsQuota,
	WikiPageRef,
} from "../model/wiki.type";
import { toWikiAttachment } from "./lib/mappers";
import type { WikiAttachmentPayload } from "./type/type";

/** Сервер принимает картинку до 10 МБ — проверяем до отправки. */
export const MAX_WIKI_ATTACHMENT_SIZE = 10 * 1024 * 1024;

/** Что сервер примет картинкой — для `accept` у выбора файла и редактора. */
export const WIKI_ATTACHMENT_ACCEPT =
	".png,.jpg,.jpeg,.gif,.webp,.bmp,.svg,image/png,image/jpeg,image/gif,image/webp,image/bmp,image/svg+xml";

/**
 * Адрес картинки — прямо в `<img src>`: сессия едет в cookie. Байты по id не
 * меняются никогда, и сервер отдаёт их с вечным кешем.
 */
export function wikiAttachmentUrl(wikiId: string, id: string): string {
	return `${envConfig.service.nexus}/wikis/${wikiId}/attachments/${id}`;
}

/** Картинки вики по имени. */
export async function listWikiAttachmentsApi(
	wikiId: string,
): Promise<WikiAttachment[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<WikiAttachmentPayload[]>
	>(`/wikis/${wikiId}/attachments`);
	return result.data.data.map(toWikiAttachment);
}

/**
 * Загрузка картинки. Имя — из имени файла; занятое сервер дополнит « (2)»,
 * и итоговое имя — в ответе.
 */
export async function uploadWikiAttachmentApi(
	wikiId: string,
	file: File,
): Promise<WikiAttachment> {
	const form = new FormData();
	form.append("file", file);
	const result = await axiosClientNexus.post<
		HttpSuccessResponse<WikiAttachmentPayload>
	>(`/wikis/${wikiId}/attachments`, form, {
		headers: { "Content-Type": "multipart/form-data" },
		// как у «Диска»: общий таймаут в 15 секунд рвал бы загрузку с телефона
		timeout: 0,
	});
	return toWikiAttachment(result.data.data);
}

/** Ссылки на старое имя в страницах сервер не переписывает. */
export async function renameWikiAttachmentApi(
	wikiId: string,
	id: string,
	name: string,
): Promise<WikiAttachment> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<WikiAttachmentPayload>
	>(`/wikis/${wikiId}/attachments/${id}`, { name });
	return toWikiAttachment(result.data.data);
}

export async function deleteWikiAttachmentApi(
	wikiId: string,
	id: string,
): Promise<void> {
	await axiosClientNexus.delete(`/wikis/${wikiId}/attachments/${id}`);
}

/** Страницы вики, которые ссылаются на картинку. */
export async function getWikiAttachmentUsageApi(
	wikiId: string,
	id: string,
): Promise<WikiPageRef[]> {
	const result = await axiosClientNexus.get<HttpSuccessResponse<WikiPageRef[]>>(
		`/wikis/${wikiId}/attachments/${id}/usage`,
	);
	return result.data.data;
}

export async function getWikiAttachmentsQuotaApi(): Promise<WikiAttachmentsQuota> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<WikiAttachmentsQuota>
	>("/wikis/attachments/quota");
	return result.data.data;
}
