import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	AUDIO_ACCEPT,
	formatBytes,
	formatDuration,
	linkLabel,
	PLAYLIST_COLOR_VALUE,
	parseLyrics,
	TRACK_LYRICS_MAX,
	TRACK_NOTE_MAX,
	type Track,
	TrackCover,
	trackFileUrl,
	type UpdateTrackDTO,
	usePlaylists,
	useTrack,
	useTrackMutations,
} from "@/entities/music";
import {
	AddToPlaylistDialog,
	useToggleFavorite,
} from "@/features/music/track-actions";
import {
	TrackFormDialog,
	type TrackFormValues,
} from "@/features/music/track-form";
import {
	uploadErrorMessage,
	useUploadTrackAudio,
} from "@/features/music/upload-audio";
import {
	canPlayAudio,
	fieldViolations,
	fitImage,
	readAudioFile,
	useDebouncedCallback,
} from "@/shared/lib";
import { LyricsView, useCurrentTrack, usePlayer } from "@/widgets/music-player";
import s from "./TrackPage.module.css";

/** Пауза в наборе, после которой заметка сохраняется. */
const NOTE_AUTOSAVE_DELAY = 800;
/** Своя обложка ужимается до этой ширины — как обложка из тегов. */
const COVER_WIDTH = 600;

const FORMAT_LABEL: Record<string, string> = {
	"audio/mpeg": "MP3",
	"audio/mp4": "M4A",
	"audio/aac": "AAC",
	"audio/ogg": "OGG",
	"audio/flac": "FLAC",
	"audio/wav": "WAV",
	"audio/webm": "WebM",
};

export function TrackPage() {
	const { id = "" } = useParams();
	const track = useTrack(id);

	return (
		<div className={s.page}>
			<Link to="/music" className={s.back}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M10 3.5L5.5 8l4.5 4.5" />
				</svg>
				Музыка
			</Link>

			{track.isPending && <div className={s.emptyState}>Загрузка…</div>}
			{track.isError && (
				<div className={s.emptyState}>
					{isAxiosError(track.error) && track.error.response?.status === 404
						? "Трек не найден — возможно, его удалили."
						: "Не удалось загрузить трек"}
				</div>
			)}
			{/* key: другой трек — свежие черновики слов и заметки */}
			{track.data && <TrackView key={track.data.id} track={track.data} />}
		</div>
	);
}

