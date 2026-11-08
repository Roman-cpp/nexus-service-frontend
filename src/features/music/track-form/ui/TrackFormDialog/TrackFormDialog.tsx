import { Dialog, NumberField, TextField } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useRef, useState } from "react";
import {
	AUDIO_ACCEPT,
	formatBytes,
	linkLabel,
	PLAYLIST_COLOR_VALUE,
	type Playlist,
	parseLyrics,
	TRACK_ALBUM_MAX,
	TRACK_ARTIST_MAX,
	TRACK_LINK_LABEL_MAX,
	TRACK_LINKS_MAX,
	TRACK_LYRICS_MAX,
	TRACK_TITLE_MAX,
	TRACK_URL_MAX,
	type Track,
	type TrackLink,
	titleFromFileName,
} from "@/entities/music";
import { type AudioFileInfo, readAudioFile } from "@/shared/lib";
import s from "./TrackFormDialog.module.css";

export interface TrackFormValues {
	title: string;
	artist: string;
	album: string;
	year: number | null;
	trackNo: number | null;
	links: TrackLink[];
	lyrics: string;
	playlistIds: string[];
	/** аудио, выбранное при создании; при правке файла здесь нет */
	file: File | null;
	/** теги выбранного файла — чтобы не читать их второй раз */
	fileInfo: AudioFileInfo | null;
}

