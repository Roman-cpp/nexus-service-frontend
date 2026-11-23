import type { MovieLink, MovieStatus } from "../../model/movie.type";

export interface MoviePayload {
	id: string;
	title: string;
	year: number | null;
	description: string;
	links: MovieLink[];
	status: MovieStatus;
	poster_version: number;
	created_at: string;
	updated_at: string;
}
