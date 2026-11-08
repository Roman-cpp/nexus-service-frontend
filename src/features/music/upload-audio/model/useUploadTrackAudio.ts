import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
	type Track,
	uploadTrackAudioApi,
	useStoreTrack,
	useTrackMutations,
} from "@/entities/music";
import { type AudioFileInfo, fitImage, readAudioFile } from "@/shared/lib";
import { checkAudioFile } from "./audioFile";

/** Обложка из тегов ужимается до этой ширины. */
export const COVER_WIDTH = 600;

export interface UploadAudioVars {
	trackId: string;
	file: File;
	/** теги, если их уже прочли (форма); иначе прочтутся здесь */
	info?: AudioFileInfo;
	/** Взять обложку из тегов — если своей у трека нет. */
	takeCover: boolean;
}

/**
 * Загрузка аудио трека: длительность берётся из тегов или <audio>, файл
 * уходит с прогрессом, а трек без обложки получает её из тегов. Обложка —
 * не повод провалить загрузку: не вышло — останется заглушка.
 */
export function useUploadTrackAudio() {
	const storeTrack = useStoreTrack();
	const { uploadCover } = useTrackMutations();
	const [progress, setProgress] = useState<number | null>(null);

	const mutation = useMutation({
		mutationFn: async ({ trackId, file, info, takeCover }: UploadAudioVars) => {
			checkAudioFile(file);
			setProgress(0);
			const meta = info ?? (await readAudioFile(file));
			let track: Track = await uploadTrackAudioApi(
				trackId,
				file,
				meta.durationMs,
				setProgress,
			);
			if (takeCover && !track.cover && meta.cover) {
				track = await coverFromTags(meta.cover)
					.then((cover) => uploadCover.mutateAsync({ id: trackId, cover }))
					.catch(() => track);
			}
			return track;
		},
		onSuccess: (track) => storeTrack(track, { files: true }),
		onSettled: () => setProgress(null),
	});

	return { ...mutation, progress };
}

export function coverFromTags(picture: Blob): Promise<Blob> {
	return fitImage(picture, COVER_WIDTH);
}
