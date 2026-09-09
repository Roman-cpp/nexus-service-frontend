import { isAxiosError } from "axios";
import { useState } from "react";
import { useNavigate } from "react-router";
import { createRoomApi, type VoiceRoom } from "@/entities/voice-room";
import { TextAreaField, TextField } from "@/shared/ui-kit/controls";
import s from "./VoiceRoomsPage.module.css";

const DEFAULT_MAX_PARTICIPANTS = 10;

/**
 * Создание голосовой комнаты (docs/tz-voice-rooms.md, 6.2). Тип доступа не
 * выбирается — на прототипе поддержан только public (room.AccessPublic на
 * бэкенде), поле в форме поэтому не показываем.
 */
export function VoiceRoomsPage() {
	const navigate = useNavigate();

	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [maxParticipants, setMaxParticipants] = useState(
		DEFAULT_MAX_PARTICIPANTS,
	);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [createdRoom, setCreatedRoom] = useState<VoiceRoom | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim()) return;

		setIsSubmitting(true);
		setError(null);
		try {
			const room = await createRoomApi({
				name: name.trim(),
				description: description.trim() || undefined,
				maxParticipants,
			});
			setCreatedRoom(room);
		} catch (err) {
			const message = isAxiosError<{ message?: string }>(err)
				? (err.response?.data?.message ?? "Не удалось создать комнату")
				: "Не удалось создать комнату";
			setError(message);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleReset = () => {
		setCreatedRoom(null);
		setName("");
		setDescription("");
		setMaxParticipants(DEFAULT_MAX_PARTICIPANTS);
	};

	if (createdRoom) {
		return (
			<div className={s.card}>
				<h2 className={s.title}>Комната создана</h2>
				<p className={s.hint}>
					Отправьте эту ссылку участникам — по ней можно войти без аккаунта.
				</p>
				<div className={s.inviteRow}>
					<input
						className={s.inviteInput}
						readOnly
						value={createdRoom.inviteUrl}
						onFocus={(e) => e.target.select()}
					/>
					<button
						type="button"
						className={s.secondaryBtn}
						onClick={() => navigator.clipboard.writeText(createdRoom.inviteUrl)}
					>
						Копировать
					</button>
				</div>
				<div className={s.actions}>
					<button
						type="button"
						className={s.primaryBtn}
						onClick={() => navigate(`/r/${createdRoom.id}`)}
					>
						Войти в комнату
					</button>
					<button
						type="button"
						className={s.secondaryBtn}
						onClick={handleReset}
					>
						Создать ещё одну
					</button>
				</div>
			</div>
		);
	}

	return (
		<form className={s.card} onSubmit={handleSubmit}>
			<h2 className={s.title}>Новая голосовая комната</h2>

			<TextField
				label="Название"
				value={name}
				onChange={(e) => setName(e.target.value)}
				maxLength={64}
				placeholder="Например, «Созвон по спринту»"
				required
			/>
			<TextAreaField
				label="Описание"
				hint="Необязательно, до 256 символов"
				value={description}
				onChange={(e) => setDescription(e.target.value)}
				maxLength={256}
				rows={3}
			/>
			<TextField
				label="Лимит участников"
				type="number"
				min={2}
				max={10}
				value={maxParticipants}
				onChange={(e) => setMaxParticipants(Number(e.target.value))}
			/>

			{error && <p className={s.error}>{error}</p>}

			<button
				type="submit"
				className={s.primaryBtn}
				disabled={isSubmitting || !name.trim()}
			>
				{isSubmitting ? "Создаём…" : "Создать комнату"}
			</button>
		</form>
	);
}