function TrackView({ track }: { track: Track }) {
	const navigate = useNavigate();
	const playlists = usePlaylists();
	const { updateTrack, deleteTrack, deleteAudio, uploadCover, deleteCover } =
		useTrackMutations();
	const upload = useUploadTrackAudio();
	const current = useCurrentTrack();
	const playing = usePlayer((st) => st.playing);
	const toggleFavorite = useToggleFavorite();

	const [editOpen, setEditOpen] = useState(false);
	const [editErrors, setEditErrors] = useState<Record<string, string>>({});
	const [menu, setMenu] = useState<ContextMenuAnchor | null>(null);
	const [confirm, setConfirm] = useState<"track" | "audio" | null>(null);
	const [addOpen, setAddOpen] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	const audioInput = useRef<HTMLInputElement>(null);
	const coverInput = useRef<HTMLInputElement>(null);

	// плеер держит копию трека: обложка, «Нравится», файл — свежие и там
	useEffect(() => usePlayer.getState().refreshTrack(track), [track]);

	const isCurrent = current?.id === track.id;
	const trackPlaylists = (playlists.data ?? []).filter((p) =>
		track.playlistIds.includes(p.id),
	);
	const unplayable = track.file && !canPlayAudio(track.file.contentType);

	function play() {
		const player = usePlayer.getState();
		if (isCurrent) player.toggle();
		else player.playList([track], track.id, track.artist || track.title);
	}

	function handleEdit(values: TrackFormValues) {
		setEditErrors({});
		updateTrack.mutate(
			{
				id: track.id,
				dto: {
					title: values.title,
					artist: values.artist,
					album: values.album,
					year: values.year,
					trackNo: values.trackNo,
					links: values.links,
					lyrics: values.lyrics,
					playlistIds: values.playlistIds,
				},
			},
			{
				onSuccess: () => setEditOpen(false),
				onError: (err) => {
					const fields = fieldViolations(err);
					setEditErrors(fields);
					if (Object.keys(fields).length === 0) {
						toast({ title: "Не удалось сохранить", variant: "error" });
					}
				},
			},
		);
	}

	async function uploadAudio(file: File) {
		const info = await readAudioFile(file);
		upload.mutate(
			{ trackId: track.id, file, info, takeCover: !track.cover },
			{
				onSuccess: (t) => {
					toast({ title: "Файл загружен", variant: "success" });
					// слов не было, а в тегах они есть — подставим
					if (!t.lyrics && info.lyrics) {
						updateTrack.mutate({ id: t.id, dto: { lyrics: info.lyrics } });
					}
				},
				onError: (err) =>
					toast({ title: uploadErrorMessage(err), variant: "error" }),
			},
		);
	}

	async function setCoverFromFile(file: File) {
		try {
			const cover = await fitImage(file, COVER_WIDTH);
			uploadCover.mutate(
				{ id: track.id, cover },
				{
					onError: (err) =>
						toast({
							title: fieldViolations(err).file ?? "Не удалось сменить обложку",
							variant: "error",
						}),
				},
			);
		} catch {
			toast({ title: "Это не картинка", variant: "error" });
		}
	}

	return (
		<>
			<section className={s.card}>
				<div className={s.coverCol}>
					<TrackCover track={track} className={s.cover} />
				</div>

				<div className={s.info}>
					<div className={s.titleRow}>
						<div className={s.titleBlock}>
							<h1 className={s.title}>{track.title}</h1>
							{(track.artist || track.album) && (
								<p className={s.byline}>
									{track.artist && (
										<Link
											to={`/music?artist=${encodeURIComponent(track.artist)}&sort=artist`}
										>
											{track.artist}
										</Link>
									)}
									{track.artist && track.album && " — "}
									{track.album &&
										(track.artist ? (
											<Link
												to={`/music?artist=${encodeURIComponent(track.artist)}&album=${encodeURIComponent(track.album)}&sort=artist`}
											>
												{track.album}
											</Link>
										) : (
											track.album
										))}
								</p>
							)}
						</div>
						<button
							type="button"
							className={`${s.heart} ${track.favorite ? s.heartOn : ""}`}
							aria-label={
								track.favorite ? "Убрать из «Нравится»" : "В «Нравится»"
							}
							aria-pressed={track.favorite}
							onClick={() => toggleFavorite(track)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M8 13.5S2 10 2 5.8A3.2 3.2 0 018 4a3.2 3.2 0 016 1.8C14 10 8 13.5 8 13.5z" />
							</svg>
						</button>
						<button
							type="button"
							className={s.more}
							aria-label="Действия с треком"
							onClick={(e) => setMenu(anchorFromElement(e.currentTarget))}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<circle cx="3.5" cy="8" r="1.2" />
								<circle cx="8" cy="8" r="1.2" />
								<circle cx="12.5" cy="8" r="1.2" />
							</svg>
						</button>
					</div>

					<div className={s.actions}>
						{track.file && (
							<button type="button" className={s.primary} onClick={play}>
								{isCurrent && playing ? "❚❚ Пауза" : "▶ Слушать"}
							</button>
						)}
						{track.links.map((link, i) => (
							<a
								key={link.url}
								href={link.url}
								target="_blank"
								rel="noopener noreferrer"
								className={!track.file && i === 0 ? s.primary : s.btn}
							>
								{linkLabel(link)} ↗
							</a>
						))}
						<button
							type="button"
							className={s.btn}
							onClick={() => {
								setEditErrors({});
								setEditOpen(true);
							}}
						>
							Изменить
						</button>
					</div>

					{unplayable && (
						<p className={s.warning}>
							Этот браузер не умеет играть{" "}
							{FORMAT_LABEL[track.file?.contentType ?? ""] ?? "этот формат"} —
							файл можно скачать или открыть в другом браузере.
						</p>
					)}

					<dl className={s.facts}>
						{track.durationMs !== null && (
							<>
								<dt>Длительность</dt>
								<dd>{formatDuration(track.durationMs)}</dd>
							</>
						)}
						{track.year !== null && (
							<>
								<dt>Год</dt>
								<dd>{track.year}</dd>
							</>
						)}
						{track.trackNo !== null && (
							<>
								<dt>Номер</dt>
								<dd>{track.trackNo}</dd>
							</>
						)}
						{track.file && (
							<>
								<dt>Файл</dt>
								<dd>
									{FORMAT_LABEL[track.file.contentType] ??
										track.file.contentType}{" "}
									· {formatBytes(track.file.size)}
								</dd>
							</>
						)}
						{track.playCount > 0 && (
							<>
								<dt>Прослушано</dt>
								<dd>{track.playCount} раз</dd>
							</>
						)}
						<dt>Плейлисты</dt>
						<dd className={s.playlists}>
							{trackPlaylists.map((p) => (
								<Link
									key={p.id}
									to={`/music/playlists/${p.id}`}
									className={s.playlist}
								>
									<span
										className={s.dot}
										style={{ background: PLAYLIST_COLOR_VALUE[p.color] }}
										aria-hidden="true"
									/>
									{p.name}
								</Link>
							))}
							<button
								type="button"
								className={s.addPlaylist}
								onClick={() => setAddOpen(true)}
							>
								+ В плейлист
							</button>
						</dd>
					</dl>
				</div>
			</section>

			{upload.isPending && (
				<section className={s.uploading} aria-live="polite">
					Загружаем файл…{" "}
					{upload.progress !== null && `${Math.round(upload.progress * 100)}%`}
					<span className={s.bar} aria-hidden="true">
						<span
							className={s.barFill}
							style={{ width: `${(upload.progress ?? 0) * 100}%` }}
						/>
					</span>
				</section>
			)}

			{!track.file && !upload.isPending && (
				<button
					type="button"
					className={`${s.drop} ${dragOver ? s.dropOver : ""}`}
					onClick={() => audioInput.current?.click()}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver(true);
					}}
					onDragLeave={() => setDragOver(false)}
					onDrop={(e) => {
						e.preventDefault();
						setDragOver(false);
						const file = e.dataTransfer.files[0];
						if (file) void uploadAudio(file);
					}}
				>
					<strong>Загрузить аудиофайл</strong>
					<span>
						Перетащите файл сюда — трек можно будет слушать прямо в Nexus
					</span>
				</button>
			)}

			<LyricsEditor track={track} />

			<NoteEditor trackId={track.id} initial={track.note} />

			<input
				ref={audioInput}
				type="file"
				accept={AUDIO_ACCEPT}
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) void uploadAudio(file);
				}}
			/>
			<input
				ref={coverInput}
				type="file"
				accept="image/*"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = "";
					if (file) void setCoverFromFile(file);
				}}
			/>

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu}
				onOpenChange={(open) => !open && setMenu(null)}
				label={track.title}
			>
				<ContextMenu.Item onSelect={() => audioInput.current?.click()}>
					{track.file ? "Заменить файл" : "Загрузить файл"}
				</ContextMenu.Item>
				{track.file && (
					<ContextMenu.Item
						onSelect={() =>
							window.open(
								trackFileUrl(track.id, track.file?.id ?? "", true),
								"_self",
							)
						}
					>
						Скачать
					</ContextMenu.Item>
				)}
				<ContextMenu.Item onSelect={() => coverInput.current?.click()}>
					{track.cover ? "Сменить обложку" : "Загрузить обложку"}
				</ContextMenu.Item>
				{track.cover && (
					<ContextMenu.Item
						onSelect={() =>
							deleteCover.mutate(track.id, {
								onError: () =>
									toast({
										title: "Не удалось убрать обложку",
										variant: "error",
									}),
							})
						}
					>
						Убрать обложку
					</ContextMenu.Item>
				)}
				{track.file && (
					<ContextMenu.Item danger onSelect={() => setConfirm("audio")}>
						Удалить файл
					</ContextMenu.Item>
				)}
				<ContextMenu.Item danger onSelect={() => setConfirm("track")}>
					Удалить трек
				</ContextMenu.Item>
			</ContextMenu.Root>

			<TrackFormDialog
				open={editOpen}
				track={track}
				playlists={playlists.data ?? []}
				isPending={updateTrack.isPending}
				serverErrors={editErrors}
				onSubmit={handleEdit}
				onClose={() => setEditOpen(false)}
			/>

			<AddToPlaylistDialog
				open={addOpen}
				trackIds={[track.id]}
				onClose={() => setAddOpen(false)}
			/>

			<ConfirmDialog
				open={confirm === "track"}
				title="Удалить трек?"
				description={`«${track.title}» будет удалён${
					track.file ? " вместе с файлом," : ""
				} словами и заметкой и пропадёт из всех плейлистов. Отменить это нельзя.`}
				onConfirm={() => {
					setConfirm(null);
					usePlayer.getState().dropTrack(track.id);
					deleteTrack.mutate(track.id, {
						onSuccess: () => {
							toast({ title: "Трек удалён", variant: "success" });
							navigate("/music", { replace: true });
						},
						onError: () =>
							toast({ title: "Не удалось удалить трек", variant: "error" }),
					});
				}}
				onCancel={() => setConfirm(null)}
			/>
			<ConfirmDialog
				open={confirm === "audio"}
				title="Удалить файл?"
				description="Трек останется со ссылками, словами и заметкой, но слушать его здесь будет нельзя."
				onConfirm={() => {
					setConfirm(null);
					usePlayer.getState().dropTrack(track.id);
					deleteAudio.mutate(track.id, {
						onError: () =>
							toast({ title: "Не удалось удалить файл", variant: "error" }),
					});
				}}
				onCancel={() => setConfirm(null)}
			/>
		</>
	);
}

