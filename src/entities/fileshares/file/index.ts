export { deleteFileshareApi } from "./api/delete-fileshare-api";
export { downloadAllFileSharesApi } from "./api/download-all-fileshares-api";
export { downloadFileshareApi } from "./api/download-fileshare-api";
export type { FilesharePreviewText } from "./api/fetch-fileshare-text-api";
export {
	fetchFileshareTextApi,
	TEXT_PREVIEW_LIMIT,
} from "./api/fetch-fileshare-text-api";
export { getFileshareApi } from "./api/get-fileshare-api";
export { listFilesharesApi } from "./api/list-fileshares-api";
export { updateFileshareApi } from "./api/update-fileshare-api";
export { updateFileshareContentApi } from "./api/update-fileshare-content-api";
export { uploadFileshareApi } from "./api/upload-fileshare-api";

export { createTextFile, guessTextContentType } from "./lib/createTextFile";
export { describeUploadError } from "./lib/describeUploadError";
export { getFileshareDownloadUrl } from "./lib/getFileshareDownloadUrl";
export { getFilesharePreviewUrl } from "./lib/getFilesharePreviewUrl";
export { isBinaryFile } from "./lib/isBinaryFile";
export { isCodeFile } from "./lib/isCodeFile";
export { isImageFile } from "./lib/isImageFile";
export { isJsonFile } from "./lib/isJsonFile";
export { isMarkdownFile } from "./lib/isMarkdownFile";
export { isPdfFile } from "./lib/isPdfFile";
export { isTextFile } from "./lib/isTextFile";
export { MAX_UPLOAD_SIZE, validateUploadFile } from "./lib/validateUploadFile";
export type {
	FileShare,
	FileShareList,
	FileShareListItem,
	FileSharePagination,
	UpdateFileShareContentDTO,
	UpdateFileShareDTO,
	UploadFileShareDTO,
} from "./model/file.type";
export { useFileshareContentStore } from "./store/useFileshareContentStore";
export { useFileshareTextStore } from "./store/useFileshareTextStore";
export { fileshareKeys, useFileshareStore } from "./store/useFilesStore";
