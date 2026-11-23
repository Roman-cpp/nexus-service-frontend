import type { UpdateMovieDTO } from "../../model/movie.dto";
import type { Movie } from "../../model/movie.type";
import type { MoviePayload } from "../type/type";

export function toMovie(p: MoviePayload): Movie {
	return {
		id: p.id,
		title: p.title,
		year: p.year,
		description: p.description,
		links: p.links,
		status: p.status,
		posterVersion: p.poster_version,
		createdAt: p.created_at,
		updatedAt: p.updated_at,
	};
}

/** Тело POST/PATCH: undefined в JSON не попадает — сервер поле не трогает. */
export function toMovieBody(dto: UpdateMovieDTO) {
	return {
		title: dto.title,
		year: dto.year,
		description: dto.description,
		links: dto.links,
		status: dto.status,
	};
}
