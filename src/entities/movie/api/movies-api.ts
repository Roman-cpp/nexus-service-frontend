import { axiosClientNexus } from "@/core/http-client";
import type { HttpSuccessResponse } from "@/shared/model";
import type {
	CreateMovieDTO,
	MovieListFilter,
	UpdateMovieDTO,
} from "../model/movie.dto";
import type { Movie } from "../model/movie.type";
import { toMovie, toMovieBody } from "./lib/mappers";
import type { MoviePayload } from "./type/type";

export async function listMoviesApi(filter: MovieListFilter): Promise<Movie[]> {
	const result = await axiosClientNexus.get<
		HttpSuccessResponse<MoviePayload[]>
	>("/movies", {
		params: {
			q: filter.q || undefined,
			status: filter.status,
			sort: filter.sort,
		},
	});
	return result.data.data.map(toMovie);
}

export async function createMovieApi(dto: CreateMovieDTO): Promise<Movie> {
	const result = await axiosClientNexus.post<HttpSuccessResponse<MoviePayload>>(
		"/movies",
		toMovieBody(dto),
	);
	return toMovie(result.data.data);
}

export async function updateMovieApi(
	id: string,
	dto: UpdateMovieDTO,
): Promise<Movie> {
	const result = await axiosClientNexus.patch<
		HttpSuccessResponse<MoviePayload>
	>(`/movies/${id}`, toMovieBody(dto));
	return toMovie(result.data.data);
}

/** Постер — байты картинки прямо в теле, как фото контакта. */
export async function setMoviePosterApi(
	id: string,
	poster: Blob,
): Promise<Movie> {
	const result = await axiosClientNexus.put<HttpSuccessResponse<MoviePayload>>(
		`/movies/${id}/poster`,
		poster,
		{ headers: { "Content-Type": poster.type || "image/jpeg" } },
	);
	return toMovie(result.data.data);
}

export async function deleteMoviePosterApi(id: string): Promise<Movie> {
	const result = await axiosClientNexus.delete<
		HttpSuccessResponse<MoviePayload>
	>(`/movies/${id}/poster`);
	return toMovie(result.data.data);
}

export async function deleteMovieApi(id: string): Promise<void> {
	await axiosClientNexus.delete(`/movies/${id}`);
}
