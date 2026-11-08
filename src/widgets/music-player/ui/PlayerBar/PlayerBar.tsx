import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { axiosClientNexus } from "@/core/http-client";
import { toast } from "@/core/toast";
import {
	formatDuration,
	TrackCover,
	trackCoverUrl,
	trackFileUrl,
	useMarkPlayed,
	useTrack,
} from "@/entities/music";
import { isTypingTarget } from "../../lib/hotkeys";
import { bindAudio, useCurrentTrack, usePlayer } from "../../model/usePlayer";
import { LyricsView } from "../LyricsView";
import s from "./PlayerBar.module.css";

/** Прослушиванием считается 30 секунд или половина трека — что раньше. */
const PLAYED_AFTER = 30;
const SEEK_STEP = 5;

/**
 * Полоса плеера внизу раздела «Музыка» и сам <audio>. Монтируется в
 * раскладке /music/*: уход из раздела снимает её, и музыка
 * останавливается. Пока очередь пуста, полосы не видно, но <audio>
 * уже на месте.
 */
export function PlayerBar() {
	const audioRef = useRef<HTMLAudioElement>(null);
	const track = useCurrentTrack();
	const playing = usePlayer((st) => st.playing);
	const session = usePlayer((st) => st.session);
	const volume = usePlayer((st) => st.volume);
	const position = usePlayer((st) => st.position);
	const duration = usePlayer((st) => st.duration);
	const shuffle = usePlayer((st) => st.shuffle);
	const repeat = usePlayer((st) => st.repeat);
	const lyricsOpen = usePlayer((st) => st.lyricsOpen);
	const source = usePlayer((st) => st.source);
	const player = usePlayer.getState;
	const markPlayed = useMarkPlayed();
	// счётчик — один раз за проигрывание, а не за каждый timeupdate
	const counted = useRef(false);
	// после ошибки сети или истёкшей сессии — одна попытка продолжить с места
	const retried = useRef(false);

	const trackId = track?.id ?? null;
	const fileId = track?.file?.id ?? null;

	useEffect(() => {
		bindAudio(audioRef.current);
		return () => {
			bindAudio(null);
			usePlayer.getState().stop();
			if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
		};
	}, []);

	// новый трек (или тот же, нажатый снова) — новый src
	// biome-ignore lint/correctness/useExhaustiveDependencies: session — повод начать заново
	useEffect(() => {
		const audio = audioRef.current;
		if (!audio) return;
		counted.current = false;
		retried.current = false;
		if (!trackId || !fileId) {
			audio.removeAttribute("src");
			audio.load();
			return;
		}
		audio.src = trackFileUrl(trackId, fileId);
		if (usePlayer.getState().playing) void audio.play().catch(() => {});
	}, [trackId, fileId, session]);

	useEffect(() => {
		const audio = audioRef.current;
		if (!audio?.src) return;
		if (playing && audio.paused) {
			// автозапуск без жеста браузер может запретить — тогда пауза
			void audio.play().catch(() => usePlayer.getState().setPlaying(false));
		} else if (!playing && !audio.paused) {
			audio.pause();
		}
	}, [playing]);

	useEffect(() => {
		if (audioRef.current) audioRef.current.volume = volume;
	}, [volume]);

	useMediaSession(track);
	useHotkeys(trackId !== null);

	async function recover() {
		const audio = audioRef.current;
		if (!audio || !trackId || !fileId) return;
		if (retried.current) {
			toast({ title: "Не удалось проиграть трек", variant: "error" });
			player().next(true);
			return;
		}
		retried.current = true;
		const at = audio.currentTime;
		// <audio> сам сессию не обновит: любой запрос через axios обновит её
		// и вернёт куку, а потом файл берётся заново с того же места
		try {
			await axiosClientNexus.get("/music/usage");
		} catch {
			// без сессии всё равно не сыграть — ошибку покажет вторая попытка
		}
		audio.src = trackFileUrl(trackId, fileId);
		audio.currentTime = at;
		if (player().playing) void audio.play().catch(() => {});
	}

	const visible = track !== null;
	const max = duration || (track?.durationMs ?? 0) / 1000;

	return (
		<>
			{/* biome-ignore lint/a11y/useMediaCaption: музыка, а не видео — субтитры не нужны */}
			<audio
				ref={audioRef}
				preload="metadata"
				onTimeUpdate={(e) => {
					const a = e.currentTarget;
					const d = Number.isFinite(a.duration) ? a.duration : 0;
					player().setProgress(a.currentTime, d);
					if (
						!counted.current &&
						trackId &&
						(a.currentTime >= PLAYED_AFTER || (d > 0 && a.currentTime >= d / 2))
					) {
						counted.current = true;
						markPlayed.mutate(trackId);
					}
				}}
				onLoadedMetadata={(e) => {
					const a = e.currentTarget;
					player().setProgress(
						a.currentTime,
						Number.isFinite(a.duration) ? a.duration : 0,
					);
				}}
				onPlay={() => !player().playing && player().setPlaying(true)}
				onPause={(e) => {
					// пауза в конце трека — не пауза пользователя
					if (!e.currentTarget.ended && player().playing) {
						player().setPlaying(false);
					}
				}}
				onEnded={() => player().next(true)}
				onError={() => {
					if (audioRef.current?.getAttribute("src")) void recover();
				}}
			/>

			{visible && lyricsOpen && (
				<LyricsPanel
					trackId={track.id}
					onClose={() => player().setLyricsOpen(false)}
				/>
			)}

			{visible && (
				<section className={s.bar} aria-label="Плеер">
					<div className={s.now}>
						<TrackCover track={track} className={s.cover} />
						<div className={s.nowText}>
							<Link to={`/music/tracks/${track.id}`} className={s.title}>
								{track.title}
							</Link>
							<span className={s.artist}>{track.artist || source || " "}</span>
						</div>
					</div>

					<div className={s.center}>
						<div className={s.controls}>
							<IconButton
								label="Перемешивать"
								pressed={shuffle}
								onClick={() => player().toggleShuffle()}
								className={s.secondary}
							>
								<path d="M2 4.5h2.5c3 0 4 7 7 7H14M11.5 9.5l2.5 2-2.5 2M2 11.5h2.5c1.2 0 2-1.1 2.7-2.4M9.3 6.9C10 5.6 10.8 4.5 12 4.5h2M11.5 2.5l2.5 2-2.5 2" />
							</IconButton>
							<IconButton label="Предыдущий" onClick={() => player().prev()}>
								<path d="M4 3v10" />
								<path d="M13 3.5L6 8l7 4.5z" className={s.fill} />
							</IconButton>
							<button
								type="button"
								className={s.play}
								aria-label={playing ? "Пауза" : "Играть"}
								title={playing ? "Пауза (пробел)" : "Играть (пробел)"}
								onClick={() => player().toggle()}
							>
								<svg viewBox="0 0 16 16" aria-hidden="true">
									{playing ? (
										<path d="M5 3.5v9M11 3.5v9" />
									) : (
										<path d="M5 3l8 5-8 5z" className={s.fill} />
									)}
								</svg>
							</button>
							<IconButton label="Следующий" onClick={() => player().next()}>
								<path d="M12 3v10" />
								<path d="M3 3.5L10 8l-7 4.5z" className={s.fill} />
							</IconButton>
							<IconButton
								label={
									repeat === "one"
										? "Повторять трек"
										: repeat === "all"
											? "Повторять очередь"
											: "Без повтора"
								}
								pressed={repeat !== "off"}
								onClick={() => player().cycleRepeat()}
								className={s.secondary}
							>
								<path d="M3 7.5V6a1.5 1.5 0 011.5-1.5H12M10 2.5l2 2-2 2M13 8.5V10a1.5 1.5 0 01-1.5 1.5H4M6 13.5l-2-2 2-2" />
								{repeat === "one" && (
									<text x="8" y="9.6" className={s.repeatOne}>
										1
									</text>
								)}
							</IconButton>
						</div>
						<div className={s.timeline}>
							<span className={s.time}>{formatDuration(position * 1000)}</span>
							<input
								type="range"
								className={s.range}
								min={0}
								max={max || 1}
								step={0.1}
								value={Math.min(position, max || 1)}
								aria-label="Позиция в треке"
								aria-valuetext={formatDuration(position * 1000)}
								style={rangeFill(position, max)}
								onChange={(e) => player().seek(Number(e.target.value))}
							/>
							<span className={s.time}>{formatDuration(max * 1000)}</span>
						</div>
					</div>

					<div className={s.side}>
						<IconButton
							label="Слова"
							pressed={lyricsOpen}
							onClick={() => player().setLyricsOpen(!lyricsOpen)}
						>
							<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" />
							<path d="M5 6h6M5 8h4" />
						</IconButton>
						<IconButton
							label={volume === 0 ? "Включить звук" : "Выключить звук"}
							onClick={() => player().setVolume(volume === 0 ? 0.8 : 0)}
							className={s.volumeIcon}
						>
							<path d="M2.5 6h2.5l3.5-3v10L5 10H2.5z" className={s.fill} />
							{volume > 0 ? (
								<path d="M11 5.5a3.5 3.5 0 010 5M12.8 3.8a6 6 0 010 8.4" />
							) : (
								<path d="M11 6l3 4M14 6l-3 4" />
							)}
						</IconButton>
						<input
							type="range"
							className={`${s.range} ${s.volume}`}
							min={0}
							max={1}
							step={0.01}
							value={volume}
							aria-label="Громкость"
							style={rangeFill(volume, 1)}
							onChange={(e) => player().setVolume(Number(e.target.value))}
						/>
					</div>
				</section>
			)}
		</>
	);
}