/**
 * Слова: просмотр (синхронный, пока трек играет) и правка по кнопке.
 * Правка — явным «Сохранить», а не автосейвом: вставленный LRC проверяют
 * глазами, прежде чем он заменит прежний.
 */
function LyricsEditor({ track }: { track: Track }) {
	const { updateTrack } = useTrackMutations();
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(track.lyrics);
	const fileRef = useRef<HTMLInputElement>(null);

	const tooLong = draft.trim().length > TRACK_LYRICS_MAX;
	const synced = track.lyrics !== "" && parseLyrics(track.lyrics).synced;

	function save(lyrics: string) {
		updateTrack.mutate(
			{ id: track.id, dto: { lyrics } satisfies UpdateTrackDTO },
			{
				onSuccess: () => setEditing(false),
				onError: () =>
					toast({ title: "Не удалось сохранить слова", variant: "error" }),
			},
		);
	}

	return (
		<section className={s.lyricsCard}>
			<div className={s.cardHeader}>
				<span className={s.cardTitle}>
					Слова
					{synced && !editing && <span className={s.syncBadge}>LRC</span>}
				</span>
				{editing ? (
					<span className={s.cardActions}>
						<button
							type="button"
							className={s.textBtn}
							onClick={() => fileRef.current?.click()}
						>
							Из файла
						</button>
						<button
							type="button"
							className={s.textBtn}
							onClick={() => {
								setDraft(track.lyrics);
								setEditing(false);
							}}
						>
							Отмена
						</button>
						<button
							type="button"
							className={s.saveBtn}
							disabled={tooLong || updateTrack.isPending}
							onClick={() => save(draft.trim())}
						>
							Сохранить
						</button>
					</span>
				) : (
					<button
						type="button"
						className={s.textBtn}
						onClick={() => {
							setDraft(track.lyrics);
							setEditing(true);
						}}
					>
						{track.lyrics ? "Изменить" : "Добавить слова"}
					</button>
				)}
			</div>

			{editing ? (
				<>
					<textarea
						className={s.lyricsInput}
						value={draft}
						// biome-ignore lint/a11y/noAutofocus: поле открыли кнопкой «Изменить»
						autoFocus
						placeholder={
							"Текст песни. С таймкодами LRC — строки пойдут в такт:\n[00:12.30]Первая строка\n[00:15.80]Вторая строка"
						}
						onChange={(e) => setDraft(e.target.value)}
					/>
					{tooLong && (
						<p className={s.error}>Не длиннее {TRACK_LYRICS_MAX} символов</p>
					)}
					<input
						ref={fileRef}
						type="file"
						accept=".lrc,.txt,text/plain"
						hidden
						onChange={async (e) => {
							const file = e.target.files?.[0];
							e.target.value = "";
							if (file && file.size < 512 * 1024)
								setDraft((await file.text()).trim());
						}}
					/>
				</>
			) : track.lyrics ? (
				<LyricsView
					trackId={track.id}
					lyrics={track.lyrics}
					className={s.lyrics}
				/>
			) : (
				<p className={s.muted}>
					Слов пока нет. Вставьте текст или LRC с таймкодами — тогда при
					проигрывании строки будут подсвечиваться в такт.
				</p>
			)}
		</section>
	);
}

