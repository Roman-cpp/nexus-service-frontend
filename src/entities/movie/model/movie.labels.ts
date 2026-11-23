import type { MovieSort } from "./movie.dto";
import type { MovieStatus } from "./movie.type";

export const MOVIE_STATUS_LABEL: Record<MovieStatus, string> = {
	want: "Хочу посмотреть",
	watched: "Посмотрел",
};

export const MOVIE_STATUSES = Object.keys(MOVIE_STATUS_LABEL) as MovieStatus[];

export const MOVIE_SORT_LABEL: Record<MovieSort, string> = {
	updated: "Недавно изменённые",
	added: "Недавно добавленные",
	title: "По названию",
	year: "По году",
};

/** Как CHECK в миграции 000012 и правила DTO на сервере. */
export const MOVIE_TITLE_MAX = 300;
export const MOVIE_DESCRIPTION_MAX = 20_000;
export const MOVIE_LINKS_MAX = 10;
export const MOVIE_LINK_LABEL_MAX = 100;
export const MOVIE_URL_MAX = 2000;
export const MOVIE_YEAR_MIN = 1800;
export const MOVIE_YEAR_MAX = 3000;
/** Постер ужимается в браузере до этой ширины — хватает и для 2x-экранов. */
export const MOVIE_POSTER_WIDTH = 600;
