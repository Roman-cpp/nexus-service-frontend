import { create } from "zustand";
import type { TrackSummary } from "@/entities/music";
import {
	loadPlayerPrefs,
	type RepeatMode,
	savePlayerPrefs,
} from "./playerPrefs";

/*
 * Плеер раздела «Музыка». Состояние — здесь, а сам <audio> — в PlayerBar,
 * который живёт в раскладке /music/*: уход из раздела снимает раскладку,
 * и плеер останавливается (ТЗ §1.2). Управлять звуком store может только
 * через привязанный элемент — bindAudio.
 */

type PlayerState = {
	/** очередь: только треки с файлом, в исходном порядке */
	queue: TrackSummary[];
	/** порядок проигрывания — индексы queue; при перемешивании свой */
	order: number[];
	/** место в order; -1 — ничего не выбрано */
	cursor: number;
	/** откуда очередь: «Все треки», имя плейлиста… */
	source: string;
	playing: boolean;
	/** секунды */
	position: number;
	duration: number;
	volume: number;
	shuffle: boolean;
	repeat: RepeatMode;
	lyricsOpen: boolean;
	/** растёт с каждым playList: тот же трек, нажатый снова, играет сначала */
	session: number;
};

type PlayerActions = {
	/** Играть список с трека startId (по умолчанию — с первого). */
	playList: (tracks: TrackSummary[], startId?: string, source?: string) => void;
	toggle: () => void;
	setPlaying: (playing: boolean) => void;
	/** Следующий; auto — трек доиграл сам (учитывается «повтор одного»). */
	next: (auto?: boolean) => void;
	prev: () => void;
	seek: (seconds: number) => void;
	setVolume: (volume: number) => void;
	toggleShuffle: () => void;
	cycleRepeat: () => void;
	setLyricsOpen: (open: boolean) => void;
	/** Свежие данные трека (обложка, «Нравится») — без смены очереди. */
	refreshTrack: (track: TrackSummary) => void;
	/** Убрать трек из очереди — его удалили или у него больше нет файла. */
	dropTrack: (id: string) => void;
	setProgress: (position: number, duration: number) => void;
	stop: () => void;
};

export type PlayerStore = PlayerState & PlayerActions;

const prefs = loadPlayerPrefs();

const empty = {
	queue: [] as TrackSummary[],
	order: [] as number[],
	cursor: -1,
	source: "",
	playing: false,
	position: 0,
	duration: 0,
	session: 0,
};

let audioEl: HTMLAudioElement | null = null;

/** PlayerBar привязывает свой <audio>; null — при размонтировании. */
export function bindAudio(el: HTMLAudioElement | null) {
	audioEl = el;
}

/** «Назад» в первые секунды — предыдущий трек, дальше — к началу текущего. */
const RESTART_AFTER = 3;

