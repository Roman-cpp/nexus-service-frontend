export {
	deleteWikiAttachmentApi,
	getWikiAttachmentUsageApi,
	MAX_WIKI_ATTACHMENT_SIZE,
	renameWikiAttachmentApi,
	uploadWikiAttachmentApi,
	WIKI_ATTACHMENT_ACCEPT,
	wikiAttachmentUrl,
} from "./api/attachments-api";
export { createWikiPageApi } from "./api/create-wiki-page-api";
export { deleteWikiPageApi } from "./api/delete-wiki-page-api";
export { downloadWikiArchiveApi } from "./api/download-wiki-archive-api";
export { getWikiPageApi } from "./api/get-wiki-page-api";
export { getWikiTreeApi } from "./api/get-wiki-tree-api";
export {
	importWikiArchiveApi,
	MAX_WIKI_IMPORT_SIZE,
} from "./api/import-wiki-archive-api";
export { moveWikiPageApi } from "./api/move-wiki-page-api";
export { updateWikiPageApi } from "./api/update-wiki-page-api";
export {
	createWikiApi,
	deleteWikiApi,
	getWikiApi,
	listWikisApi,
	updateWikiApi,
} from "./api/wikis-api";

export { archiveName } from "./lib/archiveName";
export {
	attachmentEmbed,
	findAttachment,
	formatFileSize,
	pastedFileName,
} from "./lib/attachments";
export {
	isNotFound,
	isQuotaExceeded,
	isTooLarge,
	isVersionConflict,
} from "./lib/errors";
export type { WikiHeading } from "./lib/headings";
export { createSlugger, slugify } from "./lib/headings";
export {
	MAX_TITLE_LENGTH,
	MAX_WIKI_DESCRIPTION_LENGTH,
	MAX_WIKI_NAME_LENGTH,
	normalizeTitle,
	titleError,
} from "./lib/title";
export {
	ancestorsOf,
	childrenMap,
	descendantsCount,
	isInside,
	pathLabel,
	readingOrder,
} from "./lib/tree";

export type {
	CreateWikiDTO,
	CreateWikiPageDTO,
	MoveWikiPageDTO,
	UpdateWikiDTO,
	UpdateWikiPageDTO,
} from "./model/wiki.dto";
export type {
	Wiki,
	WikiAttachment,
	WikiAttachmentsQuota,
	WikiImportResult,
	WikiImportSkipped,
	WikiNode,
	WikiPage,
	WikiPageRef,
} from "./model/wiki.type";

export {
	useWiki,
	useWikiAttachmentMutations,
	useWikiAttachments,
	useWikiAttachmentsQuota,
	useWikiListMutations,
	useWikiMutations,
	useWikiPage,
	useWikis,
	useWikiTree,
	wikiKeys,
} from "./store/useWikiStore";

export { WikiArticle } from "./ui/WikiArticle";
