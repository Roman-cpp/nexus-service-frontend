import { Dialog, NumberField, TextField } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useRef, useState } from "react";
import {
	MOVIE_DESCRIPTION_MAX,
	MOVIE_LINK_LABEL_MAX,
	MOVIE_LINKS_MAX,
	MOVIE_STATUS_LABEL,
	MOVIE_STATUSES,
	MOVIE_TITLE_MAX,
	MOVIE_URL_MAX,
	MOVIE_YEAR_MAX,
	MOVIE_YEAR_MIN,
	type Movie,
	type MovieLink,
	MoviePoster,
	type MovieStatus,
	movieLinkLabel,
} from "@/entities/movie";
import s from "./MovieFormDialog.module.css";

export interface MovieFormValues {
	title: string;
	year: number | null;
	description: string;
	links: MovieLink[];
	status: MovieStatus;
	/** Новый постер; null — не меняли. */
	poster: File | null;
	/** Убрать загруженный постер (только у существующего фильма). */
	removePoster: boolean;
}

interface Props {
	open: boolean;
	/** null — новый фильм; иначе — правка этого. */
	movie: Movie | null;
	isPending?: boolean;
	/** Ошибки полей от сервера: { title: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (values: MovieFormValues) => void;
	/** Есть — в футере кнопка «Удалить» (только у существующего фильма). */
	onDelete?: () => void;
	onClose: () => void;
}

const EMPTY_LINK: MovieLink = { url: "", label: "" };

/** Картинка больше — явно не постер; ужимать её браузеру долго. */
const POSTER_FILE_MAX = 30 * 1024 * 1024;

function isImage(file: File) {
	return file.type.startsWith("image/");
}

/**
 * Новый фильм или правка карточки. Монтируется только на время показа —
 * поля каждый раз начинаются с данных фильма.
 */
