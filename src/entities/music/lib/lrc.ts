/** Строка синхронных слов: с какой миллисекунды она звучит. */
export interface LyricLine {
	time: number;
	text: string;
}

export type ParsedLyrics =
	| { synced: true; lines: LyricLine[] }
	| { synced: false; text: string };

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/y;
const META = /^\[([a-z#]+):(.*)\]$/i;

/**
 * Разбирает слова: LRC, если таймкод есть хотя бы у половины непустых
 * строк, иначе — простой текст как есть. Поддерживаются [offset:±мс],
 * несколько таймкодов на строке и метатеги ([ar:], [ti:]…) — последние
 * просто пропускаются.
 */
export function parseLyrics(raw: string): ParsedLyrics {
	let offset = 0;
	let content = 0;
	let stamped = 0;
	const lines: LyricLine[] = [];

	for (const rawLine of raw.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line) continue;

		const meta = META.exec(line);
		if (meta) {
			if (meta[1].toLowerCase() === "offset") {
				offset = Number.parseInt(meta[2], 10) || 0;
			}
			continue;
		}

		content++;
		const times: number[] = [];
		STAMP.lastIndex = 0;
		let m = STAMP.exec(line);
		let end = 0;
		while (m) {
			const frac = m[3] ?? "0";
			// .5 — полсекунды, .05 — пять сотых, .005 — пять тысячных
			const ms = Number(frac.padEnd(3, "0"));
			times.push(Number(m[1]) * 60_000 + Number(m[2]) * 1000 + ms);
			end = STAMP.lastIndex;
			m = STAMP.exec(line);
		}
		if (times.length === 0) continue;
		stamped++;
		const text = line.slice(end).trim();
		for (const t of times) lines.push({ time: t, text });
	}

	if (content === 0 || stamped * 2 < content) {
		return { synced: false, text: raw.trim() };
	}
	// положительный offset — слова раньше: время строки уменьшается
	for (const l of lines) l.time = Math.max(0, l.time - offset);
	lines.sort((a, b) => a.time - b.time);
	return { synced: true, lines };
}

/** Текст LRC без таймкодов — для трека, который нечем проиграть. */
export function lyricsPlainText(parsed: ParsedLyrics): string {
	return parsed.synced
		? parsed.lines.map((l) => l.text).join("\n")
		: parsed.text;
}

/** Индекс строки, которая звучит в момент ms; -1 — до первой. */
export function activeLineIndex(lines: LyricLine[], ms: number): number {
	let lo = 0;
	let hi = lines.length - 1;
	let found = -1;
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		if (lines[mid].time <= ms) {
			found = mid;
			lo = mid + 1;
		} else {
			hi = mid - 1;
		}
	}
	return found;
}

/** «[01:23.45]» — для редактора таймкодов. */
export function formatStamp(ms: number): string {
	const total = Math.max(0, Math.round(ms / 10));
	const m = String(Math.floor(total / 6000)).padStart(2, "0");
	const sec = String(Math.floor((total % 6000) / 100)).padStart(2, "0");
	const cs = String(total % 100).padStart(2, "0");
	return `[${m}:${sec}.${cs}]`;
}
