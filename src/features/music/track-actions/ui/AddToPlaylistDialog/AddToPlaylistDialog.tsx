import { Dialog } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { toast } from "@/core/toast";
import {
	PLAYLIST_COLOR_VALUE,
	PLAYLIST_NAME_MAX,
	usePlaylistMutations,
	usePlaylists,
} from "@/entities/music";
import s from "./AddToPlaylistDialog.module.css";

interface Props {
	open: boolean;
	trackIds: string[];
	onDone?: () => void;
	onClose: () => void;
}

/**
 * Выбранные треки — в плейлист: в конец, уже стоящие пропускаются. Здесь
 * же можно завести новый плейлист и сразу сложить треки в него.
 */
export function AddToPlaylistDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <Body {...rest} />;
}

function Body({ trackIds, onDone, onClose }: Omit<Props, "open">) {
	const playlists = usePlaylists();
	const { addTracks, createPlaylist } = usePlaylistMutations();
	const [name, setName] = useState("");
	const pending = addTracks.isPending || createPlaylist.isPending;
	const count = trackIds.length;

	function addTo(id: string, title: string) {
		addTracks.mutate(
			{ id, trackIds },
			{
				onSuccess: () => {
					toast({
						title:
							count === 1
								? `Добавлено в «${title}»`
								: `${count} треков — в «${title}»`,
						variant: "success",
					});
					onDone?.();
					onClose();
				},
				onError: () =>
					toast({ title: "Не удалось добавить в плейлист", variant: "error" }),
			},
		);
	}

	function createAndAdd() {
		const trimmed = name.trim();
		if (!trimmed || trimmed.length > PLAYLIST_NAME_MAX || pending) return;
		createPlaylist.mutate(
			{ name: trimmed },
			{
				onSuccess: (p) => addTo(p.id, p.name),
				onError: () =>
					toast({
						title: "Не удалось создать плейлист — возможно, такой уже есть",
						variant: "error",
					}),
			},
		);
	}

	return (
		<Dialog.Root open onOpenChange={() => !pending && onClose()} width={420}>
			<Dialog.Header>
				<Dialog.Title>В плейлист</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>
			<Dialog.Body className={s.body}>
				{playlists.isPending ? (
					<p className={s.empty}>Загрузка…</p>
				) : (playlists.data ?? []).length === 0 ? (
					<p className={s.empty}>Плейлистов пока нет — создайте первый.</p>
				) : (
					<ul className={s.list}>
						{(playlists.data ?? []).map((p) => (
							<li key={p.id}>
								<button
									type="button"
									className={s.item}
									disabled={pending}
									onClick={() => addTo(p.id, p.name)}
								>
									<span
										className={s.dot}
										style={{ background: PLAYLIST_COLOR_VALUE[p.color] }}
										aria-hidden="true"
									/>
									<span className={s.name}>{p.name}</span>
									<span className={s.count}>{p.tracks}</span>
								</button>
							</li>
						))}
					</ul>
				)}
				<form
					className={s.create}
					onSubmit={(e) => {
						e.preventDefault();
						createAndAdd();
					}}
				>
					<input
						className={s.input}
						value={name}
						maxLength={PLAYLIST_NAME_MAX}
						placeholder="Новый плейлист"
						aria-label="Название нового плейлиста"
						onChange={(e) => setName(e.target.value)}
					/>
					<button
						type="submit"
						className={s.createBtn}
						disabled={!name.trim() || pending}
					>
						Создать и добавить
					</button>
				</form>
			</Dialog.Body>
		</Dialog.Root>
	);
}