function IconButton({
	label,
	pressed,
	onClick,
	className,
	children,
}: {
	label: string;
	pressed?: boolean;
	onClick: () => void;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			className={`${s.icon} ${pressed ? s.iconOn : ""} ${className ?? ""}`}
			aria-label={label}
			aria-pressed={pressed}
			title={label}
			onClick={onClick}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				{children}
			</svg>
		</button>
	);
}

/** Закрашенная часть ползунка — через переменную, без псевдоэлементов. */
function rangeFill(value: number, max: number): React.CSSProperties {
	const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
	return { "--fill": `${pct}%` } as React.CSSProperties;
}

/** Слова текущего трека над плеером: синхронные, если в них LRC. */
function LyricsPanel({
	trackId,
	onClose,
}: {
	trackId: string;
	onClose: () => void;
}) {
	const track = useTrack(trackId);
	return (
		<aside className={s.lyrics} aria-label="Слова">
			<header className={s.lyricsHeader}>
				<span className={s.lyricsTitle}>{track.data?.title ?? "Слова"}</span>
				<button
					type="button"
					className={s.icon}
					aria-label="Закрыть слова"
					onClick={onClose}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M4 4l8 8M12 4l-8 8" />
					</svg>
				</button>
			</header>
			{track.isPending ? (
				<p className={s.lyricsEmpty}>Загрузка…</p>
			) : track.data?.lyrics ? (
				<LyricsView
					trackId={trackId}
					lyrics={track.data.lyrics}
					className={s.lyricsBody}
				/>
			) : (
				<p className={s.lyricsEmpty}>
					У этого трека нет слов.{" "}
					<Link to={`/music/tracks/${trackId}`}>Добавить</Link>
				</p>
			)}
		</aside>
	);
}

