import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createMovieApi,
	deleteMovieApi,
	deleteMoviePosterApi,
	listMoviesApi,
	setMoviePosterApi,
	updateMovieApi,
} from "../api/movies-api";
import type { MovieListFilter, UpdateMovieDTO } from "../model/movie.dto";
import type { Movie } from "../model/movie.type";

// Query Keys — иерархия: сущность → тип → параметры
export const movieKeys = {
	all: ["movies"] as const,
	lists: () => [...movieKeys.all, "list"] as const,
	list: (filter: MovieListFilter) => [...movieKeys.lists(), filter] as const,
};

export function useMovies(filter: MovieListFilter) {
	return useQuery({
		queryKey: movieKeys.list(filter),
		queryFn: () => listMoviesApi(filter),
		// поиск печатается по букве: старый список остаётся до нового ответа
		placeholderData: (prev) => prev,
	});
}

export function useMovieMutations() {
	const queryClient = useQueryClient();
	const refresh = () =>
		queryClient.invalidateQueries({ queryKey: movieKeys.lists() });

	const createMovie = useMutation({
		mutationFn: createMovieApi,
		onSuccess: refresh,
	});

	const updateMovie = useMutation({
		mutationFn: ({ id, dto }: { id: string; dto: UpdateMovieDTO }) =>
			updateMovieApi(id, dto),
		onSuccess: refresh,
	});

	/**
	 * Статус меняют прямо в списке — оптимистично: карточка переезжает
	 * сразу, ошибка возвращает её на место.
	 */
	const setStatus = useMutation({
		mutationFn: ({ id, status }: Pick<Movie, "id" | "status">) =>
			updateMovieApi(id, { status }),
		onMutate: async ({ id, status }) => {
			await queryClient.cancelQueries({ queryKey: movieKeys.lists() });
			const prev = queryClient.getQueriesData<Movie[]>({
				queryKey: movieKeys.lists(),
			});
			queryClient.setQueriesData<Movie[]>(
				{ queryKey: movieKeys.lists() },
				(list) => list?.map((m) => (m.id === id ? { ...m, status } : m)),
			);
			return { prev };
		},
		onError: (_err, _vars, ctx) => {
			for (const [key, data] of ctx?.prev ?? []) {
				queryClient.setQueryData(key, data);
			}
		},
		onSettled: refresh,
	});

	const deleteMovie = useMutation({
		mutationFn: (id: string) => deleteMovieApi(id),
		onSuccess: refresh,
	});

	const setPoster = useMutation({
		mutationFn: ({ id, poster }: { id: string; poster: Blob }) =>
			setMoviePosterApi(id, poster),
		onSuccess: refresh,
	});

	const deletePoster = useMutation({
		mutationFn: (id: string) => deleteMoviePosterApi(id),
		onSuccess: refresh,
	});

	return {
		createMovie,
		updateMovie,
		setStatus,
		deleteMovie,
		setPoster,
		deletePoster,
	};
}
