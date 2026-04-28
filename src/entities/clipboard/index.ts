export { createClipboardApi } from "./api/create-clipboard-api";
export { listClipboardsApi } from "./api/list-clipboards-api";
export { getClipboardApi } from "./api/get-clipboard-api";
export { updateClipboardApi } from "./api/update-clipboard-api";
export { deleteClipboardApi } from "./api/delete-clipboard-api";

export { useClipboardPaste } from "./lib/useClipboardPaste";

export type {
  Clipboard,
} from "./model/clipboard.type";