/**
 * Экран блокировки и гарнитура: название, обложка, кнопки. Работает, пока
 * вкладка с разделом открыта.
 */
function useMediaSession(track: ReturnType<typeof useCurrentTrack>) {
	const position = usePlayer((st) => st.position);
	const duration = usePlayer((st) => st.duration);
	const playing = usePlayer((st) => st.playing);

	useEffect(() => {
		if (!("mediaSession" in navigator)) return;
		const ms = navigator.mediaSession;
		if (!track) {
			ms.metadata = null;
			return;
		}
		ms.metadata = new MediaMetadata({
			title: track.title,
			artist: track.artist,
			album: track.album,
			artwork: track.cover
				? [
						{
							src: new URL(
								trackCoverUrl(track.id, track.cover.id),
								location.href,
							).href,
						},
					]
				: [],
		});
		const p = usePlayer.getState;
		const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
			["play", () => p().setPlaying(true)],
			["pause", () => p().setPlaying(false)],
			["previoustrack", () => p().prev()],
			["nexttrack", () => p().next()],
			["seekto", (d) => d.seekTime !== undefined && p().seek(d.seekTime)],
			["seekbackward", () => p().seek(p().position - SEEK_STEP)],
			["seekforward", () => p().seek(p().position + SEEK_STEP)],
		];
		for (const [action, handler] of handlers) {
			try {
				ms.setActionHandler(action, handler);
			} catch {
				// браузер не знает действия — без него
			}
		}
		return () => {
			for (const [action] of handlers) {
				try {
					ms.setActionHandler(action, null);
				} catch {}
			}
		};
	}, [track]);

	useEffect(() => {
		if (!("mediaSession" in navigator)) return;
		navigator.mediaSession.playbackState = playing ? "playing" : "paused";
	}, [playing]);

	useEffect(() => {
		if (!("mediaSession" in navigator) || !duration) return;
		try {
			navigator.mediaSession.setPositionState({
				duration,
				position: Math.min(position, duration),
				playbackRate: 1,
			});
		} catch {}
	}, [position, duration]);
}

/** Пробел — пауза, ←/→ — ±5 с, Shift+←/→ — трек. */
function useHotkeys(active: boolean) {
	useEffect(() => {
		if (!active) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) {
				return;
			}
			// открытое модальное окно — клавиши его
			if (document.querySelector("[role=dialog][aria-modal=true]")) return;
			const p = usePlayer.getState();
			if (e.code === "Space") {
				// пробел на кнопке нажал бы её — плеер важнее
				e.preventDefault();
				p.toggle();
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				if (e.shiftKey) p.prev();
				else p.seek(p.position - SEEK_STEP);
			} else if (e.key === "ArrowRight") {
				e.preventDefault();
				if (e.shiftKey) p.next();
				else p.seek(p.position + SEEK_STEP);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [active]);
}
