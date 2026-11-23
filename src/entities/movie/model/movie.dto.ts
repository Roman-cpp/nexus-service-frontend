import type { MovieLink, MovieStatus } from "./movie.type";

export interface CreateMovieDTO {
	title: string;
	year?: number | null;
	description?: string;
	links?: MovieLink[];
	status?: MovieStatus;
}

/** Частичная правка: undefined — не трогать; null у года — очистить. */
export type UpdateMovieDTO = Partial<CreateMovieDTO>;

export type MovieSort = "updated" | "added" | "title" | "year";

/** Фильтр списка. Пустые поля — без фильтра. */
export interface MovieListFilter {
	q?: string;
	status?: MovieStatus;
	sort?: MovieSort;
}
