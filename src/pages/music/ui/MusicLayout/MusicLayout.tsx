import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { PLAYLIST_COLOR_VALUE, usePlaylists } from "@/entities/music";
import { PlaylistFormDialog } from "@/features/music/playlist-form";
import { PlayerBar } from "@/widgets/music-player";
import s from "./MusicLayout.module.css";

/**
 * Раскладка раздела «Музыка»: слева — все треки, «Нравится» и плейлисты,
 * справа — страница, внизу — плеер. Плеер живёт здесь, поэтому переходы
 * внутри раздела музыку не прерывают, а уход из раздела — останавливает.
 */
export function MusicLayout() {
	const playlists = usePlaylists();
	const navigate = useNavigate();
	const location = useLocation();
	const [creating, setCreating] = useState(false);
	const list = playlists.data ?? [];

	const favorite = new URLSearchParams(location.search).get("favorite") === "1";
	const current =
		location.pathname === "/music"
			? favorite
				? "/music?favorite=1"
				: "/music"
			: location.pathname.startsWith("/music/playlists/")
				? location.pathname
				: "";

	return (
		<div className={s.layout}>
			<aside className={s.aside} aria-label="Музыка">
				<nav className={s.nav}>
					<NavLink
						to="/music"
						end
						className={() =>
							`${s.link} ${current === "/music" ? s.linkActive : ""}`
						}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M6 12V3.5l7-1.5V10.5" />
							<circle cx="4.5" cy="12" r="1.8" />
							<circle cx="11.5" cy="10.5" r="1.8" />
						</svg>
						Все треки
					</NavLink>
					<NavLink
						to="/music?favorite=1"
						className={() =>
							`${s.link} ${current === "/music?favorite=1" ? s.linkActive : ""}`
						}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M8 13.5S2 10 2 5.8A3.2 3.2 0 018 4a3.2 3.2 0 016 1.8C14 10 8 13.5 8 13.5z" />
						</svg>
						Нравится
					</NavLink>
				</nav>

				<div className={s.groupHeader}>
					<span>Плейлисты</span>
					<button
						type="button"
						className={s.add}
						aria-label="Новый плейлист"
						title="Новый плейлист"
						onClick={() => setCreating(true)}
					>
						+
					</button>
				</div>
				{list.length === 0 && !playlists.isPending && (
					<button
						type="button"
						className={s.emptyBtn}
						onClick={() => setCreating(true)}
					>
						Создать первый плейлист
					</button>
				)}
				<nav className={s.nav}>
					{list.map((p) => (
						<NavLink
							key={p.id}
							to={`/music/playlists/${p.id}`}
							className={({ isActive }) =>
								`${s.link} ${isActive ? s.linkActive : ""}`
							}
						>
							<span
								className={s.dot}
								style={{ background: PLAYLIST_COLOR_VALUE[p.color] }}
								aria-hidden="true"
							/>
							<span className={s.linkText}>{p.name}</span>
							<span className={s.count}>{p.tracks}</span>
						</NavLink>
					))}
				</nav>

				{/* на телефоне вместо колонки — выпадающий список */}
				<select
					className={s.select}
					value={current}
					aria-label="Раздел музыки"
					onChange={(e) => {
						if (e.target.value === "new") setCreating(true);
						else navigate(e.target.value);
					}}
				>
					<option value="/music">Все треки</option>
					<option value="/music?favorite=1">Нравится</option>
					{list.map((p) => (
						<option key={p.id} value={`/music/playlists/${p.id}`}>
							{p.name} · {p.tracks}
						</option>
					))}
					{current === "" && <option value="">Трек</option>}
					<option value="new">+ Новый плейлист</option>
				</select>
			</aside>

			<div className={s.main}>
				<Outlet />
				<PlayerBar />
			</div>

			<PlaylistFormDialog
				open={creating}
				playlist={null}
				onDone={(id) => {
					setCreating(false);
					navigate(`/music/playlists/${id}`);
				}}
				onClose={() => setCreating(false)}
			/>
		</div>
	);
}