type SaveState = "idle" | "pending" | "saved" | "error";

/**
 * Заметка с автосохранением: аккорды, история, мысли. Черновик живёт здесь,
 * а не в кеше запроса: ответ сервера не должен перетирать то, что
 * пользователь успел допечатать за время запроса.
 */
function NoteEditor({
	trackId,
	initial,
}: {
	trackId: string;
	initial: string;
}) {
	const { updateTrack } = useTrackMutations();
	const [draft, setDraft] = useState(initial);
	const [saveState, setSaveState] = useState<SaveState>("idle");

	const autosave = useDebouncedCallback((note: string) => {
		setSaveState("pending");
		updateTrack.mutate(
			{ id: trackId, dto: { note } },
			{
				onSuccess: () => setSaveState("saved"),
				onError: () => {
					setSaveState("error");
					toast({ title: "Не удалось сохранить заметку", variant: "error" });
				},
			},
		);
	}, NOTE_AUTOSAVE_DELAY);

	// ушли со страницы посреди паузы — дописываем, а не теряем набранное
	const { flush } = autosave;
	useEffect(() => flush, [flush]);

	const tooLong = draft.trim().length > TRACK_NOTE_MAX;

	return (
		<section className={s.noteCard}>
			<div className={s.cardHeader}>
				<span className={s.cardTitle}>Заметка</span>
				<span className={s.saveState} aria-live="polite">
					{tooLong && `Не длиннее ${TRACK_NOTE_MAX} символов`}
					{!tooLong && saveState === "pending" && "Сохраняется…"}
					{!tooLong && saveState === "saved" && "Сохранено"}
					{!tooLong && saveState === "error" && "Не сохранено"}
				</span>
			</div>
			<MarkdownEditor
				value={draft}
				onChange={(next) => {
					setDraft(next);
					if (next.trim().length <= TRACK_NOTE_MAX) autosave.call(next);
					else autosave.cancel();
				}}
				placeholder="Аккорды, история песни, мысли — в Markdown"
				height={240}
			/>
		</section>
	);
}