interface Props {
	open: boolean;
	/** null — новый трек; иначе — правка этого. */
	track: Track | null;
	playlists: Playlist[];
	/** Плейлисты, отмеченные у нового трека сразу. */
	initialPlaylistIds?: string[];
	isPending?: boolean;
	/** Подпись кнопки во время сохранения, например прогресс загрузки. */
	pendingLabel?: string;
	/** Ошибки полей от сервера: { title: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (values: TrackFormValues) => void;
	onClose: () => void;
}

/** Слова до 50 000 символов: файл больше — явно не слова. */
const LYRICS_FILE_MAX = 512 * 1024;

/**
 * Новый трек или правка его карточки. У нового можно сразу выбрать файл:
 * из тегов подставятся название, исполнитель, альбом и слова, если поля
 * ещё пустые. Монтируется только на время показа.
 */
export function TrackFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({
	track,
	playlists,
	initialPlaylistIds = [],
	isPending = false,
	pendingLabel = "Сохраняем…",
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState(track?.title ?? "");
	const [artist, setArtist] = useState(track?.artist ?? "");
	const [album, setAlbum] = useState(track?.album ?? "");
	const [year, setYear] = useState<number | null>(track?.year ?? null);
	const [trackNo, setTrackNo] = useState<number | null>(track?.trackNo ?? null);
	const [links, setLinks] = useState<TrackLink[]>(
		track?.links.length ? track.links : [{ url: "", label: "" }],
	);
	const [lyrics, setLyrics] = useState(track?.lyrics ?? "");
	const [playlistIds, setPlaylistIds] = useState<string[]>(
		track?.playlistIds ?? initialPlaylistIds,
	);
	const [file, setFile] = useState<File | null>(null);
	const [fileInfo, setFileInfo] = useState<AudioFileInfo | null>(null);
	const [touched, setTouched] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	// серверные ошибки — про то, что ушло; новая отправка их перекрывает
	const [sent, setSent] = useState(false);
	const fieldRef = useRef<HTMLDivElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);
	const lyricsFileRef = useRef<HTMLInputElement>(null);
	// поля, которые пользователь правил сам: теги файла их не трогают
	const edited = useRef({
		title: track !== null,
		artist: track !== null,
		album: track !== null,
		lyrics: track !== null,
	});

	const trimmedTitle = title.trim();
	const cleanLinks = links
		.map((l) => ({ url: l.url.trim(), label: l.label.trim() }))
		.filter((l) => l.url !== "");
	const server = sent ? serverErrors : {};
	const lyricsSynced = lyrics.trim() !== "" && parseLyrics(lyrics).synced;

	// проверки на месте: с ними форма не отправляется
	const linkErrors = links.map((l) => {
		const url = l.url.trim();
		if (url === "") return null;
		if (!/^https?:\/\/\S+$/i.test(url)) {
			return "Ссылка должна начинаться с http:// или https://";
		}
		if (url.length > TRACK_URL_MAX)
			return `Не длиннее ${TRACK_URL_MAX} символов`;
		if (l.label.trim().length > TRACK_LINK_LABEL_MAX) {
			return `Подпись — не длиннее ${TRACK_LINK_LABEL_MAX} символов`;
		}
		return null;
	});
	const local = {
		title:
			(trimmedTitle === "" && "Название обязательно") ||
			(trimmedTitle.length > TRACK_TITLE_MAX &&
				`Не длиннее ${TRACK_TITLE_MAX} символов`),
		artist:
			artist.trim().length > TRACK_ARTIST_MAX &&
			`Не длиннее ${TRACK_ARTIST_MAX} символов`,
		album:
			album.trim().length > TRACK_ALBUM_MAX &&
			`Не длиннее ${TRACK_ALBUM_MAX} символов`,
		year: year !== null && (year < 0 || year > 3000) && "Год от 0 до 3000",
		trackNo: trackNo !== null && trackNo < 1 && "Номер — от 1",
		lyrics:
			lyrics.trim().length > TRACK_LYRICS_MAX &&
			`Не длиннее ${TRACK_LYRICS_MAX} символов`,
		links: linkErrors.some(Boolean),
	};
	const hasLocalErrors = Object.values(local).some(Boolean);
	const errors = {
		title: (touched && local.title) || server.title,
		artist: local.artist || server.artist,
		album: local.album || server.album,
		year: local.year || server.year,
		trackNo: local.trackNo || server.track_no,
		lyrics: local.lyrics || server.lyrics,
		links:
			server.links ??
			Object.entries(server).find(([k]) => k.startsWith("links."))?.[1],
		playlistIds: server.playlist_ids,
	};

	useEffect(() => {
		// Dialog ставит фокус на крестик; полю названия он нужнее
		if (track) fieldRef.current?.querySelector("input")?.focus();
	}, [track]);

	async function pickFile(next: File | null) {
		setFile(next);
		setFileInfo(null);
		if (!next) return;
		const info = await readAudioFile(next);
		setFileInfo(info);
		const e = edited.current;
		if (!e.title) setTitle(info.title || titleFromFileName(next.name));
		if (!e.artist && info.artist) setArtist(info.artist);
		if (!e.album && info.album) setAlbum(info.album);
		if (!e.lyrics && info.lyrics) setLyrics(info.lyrics);
		if (year === null && info.year) setYear(info.year);
		if (trackNo === null && info.trackNo) setTrackNo(info.trackNo);
	}

	async function loadLyricsFile(next: File) {
		if (next.size > LYRICS_FILE_MAX) return;
		edited.current.lyrics = true;
		setLyrics((await next.text()).trim());
	}

	function submit() {
		setTouched(true);
		if (isPending || hasLocalErrors) return;
		setSent(true);
		onSubmit({
			title: trimmedTitle,
			artist: artist.trim(),
			album: album.trim(),
			year,
			trackNo,
			links: cleanLinks,
			lyrics: lyrics.trim(),
			playlistIds,
			file,
			fileInfo,
		});
	}

	function setLink(i: number, next: Partial<TrackLink>) {
		setLinks((list) => list.map((l, j) => (j === i ? { ...l, ...next } : l)));
	}

	function togglePlaylist(id: string) {
		setPlaylistIds((ids) =>
			ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
		);
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={620}>
			<Dialog.Header>
				<Dialog.Title>{track ? "Изменить трек" : "Новый трек"}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{!track && (
					<div className={s.field}>
						<span className={s.label}>Аудиофайл</span>
						{file ? (
							<div className={s.file}>
								<span className={s.fileIcon} aria-hidden="true">
									{file.name.split(".").pop()?.toUpperCase().slice(0, 4) || "♪"}
								</span>
								<span className={s.fileName}>{file.name}</span>
								<span className={s.fileSize}>{formatBytes(file.size)}</span>
								<button
									type="button"
									className={s.fileRemove}
									onClick={() => pickFile(null)}
									disabled={isPending}
								>
									Убрать
								</button>
							</div>
						) : (
							<button
								type="button"
								className={`${s.drop} ${dragOver ? s.dropOver : ""}`}
								onClick={() => fileRef.current?.click()}
								onDragOver={(e) => {
									e.preventDefault();
									setDragOver(true);
								}}
								onDragLeave={() => setDragOver(false)}
								onDrop={(e) => {
									e.preventDefault();
									setDragOver(false);
									pickFile(e.dataTransfer.files[0] ?? null);
								}}
							>
								<strong>Перетащите файл сюда</strong> или выберите его
								<span className={s.dropHint}>
									MP3, M4A, OGG, FLAC, WAV — до 100 МБ. Необязательно: хватит и
									ссылки
								</span>
							</button>
						)}
						<input
							ref={fileRef}
							type="file"
							accept={AUDIO_ACCEPT}
							hidden
							onChange={(e) => {
								pickFile(e.target.files?.[0] ?? null);
								e.target.value = "";
							}}
						/>
					</div>
				)}

				<div ref={fieldRef} className={s.field}>
					<TextField
						label="Название"
						value={title}
						placeholder="Например, Группа крови"
						onChange={(e) => {
							edited.current.title = true;
							setTitle(e.target.value);
						}}
						onBlur={() => setTouched(true)}
						aria-invalid={Boolean(errors.title)}
					/>
					{errors.title && <p className={s.error}>{errors.title}</p>}
				</div>

				<div className={s.row}>
					<div className={s.field}>
						<TextField
							label="Исполнитель"
							value={artist}
							onChange={(e) => {
								edited.current.artist = true;
								setArtist(e.target.value);
							}}
							aria-invalid={Boolean(errors.artist)}
						/>
						{errors.artist && <p className={s.error}>{errors.artist}</p>}
					</div>
					<div className={s.field}>
						<TextField
							label="Альбом"
							value={album}
							onChange={(e) => {
								edited.current.album = true;
								setAlbum(e.target.value);
							}}
							aria-invalid={Boolean(errors.album)}
						/>
						{errors.album && <p className={s.error}>{errors.album}</p>}
					</div>
				</div>

				<div className={s.row}>
					<div className={s.field}>
						<NumberField
							label="Год"
							value={year}
							onChange={setYear}
							min={0}
							max={3000}
							error={errors.year || null}
						/>
					</div>
					<div className={s.field}>
						<NumberField
							label="Номер в альбоме"
							value={trackNo}
							onChange={setTrackNo}
							min={1}
							error={errors.trackNo || null}
						/>
					</div>
				</div>

				<div className={s.field}>
					<div className={s.labelRow}>
						<span className={s.label}>Где послушать</span>
						<button
							type="button"
							className={s.textBtn}
							disabled={links.length >= TRACK_LINKS_MAX}
							onClick={() => setLinks((l) => [...l, { url: "", label: "" }])}
						>
							+ Ещё ссылка
						</button>
					</div>
					<div className={s.links}>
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
										placeholder="https://music.yandex.ru/…"
										aria-label={`Ссылка ${i + 1}`}
										aria-invalid={Boolean(linkErrors[i])}
										onChange={(e) => setLink(i, { url: e.target.value })}
									/>
									<input
										className={`${s.input} ${s.linkLabel}`}
										value={link.label}
										placeholder={
											link.url.trim()
												? linkLabel({ url: link.url.trim(), label: "" })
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
													: [{ url: "", label: "" }],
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
					{errors.links && <p className={s.error}>{errors.links}</p>}
				</div>

				{playlists.length > 0 && (
					<fieldset className={s.playlists}>
						<legend className={s.label}>Плейлисты</legend>
						{playlists.map((p) => {
							const on = playlistIds.includes(p.id);
							return (
								<button
									key={p.id}
									type="button"
									aria-pressed={on}
									className={`${s.playlist} ${on ? s.playlistActive : ""}`}
									onClick={() => togglePlaylist(p.id)}
								>
									<span
										className={s.playlistDot}
										style={{ background: PLAYLIST_COLOR_VALUE[p.color] }}
										aria-hidden="true"
									/>
									{p.name}
								</button>
							);
						})}
						{errors.playlistIds && (
							<p className={s.error}>{errors.playlistIds}</p>
						)}
					</fieldset>
				)}

				<div className={s.field}>
					<div className={s.labelRow}>
						<label className={s.label} htmlFor="track-lyrics">
							Слова
						</label>
						<button
							type="button"
							className={s.textBtn}
							onClick={() => lyricsFileRef.current?.click()}
						>
							Из файла .lrc / .txt
						</button>
					</div>
					<textarea
						id="track-lyrics"
						className={`${s.input} ${s.lyrics}`}
						value={lyrics}
						placeholder={
							"Текст песни. С таймкодами LRC — строки пойдут в такт:\n[00:12.30]Первая строка\n[00:15.80]Вторая строка"
						}
						onChange={(e) => {
							edited.current.lyrics = true;
							setLyrics(e.target.value);
						}}
						aria-invalid={Boolean(errors.lyrics)}
					/>
					{errors.lyrics ? (
						<p className={s.error}>{errors.lyrics}</p>
					) : (
						lyricsSynced && (
							<p className={s.hint}>
								Таймкоды найдены — при проигрывании слова будут синхронными.
							</p>
						)
					)}
					<input
						ref={lyricsFileRef}
						type="file"
						accept=".lrc,.txt,text/plain"
						hidden
						onChange={(e) => {
							const next = e.target.files?.[0];
							e.target.value = "";
							if (next) void loadLyricsFile(next);
						}}
					/>
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
					{isPending ? pendingLabel : track ? "Сохранить" : "Добавить"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
