import { useRef, useState } from "react";
import {
	type Track,
	titleFromFileName,
	uploadTrackAudioApi,
	useStoreTrack,
	useTrackMutations,
} from "@/entities/music";
import { readAudioFile } from "@/shared/lib";
import {
	AudioFileError,
	checkAudioFile,
	uploadErrorMessage,
} from "./audioFile";
import { coverFromTags } from "./useUploadTrackAudio";

export interface ImportItem {
	key: string;
	name: string;
	status: "queued" | "uploading" | "done" | "error";
	/** 0–1 во время загрузки */
	progress: number;
	error?: string;
	trackId?: string;
}

/**
 * Массовая загрузка: каждый файл — новый трек с полями из тегов. Файлы
 * идут по одному: десяток параллельных загрузок по 50 МБ забьёт канал, и
 * все они закончатся одновременно поздно. Трек, у которого не загрузился
 * файл, удаляется — пустая карточка с именем файла никому не нужна.
 */
export function useImportAudioFiles(playlistId?: string) {
	const { createTrack, uploadCover, deleteTrack } = useTrackMutations();
	const storeTrack = useStoreTrack();
	const [items, setItems] = useState<ImportItem[]>([]);
	const [running, setRunning] = useState(false);
	const queue = useRef<{ key: string; file: File }[]>([]);
	const runningRef = useRef(false);

	const patch = (key: string, next: Partial<ImportItem>) =>
		setItems((list) =>
			list.map((it) => (it.key === key ? { ...it, ...next } : it)),
		);

	async function importOne(key: string, file: File) {
		patch(key, { status: "uploading", progress: 0 });
		let track: Track | null = null;
		try {
			checkAudioFile(file);
			const info = await readAudioFile(file);
			track = await createTrack.mutateAsync({
				title: info.title || titleFromFileName(file.name),
				artist: info.artist,
				album: info.album,
				year: info.year,
				trackNo: info.trackNo,
				durationMs: info.durationMs,
				lyrics: info.lyrics,
				playlistIds: playlistId ? [playlistId] : [],
			});
			const id = track.id;
			track = await uploadTrackAudioApi(id, file, info.durationMs, (p) =>
				patch(key, { progress: p }),
			);
			if (info.cover) {
				track = await coverFromTags(info.cover)
					.then((cover) => uploadCover.mutateAsync({ id, cover }))
					.catch(() => track as Track);
			}
			storeTrack(track, { files: true });
			patch(key, { status: "done", progress: 1, trackId: id });
		} catch (err) {
			if (track && !(err instanceof AudioFileError)) {
				deleteTrack.mutate(track.id);
			}
			patch(key, { status: "error", error: uploadErrorMessage(err) });
		}
	}

	async function start(files: File[]) {
		const added = files.map((file, i) => ({
			key: `${Date.now()}-${i}-${file.name}`,
			file,
		}));
		setItems((list) => [
			...list.filter((it) => it.status !== "done"),
			...added.map(({ key, file }) => ({
				key,
				name: file.name,
				status: "queued" as const,
				progress: 0,
			})),
		]);
		queue.current.push(...added);
		// файлы, брошенные посреди загрузки, встают в ту же очередь
		if (runningRef.current) return;
		runningRef.current = true;
		setRunning(true);
		for (let next = queue.current.shift(); next; next = queue.current.shift()) {
			await importOne(next.key, next.file);
		}
		runningRef.current = false;
		setRunning(false);
	}

	return {
		items,
		running,
		start,
		/** Убрать из списка законченные — загруженные и с ошибкой. */
		clear: () =>
			setItems((list) =>
				list.filter(
					(it) => it.status === "uploading" || it.status === "queued",
				),
			),
	};
}
