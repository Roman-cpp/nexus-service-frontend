export interface Clipboard {
  id: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClipboardDTO {
  text: string;
}

export interface UpdateClipboardDTO {
  text: string;
}

