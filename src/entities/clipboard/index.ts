export { createClipboardApi } from "./api/create-clipboard-api";
export { getClipboardsApi } from "./api/get-clipboards-api";
export { deleteClipboardApi } from "./api/delete-clipboard-api";

export { useClipboardPaste } from "./lib/useClipboardPaste";

export { useClipboardStore, clipboardKeys } from "./store/useClipboardStore";

export type {
	ClipboardItem,
	CreateClipboardItemDTO,
} from "./model/clipboard.type";
