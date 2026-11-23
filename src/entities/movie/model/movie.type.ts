export type MovieStatus = "want" | "watched";

/** Где посмотреть фильм; подпись необязательна — сервис узнаётся по домену. */
export interface MovieLink {
	url: string;
	label: string;
}

export interface Movie {
	id: string;
	title: string;
	year: number | null;
	description: string;
	links: MovieLink[];
	status: MovieStatus;
	/** 0 — постера нет; иначе версия, она же ключ кеша в адресе картинки */
	posterVersion: number;
	createdAt: string;
	updatedAt: string;
}
