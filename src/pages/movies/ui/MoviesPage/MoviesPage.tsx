import { ConfirmDialog } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "@/core/toast";
import {
	formatMovieCount,
	MOVIE_POSTER_WIDTH,
	MOVIE_SORT_LABEL,
	MOVIE_STATUS_LABEL,
	MOVIE_STATUSES,
	type Movie,
	MoviePoster,
	type MovieSort,
	type MovieStatus,
	movieLinkLabel,
	useMovieMutations,
	useMovies,
} from "@/entities/movie";
import {
	MovieFormDialog,
	type MovieFormValues,
} from "@/features/movie/movie-form";
import { fieldViolations, fitImage, useDebouncedCallback } from "@/shared/lib";
import s from "./MoviesPage.module.css";

const SORTS = Object.keys(MOVIE_SORT_LABEL) as MovieSort[];

const EMPTY_TEXT: Record<MovieStatus | "all", string> = {
	all: "Фильмов пока нет.",
	want: "Список «Хочу посмотреть» пуст.",
	watched: "Просмотренных фильмов пока нет.",
};

function isStatus(value: string | null): value is MovieStatus {
	return MOVIE_STATUSES.includes(value as MovieStatus);
}

/**
 * /movies — свои фильмы со ссылками, где их посмотреть. Статус, поиск и
 * сортировка живут в адресе. Список приходит целиком, а вкладки статуса
 * фильтруют его на месте — так у вкладок есть счётчики без лишних запросов.
 */
export function MoviesPage() {
	const [params, setParams] = useSearchParams();
	const statusParam = params.get("status");
	const status = isStatus(statusParam) ? statusParam : undefined;
	const sortParam = params.get("sort") as MovieSort | null;
	const sort = sortParam && SORTS.includes(sortParam) ? sortParam : "updated";
	const q = params.get("q") ?? "";

	const [query, setQuery] = useState(q);
	const movies = useMovies({ q, sort });
	const {
		createMovie,
		updateMovie,
		setStatus,
		deleteMovie,
		setPoster,
		deletePoster,
	} = useMovieMutations();
	const [posterPending, setPosterPending] = useState(false);

	// null — окно закрыто, "new" — новый фильм, иначе — правка этого
	const [editing, setEditing] = useState<Movie | "new" | null>(null);
	const [deleting, setDeleting] = useState<Movie | null>(null);
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

	function setParam(key: string, value: string | undefined) {
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev);
				if (value) next.set(key, value);
				else next.delete(key);
				return next;
			},
			{ replace: true },
		);
	}

	const search = useDebouncedCallback(
		(value: string) => setParam("q", value.trim() || undefined),
		300,
	);
	// адрес сменился снаружи («назад») — поле поиска за ним
	useEffect(() => setQuery(q), [q]);

	function closeForm() {
		setEditing(null);
		setServerErrors({});
	}

	async function submit(values: MovieFormValues) {
		setServerErrors({});
		const current = editing === "new" ? null : editing;
		const { poster, removePoster, ...dto } = values;
		let saved: Movie;
		try {
			if (current) {
				saved = await updateMovie.mutateAsync({ id: current.id, dto });
			} else {
				saved = await createMovie.mutateAsync(dto);
				// новый фильм может не попасть в открытую вкладку — сказать,
				// куда он делся
				if (status && status !== values.status) {
					toast({
						title: "Фильм добавлен",
						description: `Он во вкладке «${MOVIE_STATUS_LABEL[values.status]}».`,
						variant: "success",
					});
				}
			}
		} catch (err) {
			const fields = fieldViolations(err);
			setServerErrors(fields);
			if (Object.keys(fields).length === 0) {
				toast({
					title: current
						? "Не удалось сохранить фильм"
						: "Не удалось добавить фильм",
					variant: "error",
				});
			}
			return;
		}

		// карточка уже сохранена: сбой постера — не повод держать окно
		// открытым, его можно поставить ещё раз
		setPosterPending(true);
		try {
			if (poster) {
				await setPoster.mutateAsync({
					id: saved.id,
					poster: await fitImage(poster, MOVIE_POSTER_WIDTH),
				});
			} else if (removePoster) {
				await deletePoster.mutateAsync(saved.id);
			}
		} catch (err) {
			toast({
				title: "Не удалось сохранить постер",
				description:
					fieldViolations(err).poster ??
					"Фильм сохранён без него — попробуйте ещё раз.",
				variant: "error",
			});
		} finally {
			setPosterPending(false);
		}
		closeForm();
	}

	function confirmDelete(movie: Movie) {
		setDeleting(null);
		closeForm();
		deleteMovie.mutate(movie.id, {
			onSuccess: () => toast({ title: "Фильм удалён", variant: "success" }),
			onError: () =>
				toast({ title: "Не удалось удалить фильм", variant: "error" }),
		});
	}

	function toggleWatched(movie: Movie) {
		setStatus.mutate(
			{ id: movie.id, status: movie.status === "watched" ? "want" : "watched" },
			{
				onError: () =>
					toast({ title: "Не удалось сменить статус", variant: "error" }),
			},
		);
	}

	const all = movies.data ?? [];
	const list = status ? all.filter((m) => m.status === status) : all;
	const count = (value?: MovieStatus) =>
		value ? all.filter((m) => m.status === value).length : all.length;
	const pending =
		createMovie.isPending || updateMovie.isPending || posterPending;

	return (
		<section className={s.page}>
			<header className={s.header}>
				<div>
					<h1 className={s.title}>Фильмы</h1>
					<p className={s.subtitle}>
						Что посмотреть и где: ссылки на кинотеатры и сервисы под рукой.
					</p>
				</div>
				<button
					type="button"
					className={`${s.btn} ${s.btnPrimary}`}
					onClick={() => setEditing("new")}
				>
					+ Добавить фильм
				</button>
			</header>

			<div className={s.tabs} role="tablist" aria-label="Статус">
				{[undefined, ...MOVIE_STATUSES].map((value) => (
					<button
						key={value ?? "all"}
						type="button"
						role="tab"
						aria-selected={status === value}
						className={`${s.tab} ${status === value ? s.tabActive : ""}`}
						onClick={() => setParam("status", value)}
					>
						{value ? MOVIE_STATUS_LABEL[value] : "Все"}
						{movies.data && <span className={s.tabCount}>{count(value)}</span>}
					</button>
				))}
			</div>

			<div className={s.toolbar}>
				<input
					className={s.search}
					type="search"
					value={query}
					placeholder="Название или описание"
					aria-label="Поиск по фильмам"
					onChange={(e) => {
						setQuery(e.target.value);
						search.call(e.target.value);
					}}
				/>
				<select
					className={s.sort}
					value={sort}
					aria-label="Сортировка"
					onChange={(e) =>
						setParam(
							"sort",
							e.target.value === "updated" ? undefined : e.target.value,
						)
					}
				>
					{SORTS.map((value) => (
						<option key={value} value={value}>
							{MOVIE_SORT_LABEL[value]}
						</option>
					))}
				</select>
			</div>

			{movies.isPending ? (
				<div className={s.empty}>Загрузка…</div>
			) : movies.isError ? (
				<div className={s.empty}>Не удалось загрузить фильмы</div>
			) : list.length === 0 ? (
				<div className={s.empty}>
					{q ? "Ничего не нашлось." : EMPTY_TEXT[status ?? "all"]}
					{!q && (
						<button
							type="button"
							className={s.linkBtn}
							onClick={() => setEditing("new")}
						>
							Добавить фильм
						</button>
					)}
				</div>
			) : (
				<>
					<ul className={s.grid}>
						{list.map((movie) => (
							<MovieCard
								key={movie.id}
								movie={movie}
								onEdit={() => setEditing(movie)}
								onToggleWatched={() => toggleWatched(movie)}
							/>
						))}
					</ul>
					<p className={s.total}>{formatMovieCount(list.length)}</p>
				</>
			)}

			<MovieFormDialog
				open={editing !== null}
				movie={editing === "new" ? null : editing}
				isPending={pending}
				serverErrors={serverErrors}
				onSubmit={submit}
				onDelete={
					editing && editing !== "new" ? () => setDeleting(editing) : undefined
				}
				onClose={closeForm}
			/>

			<ConfirmDialog
				open={deleting !== null}
				title="Удалить фильм?"
				description={
					deleting
						? `«${deleting.title}» будет удалён вместе со ссылками и описанием. Отменить это нельзя.`
						: undefined
				}
				onConfirm={() => deleting && confirmDelete(deleting)}
				onCancel={() => setDeleting(null)}
			/>
		</section>
	);
}

