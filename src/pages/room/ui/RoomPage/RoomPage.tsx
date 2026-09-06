import "@livekit/components-styles";
import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { selectIsAuth, selectUser, useSessionStore } from "@/core/auth";
import {
	closeRoomApi,
	getRoomErrorCode,
	guestJoinRoomApi,
	type JoinResult,
	joinRoomApi,
	useRoomQuery,
} from "@/entities/voice-room";
import { CallView } from "../CallView";
import s from "./RoomPage.module.css";

const ROOM_ERROR_MESSAGES: Record<string, string> = {
	ROOM_FULL: "Комната заполнена — свободных мест нет.",
	ROOM_CLOSED: "Комната закрыта, повторный вход невозможен.",
	ROOM_NOT_FOUND: "Комната не найдена.",
};

function DoorGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 2.5h6a1 1 0 011 1V13a1 1 0 01-1 1H4z" />
			<circle cx="8.5" cy="8" r="0.6" />
		</svg>
	);
}

/**
 * Комната по ссылке-приглашению (docs/tz-voice-rooms.md, 6.2/6.3). Живёт вне
 * Layout и без authLoader, как shared-note: сюда приходит гость, у которого
 * аккаунта может не быть вовсе (docs/tz-voice-rooms.md, 3.1).
 */
export function RoomPage() {
	const { id = "" } = useParams();
	const { room, isLoading, isError } = useRoomQuery(id);
	const isAuth = useSessionStore(selectIsAuth);
	const user = useSessionStore(selectUser);

	const [displayName, setDisplayName] = useState("");
	const [isJoining, setIsJoining] = useState(false);
	const [joinError, setJoinError] = useState<string | null>(null);
	const [session, setSession] = useState<JoinResult | null>(null);
	const [isClosing, setIsClosing] = useState(false);
	const [left, setLeft] = useState(false);
	// LiveKitRoom эмитит onDisconnected и на обычный выход, и на неудачное
	// подключение (room.connect() шлёт handleDisconnect в обоих случаях) —
	// без этого флага ошибка подключения выглядела бы как "вы вышли из комнаты".
	const connectFailedRef = useRef(false);

	useEffect(() => {
		if (isAuth && user && !displayName) {
			setDisplayName(`${user.firstName} ${user.lastName}`.trim());
		}
	}, [isAuth, user, displayName]);

	useEffect(() => {
		if (room) document.title = room.name;
	}, [room]);

	const handleJoin = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!displayName.trim()) return;

		setIsJoining(true);
		setJoinError(null);
		try {
			const result = isAuth
				? await joinRoomApi(id, displayName.trim())
				: await guestJoinRoomApi(id, displayName.trim());
			setSession(result);
			setLeft(false);
		} catch (err) {
			const code = getRoomErrorCode(err);
			setJoinError(
				(code && ROOM_ERROR_MESSAGES[code]) ?? "Не удалось войти в комнату",
			);
		} finally {
			setIsJoining(false);
		}
	};

	const handleClose = async () => {
		setIsClosing(true);
		try {
			await closeRoomApi(id);
		} finally {
			setIsClosing(false);
			setSession(null);
			setLeft(true);
		}
	};

	if (isLoading) {
		return (
			<div className={s.root}>
				<div className={s.state}>Загрузка…</div>
			</div>
		);
	}

	if (isError || !room) {
		return (
			<div className={s.root}>
				<div className={s.state}>
					<span className={s.stateIcon}>
						<DoorGlyph />
					</span>
					<h1 className={s.stateTitle}>Комната не найдена</h1>
					<p className={s.stateText}>
						Ссылка недействительна: комната могла быть закрыта или никогда не
						существовала.
					</p>
				</div>
			</div>
		);
	}

	if (session) {
		return (
			<LiveKitRoom
				className={s.callRoot}
				token={session.token}
				serverUrl={session.livekitUrl}
				audio
				video={false}
				connect
				onError={(err) => {
					connectFailedRef.current = true;
					setJoinError(
						`Не удалось подключиться к голосовому серверу: ${err.message}`,
					);
					setSession(null);
				}}
				onDisconnected={() => {
					setSession(null);
					setLeft(!connectFailedRef.current);
					connectFailedRef.current = false;
				}}
			>
				<RoomAudioRenderer />
				<CallView
					roomId={id}
					roomName={room.name}
					onClose={handleClose}
					isClosing={isClosing}
				/>
			</LiveKitRoom>
		);
	}

	return (
		<div className={s.root}>
			<div className={s.lobby}>
				<h1 className={s.roomName}>{room.name}</h1>
				{room.description && (
					<p className={s.roomDescription}>{room.description}</p>
				)}
				<p className={s.roomMeta}>До {room.maxParticipants} участников</p>

				{left && <p className={s.notice}>Вы вышли из комнаты.</p>}

				<form className={s.form} onSubmit={handleJoin}>
					<label className={s.field}>
						<span className={s.label}>Ваше имя</span>
						<input
							className={s.input}
							value={displayName}
							onChange={(e) => setDisplayName(e.target.value)}
							placeholder="Как вас видеть другим участникам"
							maxLength={64}
							required
						/>
					</label>

					{joinError && <p className={s.error}>{joinError}</p>}

					<button
						type="submit"
						className={s.joinBtn}
						disabled={isJoining || !displayName.trim()}
					>
						{isJoining ? "Подключаемся…" : "Войти"}
					</button>
				</form>
			</div>
		</div>
	);
}
