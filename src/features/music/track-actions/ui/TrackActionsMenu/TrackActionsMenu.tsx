import {
	ConfirmDialog,
	ContextMenu,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	linkLabel,
	type TrackSummary,
	trackFileUrl,
	usePlaylistMutations,
	useTrackMutations,
} from "@/entities/music";
import { AddToPlaylistDialog } from "../AddToPlaylistDialog";

interface Props {
	track: TrackSummary | null;
	anchor: ContextMenuAnchor | null;
	onClose: () => void;
	/** Меню открыто из плейлиста — есть пункт «Убрать из плейлиста». */
	playlistId?: string;
	/** Трек удалён — например, чтобы убрать его из очереди плеера. */
	onDeleted?: (id: string) => void;
}

/**
 * Меню строки трека: открыть, ссылки, в плейлист, скачать, удалить.
 * Окна, которые открываются из меню, живут здесь же: меню закрывается до
 * их показа.
 */
export function TrackActionsMenu({
	track,
	anchor,
	onClose,
	playlistId,
	onDeleted,
}: Props) {
	const navigate = useNavigate();
	const { deleteTrack } = useTrackMutations();
	const { removeTrack } = usePlaylistMutations();
	// окна переживают закрытие меню — трек для них запоминается отдельно
	const [target, setTarget] = useState<TrackSummary | null>(null);
	const [dialog, setDialog] = useState<"playlist" | "delete" | null>(null);

	function open(kind: "playlist" | "delete") {
		setTarget(track);
		setDialog(kind);
	}

	return (
		<>
			<ContextMenu.Root
				open={track !== null && anchor !== null}
				anchor={anchor}
				onOpenChange={(o) => !o && onClose()}
				label={track?.title}
			>
				{track && (
					<>
						<ContextMenu.Item
							onSelect={() => navigate(`/music/tracks/${track.id}`)}
						>
							Открыть трек
						</ContextMenu.Item>
						{track.links.map((link) => (
							<ContextMenu.Item
								key={link.url}
								onSelect={() =>
									window.open(link.url, "_blank", "noopener,noreferrer")
								}
							>
								Слушать: {linkLabel(link)}
							</ContextMenu.Item>
						))}
						<ContextMenu.Item onSelect={() => open("playlist")}>
							В плейлист…
						</ContextMenu.Item>
						{playlistId && (
							<ContextMenu.Item
								onSelect={() =>
									removeTrack.mutate(
										{ id: playlistId, trackId: track.id },
										{
											onError: () =>
												toast({
													title: "Не удалось убрать из плейлиста",
													variant: "error",
												}),
										},
									)
								}
							>
								Убрать из плейлиста
							</ContextMenu.Item>
						)}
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
						<ContextMenu.Item danger onSelect={() => open("delete")}>
							Удалить трек
						</ContextMenu.Item>
					</>
				)}
			</ContextMenu.Root>

			<AddToPlaylistDialog
				open={dialog === "playlist" && target !== null}
				trackIds={target ? [target.id] : []}
				onClose={() => setDialog(null)}
			/>

			<ConfirmDialog
				open={dialog === "delete" && target !== null}
				title="Удалить трек?"
				description={`«${target?.title ?? ""}» будет удалён${
					target?.file ? " вместе с файлом," : ""
				} словами и заметкой и пропадёт из всех плейлистов. Отменить это нельзя.`}
				onConfirm={() => {
					const t = target;
					setDialog(null);
					if (!t) return;
					onDeleted?.(t.id);
					deleteTrack.mutate(t.id, {
						onSuccess: () =>
							toast({ title: "Трек удалён", variant: "success" }),
						onError: () =>
							toast({ title: "Не удалось удалить трек", variant: "error" }),
					});
				}}
				onCancel={() => setDialog(null)}
			/>
		</>
	);
}
