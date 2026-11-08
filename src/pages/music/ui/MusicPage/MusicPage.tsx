import { ConfirmDialog, type ContextMenuAnchor } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "@/core/toast";
import {
	AUDIO_ACCEPT,
	formatBytes,
	formatTrackCount,
	isAudioFile,
	TRACK_SORT_LABEL,
	type TrackListFilter,
	type TrackSort,
	type TrackSummary,
	useMusicUsage,
	usePlaylists,
	useTrackMutations,
	useTracks,
} from "@/entities/music";
import {
	AddToPlaylistDialog,
	TrackActionsMenu,
	useToggleFavorite,
} from "@/features/music/track-actions";
import {
	TrackFormDialog,
	type TrackFormValues,
} from "@/features/music/track-form";
import {
	ImportPanel,
	uploadErrorMessage,
	useImportAudioFiles,
	useUploadTrackAudio,
} from "@/features/music/upload-audio";
import { fieldViolations, useDebouncedCallback } from "@/shared/lib";
import { useCurrentTrack, usePlayer } from "@/widgets/music-player";
import { TrackList } from "@/widgets/track-list";
import s from "./MusicPage.module.css";

const SORTS = Object.keys(TRACK_SORT_LABEL) as TrackSort[];
const HAS_LABEL = {
	file: "С файлом",
	link: "Только ссылкой",
	lyrics: "Со словами",
};
type HasFilter = keyof typeof HAS_LABEL;

/**
 * /music — все треки или «Нравится» (?favorite=1). Фильтры живут в адресе:
 * «назад» со страницы трека возвращает в тот же список. Файлы можно
 * бросить прямо на страницу — каждый станет треком.
 */