export const usePlayer = create<PlayerStore>((set, get) => {
	const persist = () => {
		const { volume, shuffle, repeat } = get();
		savePlayerPrefs({ volume, shuffle, repeat });
	};

	return {
		...empty,
		volume: prefs.volume,
		shuffle: prefs.shuffle,
		repeat: prefs.repeat,
		lyricsOpen: false,

		playList: (tracks, startId, source = "") => {
			const queue = tracks.filter((t) => t.file);
			if (queue.length === 0) return;
			const start = Math.max(
				0,
				startId ? queue.findIndex((t) => t.id === startId) : 0,
			);
			const order = makeOrder(queue.length, start, get().shuffle);
			set({
				queue,
				order,
				cursor: order.indexOf(start),
				source,
				playing: true,
				position: 0,
				session: get().session + 1,
			});
		},

		toggle: () => {
			if (get().cursor < 0) return;
			set({ playing: !get().playing });
		},

		setPlaying: (playing) => set({ playing }),

		next: (auto = false) => {
			const { cursor, order, repeat } = get();
			if (cursor < 0) return;
			if (auto && repeat === "one") {
				get().seek(0);
				set({ playing: true });
				return;
			}
			if (cursor + 1 < order.length) {
				set({ cursor: cursor + 1, position: 0, playing: true });
			} else if (repeat !== "off") {
				set({ cursor: 0, position: 0, playing: true });
			} else if (auto) {
				// очередь кончилась — остаёмся на последнем, на паузе
				set({ playing: false });
			}
		},

		prev: () => {
			const { cursor, order, repeat } = get();
			if (cursor < 0) return;
			if ((audioEl?.currentTime ?? 0) > RESTART_AFTER || order.length === 1) {
				get().seek(0);
				return;
			}
			if (cursor > 0) set({ cursor: cursor - 1, position: 0 });
			else if (repeat === "all") set({ cursor: order.length - 1, position: 0 });
			else get().seek(0);
		},

		seek: (seconds) => {
			if (!audioEl) return;
			const d = Number.isFinite(audioEl.duration) ? audioEl.duration : seconds;
			audioEl.currentTime = Math.max(0, Math.min(seconds, d));
			set({ position: audioEl.currentTime });
		},

		setVolume: (volume) => {
			set({ volume: Math.max(0, Math.min(1, volume)) });
			persist();
		},

		toggleShuffle: () => {
			const { shuffle, queue, order, cursor } = get();
			const current = cursor >= 0 ? order[cursor] : 0;
			const nextShuffle = !shuffle;
			// текущий трек остаётся играть: новый порядок начинается с него
			const nextOrder = queue.length
				? makeOrder(queue.length, current, nextShuffle)
				: [];
			set({
				shuffle: nextShuffle,
				order: nextOrder,
				cursor: queue.length ? nextOrder.indexOf(current) : -1,
			});
			persist();
		},

		cycleRepeat: () => {
			const repeat = get().repeat;
			set({
				repeat: repeat === "off" ? "all" : repeat === "all" ? "one" : "off",
			});
			persist();
		},

		setLyricsOpen: (lyricsOpen) => set({ lyricsOpen }),

		refreshTrack: (track) => {
			const queue = get().queue;
			const i = queue.findIndex((t) => t.id === track.id);
			if (i < 0) return;
			if (!track.file) {
				get().dropTrack(track.id);
				return;
			}
			const next = queue.slice();
			next[i] = track;
			set({ queue: next });
		},

		dropTrack: (id) => {
			const { queue, order, cursor } = get();
			const qi = queue.findIndex((t) => t.id === id);
			if (qi < 0) return;
			const queueNext = queue.filter((_, i) => i !== qi);
			if (queueNext.length === 0) {
				set({ ...empty, session: get().session + 1 });
				return;
			}
			const wasCurrent = order[cursor] === qi;
			const orderNext = order
				.filter((i) => i !== qi)
				.map((i) => (i > qi ? i - 1 : i));
			const removedBefore = order.indexOf(qi) < cursor;
			let cursorNext = removedBefore ? cursor - 1 : cursor;
			if (cursorNext >= orderNext.length) cursorNext = orderNext.length - 1;
			set({
				queue: queueNext,
				order: orderNext,
				cursor: cursorNext,
				...(wasCurrent ? { position: 0, playing: false } : {}),
			});
		},

		setProgress: (position, duration) => set({ position, duration }),

		stop: () => set({ ...empty, session: get().session + 1 }),
	};
});

/** Текущий трек или null. */
export function useCurrentTrack(): TrackSummary | null {
	return usePlayer((s) =>
		s.cursor >= 0 ? (s.queue[s.order[s.cursor]] ?? null) : null,
	);
}

/**
 * Порядок проигрывания: подряд с start или перемешанный, но с start
 * первым — нажатый трек играет сразу.
 */
function makeOrder(length: number, start: number, shuffle: boolean): number[] {
	const all = Array.from({ length }, (_, i) => i);
	if (!shuffle) return all;
	const rest = all.filter((i) => i !== start);
	for (let i = rest.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[rest[i], rest[j]] = [rest[j], rest[i]];
	}
	return [start, ...rest];
}