interface CardProps {
	movie: Movie;
	onEdit: () => void;
	onToggleWatched: () => void;
}

function MovieCard({ movie, onEdit, onToggleWatched }: CardProps) {
	const watched = movie.status === "watched";
	const [main, ...rest] = movie.links;
	return (
		<li className={`${s.card} ${watched ? s.cardWatched : ""}`}>
			<button
				type="button"
				className={s.posterBtn}
				tabIndex={-1}
				onClick={onEdit}
			>
				<MoviePoster movie={movie} />
			</button>
			<div className={s.cardBody}>
				<div className={s.cardHead}>
					<button type="button" className={s.cardTitle} onClick={onEdit}>
						{movie.title}
						{movie.year !== null && (
							<span className={s.cardYear}>{movie.year}</span>
						)}
					</button>
					<button
						type="button"
						className={s.iconBtn}
						aria-label="Изменить"
						title="Изменить"
						onClick={onEdit}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M11 2.5l2.5 2.5L6 12.5H3.5V10z" />
						</svg>
					</button>
				</div>

				{movie.description && (
					<p className={s.description}>{movie.description}</p>
				)}

				<div className={s.cardFoot}>
					<button
						type="button"
						aria-pressed={watched}
						className={`${s.watchedBtn} ${watched ? s.watchedBtnOn : ""}`}
						onClick={onToggleWatched}
						title={
							watched ? "Вернуть в «Хочу посмотреть»" : "Отметить просмотренным"
						}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							{watched ? (
								<path d="M3.5 8.5l3 3 6-7" />
							) : (
								<>
									<path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" />
									<circle cx="8" cy="8" r="1.8" />
								</>
							)}
						</svg>
						{watched ? "Посмотрел" : "Хочу посмотреть"}
					</button>

					{main ? (
						<div className={s.links}>
							<a
								href={main.url}
								target="_blank"
								rel="noopener noreferrer"
								className={`${s.link} ${s.linkMain}`}
							>
								<svg viewBox="0 0 16 16" aria-hidden="true">
									<path d="M5 3.5v9l7.5-4.5z" />
								</svg>
								{movieLinkLabel(main)}
							</a>
							{rest.map((link) => (
								<a
									key={link.url}
									href={link.url}
									target="_blank"
									rel="noopener noreferrer"
									className={s.link}
								>
									{movieLinkLabel(link)}
								</a>
							))}
						</div>
					) : (
						<button type="button" className={s.noLinks} onClick={onEdit}>
							+ где посмотреть
						</button>
					)}
				</div>
			</div>
		</li>
	);
}