export function MovieFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({
	movie,
	isPending = false,
	serverErrors = {},
	onSubmit,
	onDelete,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState(movie?.title ?? "");
	const [year, setYear] = useState<number | null>(movie?.year ?? null);
	const [description, setDescription] = useState(movie?.description ?? "");
	const [links, setLinks] = useState<MovieLink[]>(
		movie?.links.length ? movie.links : [EMPTY_LINK],
	);
	const [status, setStatus] = useState<MovieStatus>(movie?.status ?? "want");
	const [poster, setPoster] = useState<File | null>(null);
	const [removePoster, setRemovePoster] = useState(false);
	const [posterError, setPosterError] = useState<string | null>(null);
	const [dragOver, setDragOver] = useState(false);
	const posterPreview = useObjectUrl(poster);
	const posterInput = useRef<HTMLInputElement>(null);
	const [touched, setTouched] = useState(false);
	// серверные ошибки — про то, что ушло; новая отправка их перекрывает
	const [sent, setSent] = useState(false);
	const linksRef = useRef<HTMLDivElement>(null);

	const trimmedTitle = title.trim();
	const hasPoster =
		poster !== null || (!removePoster && Boolean(movie?.posterVersion));
	const server = sent ? serverErrors : {};

	// проверки на месте: с ними форма не отправляется
	const linkErrors = links.map((l) => {
		const url = l.url.trim();
		if (url === "") return null;
		if (!/^https?:\/\/\S+$/i.test(url)) {
			return "Ссылка должна начинаться с http:// или https://";
		}
		if (url.length > MOVIE_URL_MAX)
			return `Не длиннее ${MOVIE_URL_MAX} символов`;
		if (l.label.trim().length > MOVIE_LINK_LABEL_MAX) {
			return `Подпись — не длиннее ${MOVIE_LINK_LABEL_MAX} символов`;
		}
		return null;
	});
	const local = {
		title:
			(trimmedTitle === "" && "Название обязательно") ||
			(trimmedTitle.length > MOVIE_TITLE_MAX &&
				`Не длиннее ${MOVIE_TITLE_MAX} символов`),
		year:
			year !== null &&
			(year < MOVIE_YEAR_MIN || year > MOVIE_YEAR_MAX) &&
			`Год от ${MOVIE_YEAR_MIN} до ${MOVIE_YEAR_MAX}`,
		description:
			description.trim().length > MOVIE_DESCRIPTION_MAX &&
			`Не длиннее ${MOVIE_DESCRIPTION_MAX} символов`,
		links: linkErrors.some(Boolean),
	};
	const hasLocalErrors = Object.values(local).some(Boolean);
	const errors = {
		title: (touched && local.title) || server.title,
		year: local.year || server.year,
		description: local.description || server.description,
		links:
			server.links ??
			Object.entries(server).find(([k]) => k.startsWith("links."))?.[1],
		status: server.status,
	};

	function submit() {
		setTouched(true);
		if (isPending || hasLocalErrors) return;
		setSent(true);
		onSubmit({
			title: trimmedTitle,
			year,
			description: description.trim(),
			links: links
				.map((l) => ({ url: l.url.trim(), label: l.label.trim() }))
				.filter((l) => l.url !== ""),
			status,
			poster,
			removePoster,
		});
	}

	function pickPoster(file: File | null | undefined) {
		if (!file) return;
		if (!isImage(file)) {
			setPosterError("Нужна картинка: JPEG, PNG или WebP");
			return;
		}
		if (file.size > POSTER_FILE_MAX) {
			setPosterError("Картинка больше 30 МБ");
			return;
		}
		setPosterError(null);
		setPoster(file);
		setRemovePoster(false);
	}

	function setLink(i: number, next: Partial<MovieLink>) {
		setLinks((list) => list.map((l, j) => (j === i ? { ...l, ...next } : l)));
	}

	function addLink() {
		setLinks((l) => [...l, EMPTY_LINK]);
		// фокус в новую строку: её только что попросили
		requestAnimationFrame(() => {
			const inputs =
				linksRef.current?.querySelectorAll<HTMLInputElement>("input[type=url]");
			inputs?.[inputs.length - 1]?.focus();
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={620}>
			<Dialog.Header>
				<Dialog.Title>{movie ? "Изменить фильм" : "Новый фильм"}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* обёртка — ради onPaste: Body ui-kit обработчиков не принимает */}
				<div
					className={s.body}
					onPaste={(e) => {
						// картинка из буфера — постер; текст вставляется в поля как обычно
						const file = [...e.clipboardData.files].find(isImage);
						if (file) {
							e.preventDefault();
							pickPoster(file);
						}
					}}
				>
					<div className={s.posterRow}>
						<button
							type="button"
							className={`${s.posterDrop} ${dragOver ? s.posterDropOver : ""}`}
							aria-label={hasPoster ? "Сменить постер" : "Выбрать постер"}
							onClick={() => posterInput.current?.click()}
							onDragOver={(e) => {
								e.preventDefault();
								setDragOver(true);
							}}
							onDragLeave={() => setDragOver(false)}
							onDrop={(e) => {
								e.preventDefault();
								setDragOver(false);
								pickPoster(e.dataTransfer.files[0]);
							}}
						>
							<MoviePoster
								movie={{
									id: movie?.id ?? "",
									title: trimmedTitle,
									year,
									posterVersion: removePoster ? 0 : (movie?.posterVersion ?? 0),
								}}
								src={posterPreview ?? undefined}
							/>
						</button>
						<div className={s.posterSide}>
							<span className={s.label}>Постер</span>
							<div className={s.posterActions}>
								<button
									type="button"
									className={s.smallBtn}
									onClick={() => posterInput.current?.click()}
								>
									{hasPoster ? "Сменить" : "Выбрать файл"}
								</button>
								{hasPoster && (
									<button
										type="button"
										className={`${s.smallBtn} ${s.smallBtnDanger}`}
										onClick={() => {
											setPoster(null);
											setRemovePoster(Boolean(movie?.posterVersion));
											setPosterError(null);
										}}
									>
										Убрать
									</button>
								)}
							</div>
							{posterError ? (
								<p className={s.error}>{posterError}</p>
							) : (
								<p className={s.hint}>
									Перетащите картинку на постер или вставьте из буфера — Ctrl+V.
									Без постера карточка покажет название на цветном фоне.
								</p>
							)}
							{server.poster && <p className={s.error}>{server.poster}</p>}
						</div>
						<input
							ref={posterInput}
							type="file"
							accept="image/*"
							hidden
							onChange={(e) => {
								pickPoster(e.target.files?.[0]);
								e.target.value = "";
							}}
						/>
					</div>

					<div className={s.titleRow}>
						<div className={s.field}>
							<TextField
								label="Название"
								value={title}
								placeholder="Например, Сталкер"
								autoFocus
								onChange={(e) => setTitle(e.target.value)}
								onBlur={() => setTouched(true)}
								onKeyDown={(e) => {
									if (e.key === "Enter") submit();
								}}
								aria-invalid={Boolean(errors.title)}
							/>
							{errors.title && <p className={s.error}>{errors.title}</p>}
						</div>
						<div className={s.field}>
							<NumberField
								label="Год"
								value={year}
								onChange={setYear}
								min={MOVIE_YEAR_MIN}
								max={MOVIE_YEAR_MAX}
								error={errors.year || null}
							/>
						</div>
					</div>

					<fieldset className={s.statuses}>
						<legend className={s.label}>Статус</legend>
						{MOVIE_STATUSES.map((value) => (
							<button
								key={value}
								type="button"
								aria-pressed={status === value}
								className={`${s.status} ${status === value ? s.statusActive : ""}`}
								onClick={() => setStatus(value)}
							>
								{MOVIE_STATUS_LABEL[value]}
							</button>
						))}
						{errors.status && <p className={s.error}>{errors.status}</p>}
					</fieldset>

					<div className={s.field}>
						<div className={s.labelRow}>
							<span className={s.label}>Где посмотреть</span>
							<button
								type="button"
								className={s.textBtn}
								disabled={links.length >= MOVIE_LINKS_MAX}
								onClick={addLink}
							>
								+ Ещё ссылка
							</button>
						</div>
						<div ref={linksRef} className={s.links}>
							{links.map((link, i) => (
								// порядок строк меняется только добавлением и удалением
								// biome-ignore lint/suspicious/noArrayIndexKey: у строки ссылки нет своего id
								<div key={i} className={s.field}>
									<div className={s.linkRow}>
										<input
											className={s.input}
											type="url"
											inputMode="url"
											value={link.url}
											placeholder="https://www.kinopoisk.ru/film/…"
											aria-label={`Ссылка ${i + 1}`}
											aria-invalid={Boolean(linkErrors[i])}
											onChange={(e) => setLink(i, { url: e.target.value })}
										/>
										<input
											className={`${s.input} ${s.linkLabel}`}
											value={link.label}
											placeholder={
												link.url.trim()
													? movieLinkLabel({ url: link.url.trim(), label: "" })
													: "Подпись"
											}
											aria-label={`Подпись ссылки ${i + 1}`}
											onChange={(e) => setLink(i, { label: e.target.value })}
										/>
										<button
											type="button"
											className={s.remove}
											aria-label="Убрать ссылку"
											onClick={() =>
												setLinks((l) =>
													l.length > 1
														? l.filter((_, j) => j !== i)
														: [EMPTY_LINK],
												)
											}
										>
											×
										</button>
									</div>
									{linkErrors[i] && <p className={s.error}>{linkErrors[i]}</p>}
								</div>
							))}
						</div>
						{errors.links ? (
							<p className={s.error}>{errors.links}</p>
						) : (
							<p className={s.hint}>
								Подпись можно не писать — Кинопоиск, Иви, Okko, YouTube и другие
								сервисы узнаются по адресу. Первая ссылка — кнопка «Смотреть».
							</p>
						)}
					</div>

					<div className={s.field}>
						<label className={s.label} htmlFor="movie-description">
							Описание
						</label>
						<textarea
							id="movie-description"
							className={`${s.input} ${s.description}`}
							value={description}
							placeholder="О чём фильм, кто посоветовал, впечатления"
							onChange={(e) => setDescription(e.target.value)}
							aria-invalid={Boolean(errors.description)}
						/>
						{errors.description && (
							<p className={s.error}>{errors.description}</p>
						)}
					</div>
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				{onDelete && (
					<Dialog.BtnDanger
						className={s.delete}
						onClick={onDelete}
						disabled={isPending}
					>
						Удалить
					</Dialog.BtnDanger>
				)}
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
					{isPending ? "Сохраняем…" : movie ? "Сохранить" : "Добавить"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

/** Адрес превью выбранного файла; освобождается при смене и закрытии. */
function useObjectUrl(file: File | null): string | null {
	const [url, setUrl] = useState<string | null>(null);
	useEffect(() => {
		if (!file) {
			setUrl(null);
			return;
		}
		const next = URL.createObjectURL(file);
		setUrl(next);
		return () => URL.revokeObjectURL(next);
	}, [file]);
	return url;
}
