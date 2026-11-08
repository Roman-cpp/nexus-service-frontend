import {
	anchorFromElement,
	type ContextMenuAnchor,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { Link } from "react-router";
import {
	formatDuration,
	TrackCover,
	type TrackSummary,
} from "@/entities/music";
import s from "./TrackList.module.css";

interface Props {
	tracks: TrackSummary[];
	/** что сейчас в плеере */
	currentId: string | null;
	playing: boolean;
	/** Двойной клик, Enter или кнопка на обложке: играть или открыть ссылку. */
	onPlay: (track: TrackSummary) => void;
	onToggleFavorite: (track: TrackSummary) => void;
	onMenu: (track: TrackSummary, anchor: ContextMenuAnchor) => void;
	selected?: Set<string>;
	onToggleSelect?: (id: string) => void;
	/** Плейлист: номер по порядку и перетаскивание строк. */
	onReorder?: (ids: string[]) => void;
}

/**
 * Таблица треков: обложка с кнопкой «играть», название и исполнитель,
 * альбом, длительность, значки «файл / ссылки / слова», «Нравится».
 * Треки без файла играть нечем — кнопка у них открывает первую ссылку.
 */
export function TrackList({
	tracks,
	currentId,
	playing,
	onPlay,
	onToggleFavorite,
	onMenu,
	selected,
	onToggleSelect,
	onReorder,
}: Props) {
	const [dragId, setDragId] = useState<string | null>(null);
	const [overId, setOverId] = useState<string | null>(null);

	function drop(targetId: string) {
		if (!onReorder || !dragId || dragId === targetId) return;
		const ids = tracks.map((t) => t.id).filter((id) => id !== dragId);
		const from = tracks.findIndex((t) => t.id === dragId);
		const to = tracks.findIndex((t) => t.id === targetId);
		// вниз — встаёт после цели, вверх — перед ней
		const at = ids.indexOf(targetId) + (from < to ? 1 : 0);
		ids.splice(at, 0, dragId);
		onReorder(ids);
	}

	function move(id: string, delta: number) {
		if (!onReorder) return;
		const ids = tracks.map((t) => t.id);
		const i = ids.indexOf(id);
		const j = i + delta;
		if (j < 0 || j >= ids.length) return;
		[ids[i], ids[j]] = [ids[j], ids[i]];
		onReorder(ids);
	}

	return (
		<ul className={s.list}>
			{tracks.map((track, index) => {
				const current = track.id === currentId;
				const playable = Boolean(track.file);
				const canAct = playable || track.links.length > 0;
				return (
					<li
						key={track.id}
						className={`${s.row} ${current ? s.current : ""} ${
							selected?.has(track.id) ? s.selected : ""
						} ${overId === track.id && dragId !== track.id ? s.dropTarget : ""} ${
							dragId === track.id ? s.dragging : ""
						}`}
						draggable={Boolean(onReorder)}
						onDragStart={(e) => {
							setDragId(track.id);
							e.dataTransfer.effectAllowed = "move";
						}}
						onDragOver={(e) => {
							if (!dragId) return;
							e.preventDefault();
							setOverId(track.id);
						}}
						onDragEnd={() => {
							setDragId(null);
							setOverId(null);
						}}
						onDrop={(e) => {
							e.preventDefault();
							drop(track.id);
							setDragId(null);
							setOverId(null);
						}}
						onDoubleClick={(e) => {
							if ((e.target as HTMLElement).closest("button,a,input")) return;
							if (canAct) onPlay(track);
						}}
					>
						{onToggleSelect && (
							<input
								type="checkbox"
								className={s.check}
								checked={selected?.has(track.id) ?? false}
								aria-label={`Выбрать «${track.title}»`}
								onChange={() => onToggleSelect(track.id)}
							/>
						)}
						{onReorder && (
							<span className={s.index} aria-hidden="true">
								{index + 1}
							</span>
						)}

						<button
							type="button"
							className={s.coverBtn}
							disabled={!canAct}
							aria-label={
								playable
									? current && playing
										? "Пауза"
										: `Играть «${track.title}»`
									: `Открыть «${track.title}» по ссылке`
							}
							onClick={() => onPlay(track)}
						>
							<TrackCover track={track} className={s.cover} />
							{canAct && (
								<span className={s.coverIcon} aria-hidden="true">
									<svg viewBox="0 0 16 16" aria-hidden="true">
										{!playable ? (
											<path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5" />
										) : current && playing ? (
											<path d="M5.5 4v8M10.5 4v8" />
										) : (
											<path d="M5 3.5l7 4.5-7 4.5z" className={s.fill} />
										)}
									</svg>
								</span>
							)}
							{current && playing && (
								<span className={s.eq} aria-hidden="true">
									<i />
									<i />
									<i />
								</span>
							)}
						</button>

						<div className={s.main}>
							<Link to={`/music/tracks/${track.id}`} className={s.title}>
								{track.title}
							</Link>
							<span className={s.artist}>{track.artist || "—"}</span>
						</div>

						<span className={s.album} title={track.album}>
							{track.album}
						</span>

						<span className={s.badges}>
							{!playable && track.links.length > 0 && (
								<span className={s.badge} title="Только ссылка">
									ссылка
								</span>
							)}
							{track.hasLyrics && (
								<span className={s.badge} title="Есть слова">
									слова
								</span>
							)}
						</span>

						<button
							type="button"
							className={`${s.heart} ${track.favorite ? s.heartOn : ""}`}
							aria-label={
								track.favorite ? "Убрать из «Нравится»" : "В «Нравится»"
							}
							aria-pressed={track.favorite}
							onClick={() => onToggleFavorite(track)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M8 13.5S2 10 2 5.8A3.2 3.2 0 018 4a3.2 3.2 0 016 1.8C14 10 8 13.5 8 13.5z" />
							</svg>
						</button>

						<span className={s.duration}>
							{formatDuration(track.durationMs)}
						</span>

						{onReorder && (
							<span className={s.moveBtns}>
								<button
									type="button"
									className={s.move}
									aria-label="Выше"
									disabled={index === 0}
									onClick={() => move(track.id, -1)}
								>
									↑
								</button>
								<button
									type="button"
									className={s.move}
									aria-label="Ниже"
									disabled={index === tracks.length - 1}
									onClick={() => move(track.id, 1)}
								>
									↓
								</button>
							</span>
						)}

						<button
							type="button"
							className={s.more}
							aria-label={`Действия с «${track.title}»`}
							onClick={(e) => onMenu(track, anchorFromElement(e.currentTarget))}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<circle cx="3.5" cy="8" r="1.2" />
								<circle cx="8" cy="8" r="1.2" />
								<circle cx="12.5" cy="8" r="1.2" />
							</svg>
						</button>
					</li>
				);
			})}
		</ul>
	);
}
