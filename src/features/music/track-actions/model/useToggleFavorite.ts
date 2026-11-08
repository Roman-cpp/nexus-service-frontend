import { toast } from "@/core/toast";
import { type TrackSummary, useTrackMutations } from "@/entities/music";

/** «Нравится» — одним нажатием, ошибка — тостом. */
export function useToggleFavorite(onChanged?: (track: TrackSummary) => void) {
	const { updateTrack } = useTrackMutations();
	return (track: Pick<TrackSummary, "id" | "favorite">) =>
		updateTrack.mutate(
			{ id: track.id, dto: { favorite: !track.favorite } },
			{
				onSuccess: (t) => onChanged?.(t),
				onError: () =>
					toast({ title: "Не удалось сохранить", variant: "error" }),
			},
		);
}
