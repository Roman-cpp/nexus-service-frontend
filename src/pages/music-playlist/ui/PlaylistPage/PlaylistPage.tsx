import {
	anchorFromElement,
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { isAxiosError } from "axios";
import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "@/core/toast";
import {
	AUDIO_ACCEPT,
	formatTotalDuration,
	formatTrackCount,
	isAudioFile,
	PlaylistCover,
	type PlaylistDetail,
	type TrackSummary,
	usePlaylist,
	usePlaylistMutations,
} from "@/entities/music";
import { PlaylistFormDialog } from "@/features/music/playlist-form";
import {
	TrackActionsMenu,
	useToggleFavorite,
} from "@/features/music/track-actions";
import {
	ImportPanel,
	useImportAudioFiles,
} from "@/features/music/upload-audio";
import { useCurrentTrack, usePlayer } from "@/widgets/music-player";
import { TrackList } from "@/widgets/track-list";
import s from "./PlaylistPage.module.css";

export function PlaylistPage() {
	const { id = "" } = useParams();
	const playlist = usePlaylist(id);

	if (playlist.isPending) return <div className={s.empty}>Загрузка…</div>;
	if (playlist.isError) {
		return (
			<div className={s.empty}>
				{isAxiosError(playlist.error) && playlist.error.response?.status === 404
					? "Плейлист не найден — возможно, его удалили."
					: "Не удалось загрузить плейлист"}{" "}
				<Link to="/music">Ко всем трекам</Link>
			</div>
		);
	}
	return <PlaylistView playlist={playlist.data} />;
}

function PlaylistView({ playlist }: { playlist: PlaylistDetail }) {
	const navigate = useNavigate();
	const { reorder, deletePlaylist } = usePlaylistMutations();
	const importer = useImportAudioFiles(playlist.id);
	const current = useCurrentTrack();
	const playing = usePlayer((st) => st.playing);
	const toggleFavorite = useToggleFavorite((t) =>
		usePlayer.getState().refreshTrack(t),
	);
	const [menu, setMenu] = useState<ContextMenuAnchor | null>(null);
	const [rowMenu, setRowMenu] = useState<{
		track: TrackSummary;
		anchor: ContextMenuAnchor;
	} | null>(null);
	const [editing, setEditing] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const filesInput = useRef<HTMLInputElement>(null);

	const items = playlist.items;
	const playable = items.filter((t) => t.file);

	function playAll(shuffle: boolean) {
		const player = usePlayer.getState();
		if (player.shuffle !== shuffle) player.toggleShuffle();
		player.playList(items, undefined, playlist.name);
	}

	function play(track: TrackSummary) {
		const player = usePlayer.getState();
		if (!track.file) {
			const link = track.links[0];
			if (link) window.open(link.url, "_blank", "noopener,noreferrer");
			return;
		}
		if (current?.id === track.id) player.toggle();
		else player.playList(items, track.id, playlist.name);
	}

	function addFiles(files: File[]) {
		const audio = files.filter(isAudioFile);
		if (audio.length === 0) {
			toast({ title: "Среди файлов нет аудио", variant: "error" });
			return;
		}
		void importer.start(audio);
	}

	return (
		<section className={s.page}>
			<header className={s.header}>
				<PlaylistCover playlist={playlist} className={s.cover} />
				<div className={s.info}>
					<span className={s.kicker}>Плейлист</span>
					<h1 className={s.title}>{playlist.name}</h1>
					{playlist.description && (
						<p className={s.description}>{playlist.description}</p>
					)}
					<p className={s.meta}>
						{formatTrackCount(playlist.tracks)}
						{playlist.durationMs > 0 &&
							` · ${formatTotalDuration(playlist.durationMs)}`}
					</p>
					<div className={s.actions}>
						<button
							type="button"
							className={`${s.btn} ${s.btnPrimary}`}
							disabled={playable.length === 0}
							onClick={() => playAll(false)}
						>
							▶ Слушать
						</button>
						<button
							type="button"
							className={s.btn}
							disabled={playable.length < 2}
							onClick={() => playAll(true)}
						>
							Вперемешку
						</button>
						<button
							type="button"
							className={s.btn}
							onClick={() => filesInput.current?.click()}
						>
							Загрузить файлы
						</button>
						<button
							type="button"
							className={s.more}
							aria-label="Действия с плейлистом"
							onClick={(e) => setMenu(anchorFromElement(e.currentTarget))}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<circle cx="3.5" cy="8" r="1.2" />
								<circle cx="8" cy="8" r="1.2" />
								<circle cx="12.5" cy="8" r="1.2" />
							</svg>
						</button>
					</div>
				</div>
			</header>

			<ImportPanel
				items={importer.items}
				running={importer.running}
				onClear={importer.clear}
			/>

			{items.length === 0 ? (
				<div className={s.empty}>
					В плейлисте пока пусто. Загрузите сюда файлы или добавьте треки из{" "}
					<Link to="/music">общего списка</Link> через меню «…» → «В плейлист».
				</div>
			) : (
				<>
					<p className={s.hint}>Порядок — перетаскиванием строк.</p>
					<TrackList
						tracks={items}
						currentId={current?.id ?? null}
						playing={playing}
						onPlay={play}
						onToggleFavorite={toggleFavorite}
						onMenu={(track, anchor) => setRowMenu({ track, anchor })}
						onReorder={(trackIds) =>
							reorder.mutate(
								{ id: playlist.id, trackIds },
								{
									onError: () =>
										toast({
											title: "Порядок не сохранился — плейлист изменился",
											variant: "error",
										}),
								},
							)
						}
					/>
				</>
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
					if (files.length) addFiles(files);
				}}
			/>

			<ContextMenu.Root
				open={menu !== null}
				anchor={menu}
				onOpenChange={(open) => !open && setMenu(null)}
				label={playlist.name}
			>
				<ContextMenu.Item onSelect={() => setEditing(true)}>
					Изменить
				</ContextMenu.Item>
				<ContextMenu.Item danger onSelect={() => setConfirmDelete(true)}>
					Удалить плейлист
				</ContextMenu.Item>
			</ContextMenu.Root>

			<TrackActionsMenu
				track={rowMenu?.track ?? null}
				anchor={rowMenu?.anchor ?? null}
				onClose={() => setRowMenu(null)}
				playlistId={playlist.id}
				onDeleted={(tid) => usePlayer.getState().dropTrack(tid)}
			/>

			<PlaylistFormDialog
				open={editing}
				playlist={playlist}
				onDone={() => setEditing(false)}
				onClose={() => setEditing(false)}
			/>

			<ConfirmDialog
				open={confirmDelete}
				title="Удалить плейлист?"
				description={`«${playlist.name}» пропадёт, а треки останутся в музыке.`}
				onConfirm={() => {
					setConfirmDelete(false);
					deletePlaylist.mutate(playlist.id, {
						onSuccess: () => {
							toast({ title: "Плейлист удалён", variant: "success" });
							navigate("/music", { replace: true });
						},
						onError: () =>
							toast({ title: "Не удалось удалить плейлист", variant: "error" }),
					});
				}}
				onCancel={() => setConfirmDelete(false)}
			/>
		</section>
	);
}
