import { useEffect, useMemo, useRef } from "react";
import {
	activeLineIndex,
	lyricsPlainText,
	parseLyrics,
} from "@/entities/music";
import { usePlayer } from "../../model/usePlayer";
import s from "./LyricsView.module.css";

interface Props {
	trackId: string;
	lyrics: string;
	className?: string;
}

/** Ручная прокрутка на столько отключает слежение за строкой. */
const MANUAL_SCROLL_PAUSE = 3000;

/**
 * Слова трека. LRC, пока этот трек играет в плеере, — синхронно: текущая
 * строка подсвечена, прокрутка идёт за ней, клик по строке перематывает.
 * Иначе — просто текст (у LRC — без таймкодов).
 */
export function LyricsView({ trackId, lyrics, className }: Props) {
	const parsed = useMemo(() => parseLyrics(lyrics), [lyrics]);
	const isCurrent = usePlayer(
		(st) => st.cursor >= 0 && st.queue[st.order[st.cursor]]?.id === trackId,
	);
	const position = usePlayer((st) => (isCurrent ? st.position : -1));
	const boxRef = useRef<HTMLDivElement>(null);
	const manualUntil = useRef(0);

	const synced = parsed.synced && isCurrent;
	const active = synced ? activeLineIndex(parsed.lines, position * 1000) : -1;

	useEffect(() => {
		const box = boxRef.current;
		if (!box || active < 0 || Date.now() < manualUntil.current) return;
		const line = box.querySelector<HTMLElement>(`[data-line="${active}"]`);
		if (!line) return;
		// scrollIntoView прокрутил бы и страницу — двигаем только свой блок
		box.scrollTo({
			top: line.offsetTop - box.clientHeight / 2 + line.clientHeight / 2,
			behavior: "smooth",
		});
	}, [active]);

	if (!synced) {
		return (
			<div className={`${s.box} ${className ?? ""}`}>
				<p className={s.plain} lang="ru">
					{lyricsPlainText(parsed)}
				</p>
				{parsed.synced && (
					<p className={s.hint}>
						Слова синхронные — включите трек, и строки пойдут в такт.
					</p>
				)}
			</div>
		);
	}

	return (
		<div
			ref={boxRef}
			className={`${s.box} ${s.syncedBox} ${className ?? ""}`}
			onWheel={() => {
				manualUntil.current = Date.now() + MANUAL_SCROLL_PAUSE;
			}}
			onTouchMove={() => {
				manualUntil.current = Date.now() + MANUAL_SCROLL_PAUSE;
			}}
		>
			<ol className={s.lines}>
				{parsed.lines.map((line, i) => (
					// строки с одним временем бывают — индекс делает ключ уникальным
					// biome-ignore lint/suspicious/noArrayIndexKey: список не переставляется
					<li key={`${line.time}-${i}`}>
						<button
							type="button"
							data-line={i}
							className={`${s.line} ${i === active ? s.active : ""} ${
								i < active ? s.past : ""
							}`}
							aria-current={i === active ? "true" : undefined}
							onClick={() => {
								manualUntil.current = 0;
								usePlayer.getState().seek(line.time / 1000);
							}}
						>
							{line.text || "♪"}
						</button>
					</li>
				))}
			</ol>
		</div>
	);
}
