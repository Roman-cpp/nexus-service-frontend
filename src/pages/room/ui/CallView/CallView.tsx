import {
	ControlBar,
	useLocalParticipant,
	useParticipants,
} from "@livekit/components-react";
import type { Participant } from "livekit-client";
import { useState } from "react";
import { muteParticipantApi } from "@/entities/voice-room";
import s from "./CallView.module.css";

interface RoleMetadata {
	role?: "owner" | "member";
}

function parseRole(metadata: string): "owner" | "member" {
	if (!metadata) return "member";
	try {
		const parsed = JSON.parse(metadata) as RoleMetadata;
		return parsed.role === "owner" ? "owner" : "member";
	} catch {
		return "member";
	}
}

function getInitials(name: string): string {
	return (
		name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part.charAt(0).toUpperCase())
			.join("") || "?"
	);
}

interface ParticipantRowProps {
	participant: Participant;
	canModerate: boolean;
	roomId: string;
}

function ParticipantRow({
	participant,
	canModerate,
	roomId,
}: ParticipantRowProps) {
	const [isMuting, setIsMuting] = useState(false);
	const displayName = participant.name || participant.identity;
	const role = parseRole(participant.metadata ?? "");

	const handleMute = async () => {
		setIsMuting(true);
		try {
			await muteParticipantApi(roomId, participant.identity);
		} finally {
			setIsMuting(false);
		}
	};

	return (
		<li className={`${s.row} ${participant.isSpeaking ? s.rowSpeaking : ""}`}>
			<span className={s.avatar}>{getInitials(displayName)}</span>
			<span className={s.info}>
				<span className={s.name}>
					{displayName}
					{participant.isLocal && <span className={s.you}> (вы)</span>}
					{role === "owner" && <span className={s.badge}>владелец</span>}
				</span>
				<span className={s.meta}>
					{participant.isMicrophoneEnabled
						? "Микрофон включен"
						: "Микрофон выключен"}
					{" · "}
					{connectionQualityLabel(participant.connectionQuality)}
				</span>
			</span>
			{canModerate && !participant.isLocal && (
				<button
					type="button"
					className={s.muteBtn}
					onClick={handleMute}
					disabled={isMuting}
				>
					Заглушить
				</button>
			)}
		</li>
	);
}

function connectionQualityLabel(quality: string): string {
	switch (quality) {
		case "excellent":
			return "отличная связь";
		case "good":
			return "хорошая связь";
		case "poor":
			return "плохая связь";
		default:
			return "связь неизвестна";
	}
}

interface CallViewProps {
	roomId: string;
	roomName: string;
	onClose: () => void;
	isClosing: boolean;
}

/**
 * Внутренности звонка — рендерится только внутри <LiveKitRoom>, т.к. все
 * хуки читают контекст комнаты (docs/tz-voice-rooms.md, 6.2 — сетка
 * участников и панель управления).
 */
export function CallView({
	roomId,
	roomName,
	onClose,
	isClosing,
}: CallViewProps) {
	const participants = useParticipants();
	const { localParticipant } = useLocalParticipant();
	const isOwner = parseRole(localParticipant.metadata ?? "") === "owner";

	return (
		<div className={s.root}>
			<header className={s.header}>
				<h1 className={s.title}>{roomName}</h1>
				{isOwner && (
					<button
						type="button"
						className={s.closeBtn}
						onClick={onClose}
						disabled={isClosing}
					>
						{isClosing ? "Закрываем…" : "Закрыть комнату"}
					</button>
				)}
			</header>

			<ul className={s.participants}>
				{participants.map((p) => (
					<ParticipantRow
						key={p.identity}
						participant={p}
						canModerate={isOwner}
						roomId={roomId}
					/>
				))}
			</ul>

			<ControlBar
				variation="minimal"
				controls={{
					microphone: true,
					camera: false,
					chat: false,
					screenShare: false,
					settings: false,
					leave: true,
				}}
			/>
		</div>
	);
}