export function MusicPage() {
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const favorite = params.get("favorite") === "1";
	const q = params.get("q") ?? "";
	const artist = params.get("artist") ?? "";
	const album = params.get("album") ?? "";
	const hasParam = params.get("has");
	const has =
		hasParam && hasParam in HAS_LABEL ? (hasParam as HasFilter) : undefined;
	const sortParam = params.get("sort") as TrackSort | null;
	const sort = sortParam && SORTS.includes(sortParam) ? sortParam : "added";

	const filter: TrackListFilter = { q, artist, album, favorite, has, sort };
	const tracks = useTracks(filter);
	// исполнители и альбомы — из всей коллекции, а не из отфильтрованного
	const all = useTracks({ sort: "artist" });
	const playlists = usePlaylists();
	const usage = useMusicUsage();

	const [query, setQuery] = useState(q);
	const [creating, setCreating] = useState(false);
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [bulk, setBulk] = useState<"playlist" | "delete" | null>(null);
	const [menu, setMenu] = useState<{
		track: TrackSummary;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [dragOver, setDragOver] = useState(false);
	const filesInput = useRef<HTMLInputElement>(null);

	const { createTrack, deleteTrack } = useTrackMutations();
	const upload = useUploadTrackAudio();
	const importer = useImportAudioFiles();
	const current = useCurrentTrack();
	const playing = usePlayer((st) => st.playing);
	const toggleFavorite = useToggleFavorite((t) =>
		usePlayer.getState().refreshTrack(t),
	);

	function setParam(key: string, value: string | undefined) {
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev);
				if (value) next.set(key, value);
				else next.delete(key);
				// альбом без своего исполнителя не имеет смысла
				if (key === "artist") next.delete("album");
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
	// другой список — прежний выбор к нему не относится
	// biome-ignore lint/correctness/useExhaustiveDependencies: сброс по смене фильтра
	useEffect(() => setSelected(new Set()), [favorite, q, artist, album, has]);

	const artists = useMemo(() => {
		const map = new Map<string, Set<string>>();
		for (const t of all.data ?? []) {
			if (!t.artist) continue;
			const albums = map.get(t.artist) ?? new Set<string>();
			if (t.album) albums.add(t.album);
			map.set(t.artist, albums);
		}
		return map;
	}, [all.data]);
	const albums = artist ? [...(artists.get(artist) ?? [])] : [];

	const list = tracks.data ?? [];
	const source = favorite ? "Нравится" : artist || "Все треки";

	function play(track: TrackSummary) {
		const player = usePlayer.getState();
		if (!track.file) {
			const link = track.links[0];
			if (link) window.open(link.url, "_blank", "noopener,noreferrer");
			return;
		}
		if (current?.id === track.id) player.toggle();
		else player.playList(list, track.id, source);
	}

	function dropFiles(files: FileList | File[]) {
		const audio = [...files].filter(isAudioFile);
		if (audio.length === 0) {
			toast({ title: "Среди файлов нет аудио", variant: "error" });
			return;
		}
		void importer.start(audio);
	}

	async function submit(values: TrackFormValues) {
		setServerErrors({});
		let trackId: string;
		try {
			const track = await createTrack.mutateAsync({
				title: values.title,
				artist: values.artist,
				album: values.album,
				year: values.year,
				trackNo: values.trackNo,
				links: values.links,
				lyrics: values.lyrics,
				playlistIds: values.playlistIds,
				favorite,
			});
			trackId = track.id;
		} catch (err) {
			const fields = fieldViolations(err);
			setServerErrors(fields);
			if (Object.keys(fields).length === 0) {
				toast({ title: "Не удалось добавить трек", variant: "error" });
			}
			return;
		}
		if (values.file) {
			try {
				await upload.mutateAsync({
					trackId,
					file: values.file,
					info: values.fileInfo ?? undefined,
					takeCover: true,
				});
			} catch (err) {
				// трек уже есть — файл можно догрузить с его страницы
				toast({
					title: uploadErrorMessage(err),
					description:
						"Трек добавлен без файла — загрузите его на его странице.",
					variant: "error",
				});
			}
		}
		setCreating(false);
		navigate(`/music/tracks/${trackId}`);
	}

	async function deleteSelected() {
		const ids = [...selected];
		setBulk(null);
		let failed = 0;
		for (const id of ids) {
			usePlayer.getState().dropTrack(id);
			await deleteTrack.mutateAsync(id).catch(() => failed++);
		}
		setSelected(new Set());
		toast(
			failed
				? {
						title: `Не удалось удалить ${failed} из ${ids.length}`,
						variant: "error",
					}
				: { title: `Удалено треков: ${ids.length}`, variant: "success" },
		);
	}

	const filtered = Boolean(q || artist || has);
	const playable = list.filter((t) => t.file);
	const pending = createTrack.isPending || upload.isPending;

	return (
		// перетаскивание файлов на страницу дублирует кнопку «Загрузить файлы»
		// biome-ignore lint/a11y/noStaticElementInteractions: зона сброса файлов
		<section
			className={`${s.page} ${dragOver ? s.pageDrop : ""}`}
			onDragOver={(e) => {
				if (!e.dataTransfer.types.includes("Files")) return;
				e.preventDefault();
				setDragOver(true);
			}}
			onDragLeave={(e) => {
				if (!e.currentTarget.contains(e.relatedTarget as Node))
					setDragOver(false);
			}}
			onDrop={(e) => {
				if (!e.dataTransfer.files.length) return;
				e.preventDefault();
				setDragOver(false);
				dropFiles(e.dataTransfer.files);
			}}
		>
			<header className={s.header}>
				<div>
					<h1 className={s.title}>{favorite ? "Нравится" : "Музыка"}</h1>
					<p className={s.subtitle}>
						{favorite
							? "Треки, отмеченные сердечком."
							: "Своя музыка файлами и ссылки на то, что слушаете в сервисах."}
					</p>
				</div>
				<div className={s.headerActions}>
					<button
						type="button"
						className={s.btn}
						onClick={() => filesInput.current?.click()}
					>
						Загрузить файлы
					</button>
					<button
						type="button"
						className={`${s.btn} ${s.btnPrimary}`}
						onClick={() => setCreating(true)}
					>
						+ Добавить трек
					</button>
				</div>
			</header>

			<ImportPanel
				items={importer.items}
				running={importer.running}
				onClear={importer.clear}
			/>

			<div className={s.toolbar}>
				<input
					className={s.search}
					type="search"
					value={query}
					placeholder="Название, исполнитель или альбом"
					aria-label="Поиск по музыке"
					onChange={(e) => {
						setQuery(e.target.value);
						search.call(e.target.value);
					}}
				/>
				{artists.size > 0 && (
					<select
						className={s.select}
						value={artist}
						aria-label="Исполнитель"
						onChange={(e) => setParam("artist", e.target.value || undefined)}
					>
						<option value="">Все исполнители</option>
						{[...artists.keys()].map((a) => (
							<option key={a} value={a}>
								{a}
							</option>
						))}
					</select>
				)}
				{albums.length > 0 && (
					<select
						className={s.select}
						value={album}
						aria-label="Альбом"
						onChange={(e) => setParam("album", e.target.value || undefined)}
					>
						<option value="">Все альбомы</option>
						{albums.map((a) => (
							<option key={a} value={a}>
								{a}
							</option>
						))}
					</select>
				)}
				<select
					className={s.select}
					value={has ?? ""}
					aria-label="Что есть у трека"
					onChange={(e) => setParam("has", e.target.value || undefined)}
				>
					<option value="">Все треки</option>
					{(Object.keys(HAS_LABEL) as HasFilter[]).map((h) => (
						<option key={h} value={h}>
							{HAS_LABEL[h]}
						</option>
					))}
				</select>
				<select
					className={s.select}
					value={sort}
					aria-label="Сортировка"
					onChange={(e) =>
						setParam(
							"sort",
							e.target.value === "added" ? undefined : e.target.value,
						)
					}
				>
					{SORTS.map((value) => (
						<option key={value} value={value}>
							{TRACK_SORT_LABEL[value]}
						</option>
					))}
				</select>
			</div>

			{list.length > 0 && (
				<div className={s.listBar}>
					{selected.size > 0 ? (
						<>
							<span className={s.listInfo}>Выбрано: {selected.size}</span>
							<button
								type="button"
								className={s.btn}
								onClick={() => setBulk("playlist")}
							>
								В плейлист…
							</button>
							<button
								type="button"
								className={`${s.btn} ${s.btnDanger}`}
								onClick={() => setBulk("delete")}
							>
								Удалить
							</button>
							<button
								type="button"
								className={s.linkBtn}
								onClick={() => setSelected(new Set())}
							>
								Снять выбор
							</button>
						</>
					) : (
						<>
							<button
								type="button"
								className={`${s.btn} ${s.btnPrimary}`}
								disabled={playable.length === 0}
								onClick={() =>
									usePlayer.getState().playList(list, undefined, source)
								}
							>
								▶ Слушать
							</button>
							<span className={s.listInfo}>
								{formatTrackCount(list.length)}
							</span>
							<button
								type="button"
								className={s.linkBtn}
								onClick={() => setSelected(new Set(list.map((t) => t.id)))}
							>
								Выбрать все
							</button>
						</>
					)}
				</div>
			)}

			{tracks.isPending ? (
				<div className={s.empty}>Загрузка…</div>
			) : tracks.isError ? (
				<div className={s.empty}>Не удалось загрузить музыку</div>
			) : list.length === 0 ? (
				<div className={s.empty}>
					{filtered
						? "Ничего не нашлось."
						: favorite
							? "Отметьте треки сердечком — они появятся здесь."
							: "Музыки пока нет. Перетащите аудиофайлы на страницу или добавьте трек ссылкой."}
					{!filtered && !favorite && (
						<button
							type="button"
							className={s.linkBtn}
							onClick={() => filesInput.current?.click()}
						>
							Выбрать файлы
						</button>
					)}
				</div>
			) : (
				<TrackList
					tracks={list}
					currentId={current?.id ?? null}
					playing={playing}
					onPlay={play}
					onToggleFavorite={toggleFavorite}
					onMenu={(track, anchor) => setMenu({ track, anchor })}
					selected={selected}
					onToggleSelect={(id) =>
						setSelected((prev) => {
							const next = new Set(prev);
							if (next.has(id)) next.delete(id);
							else next.add(id);
							return next;
						})
					}
				/>
			)}

			{usage.data && usage.data.used > 0 && (
				<p className={s.usage}>
					Файлы музыки: {formatBytes(usage.data.used)} из{" "}
					{formatBytes(usage.data.limit)}
				</p>
			)}

			{dragOver && (
				<div className={s.dropHint} aria-hidden="true">
					Отпустите — каждый файл станет треком
				</div>
			)}

			<input
				ref={filesInput}
				type="file"
				accept={AUDIO_ACCEPT}
				multiple
				hidden
				onChange={(e) => {
					const files = e.target.files ? [...e.target.files] : [];
					e.target.value = "";
					if (files.length) dropFiles(files);
				}}
			/>

			<TrackFormDialog
				open={creating}
				track={null}
				playlists={playlists.data ?? []}
				isPending={pending}
				pendingLabel={
					upload.progress !== null
						? `Загружаем файл… ${Math.round(upload.progress * 100)}%`
						: undefined
				}
				serverErrors={serverErrors}
				onSubmit={submit}
				onClose={() => {
					setCreating(false);
					setServerErrors({});
				}}
			/>

			<TrackActionsMenu
				track={menu?.track ?? null}
				anchor={menu?.anchor ?? null}
				onClose={() => setMenu(null)}
				onDeleted={(id) => usePlayer.getState().dropTrack(id)}
			/>

			<AddToPlaylistDialog
				open={bulk === "playlist"}
				trackIds={[...selected]}
				onDone={() => setSelected(new Set())}
				onClose={() => setBulk(null)}
			/>

			<ConfirmDialog
				open={bulk === "delete"}
				title={`Удалить треки (${selected.size})?`}
				description="Треки удалятся вместе с файлами, словами и заметками и пропадут из всех плейлистов. Отменить это нельзя."
				onConfirm={deleteSelected}
				onCancel={() => setBulk(null)}
			/>
		</section>
	);
}
