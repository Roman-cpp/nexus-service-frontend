import { Dialog, TextAreaField, TextField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import {
	PLAYLIST_COLOR_LABEL,
	PLAYLIST_COLOR_VALUE,
	PLAYLIST_COLORS,
	PLAYLIST_DESCRIPTION_MAX,
	PLAYLIST_NAME_MAX,
	type Playlist,
	type PlaylistColor,
	usePlaylistMutations,
} from "@/entities/music";
import { fieldViolations } from "@/shared/lib";
import s from "./PlaylistFormDialog.module.css";

interface Props {
	open: boolean;
	/** null — новый плейлист; иначе — правка этого. */
	playlist: Playlist | null;
	/** Создан или сохранён — id плейлиста. */
	onDone: (id: string) => void;
	onClose: () => void;
}

/** Новый плейлист или правка: название, цвет, описание. */
export function PlaylistFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({ playlist, onDone, onClose }: Omit<Props, "open">) {
	const { createPlaylist, updatePlaylist } = usePlaylistMutations();
	const [name, setName] = useState(playlist?.name ?? "");
	const [color, setColor] = useState<PlaylistColor>(playlist?.color ?? "blue");
	const [description, setDescription] = useState(playlist?.description ?? "");
	const [touched, setTouched] = useState(false);
	const [server, setServer] = useState<Record<string, string>>({});
	const pending = createPlaylist.isPending || updatePlaylist.isPending;

	const trimmed = name.trim();
	const local = {
		name:
			(trimmed === "" && "Название обязательно") ||
			(trimmed.length > PLAYLIST_NAME_MAX &&
				`Не длиннее ${PLAYLIST_NAME_MAX} символов`),
		description:
			description.trim().length > PLAYLIST_DESCRIPTION_MAX &&
			`Не длиннее ${PLAYLIST_DESCRIPTION_MAX} символов`,
	};
	const errors = {
		name: (touched && local.name) || server.name,
		description: local.description || server.description,
	};

	function submit() {
		setTouched(true);
		if (pending || local.name || local.description) return;
		const dto = { name: trimmed, color, description: description.trim() };
		const onError = (err: unknown) => {
			const fields = fieldViolations(err);
			setServer(fields);
			if (Object.keys(fields).length === 0) {
				setServer({ name: "Не удалось сохранить плейлист" });
			}
		};
		if (playlist) {
			updatePlaylist.mutate(
				{ id: playlist.id, dto },
				{ onSuccess: (p) => onDone(p.id), onError },
			);
		} else {
			createPlaylist.mutate(dto, { onSuccess: (p) => onDone(p.id), onError });
		}
	}

	return (
		<Dialog.Root open onOpenChange={() => !pending && onClose()} width={460}>
			<Dialog.Header>
				<Dialog.Title>
					{playlist ? "Изменить плейлист" : "Новый плейлист"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>
			<Dialog.Body className={s.body}>
				<div className={s.field}>
					<TextField
						label="Название"
						value={name}
						autoFocus
						placeholder="Например, В дорогу"
						onChange={(e) => setName(e.target.value)}
						onBlur={() => setTouched(true)}
						onKeyDown={(e) => e.key === "Enter" && submit()}
						aria-invalid={Boolean(errors.name)}
					/>
					{errors.name && <p className={s.error}>{errors.name}</p>}
				</div>
				<fieldset className={s.colors}>
					<legend className={s.label}>Цвет</legend>
					{PLAYLIST_COLORS.map((c) => (
						<button
							key={c}
							type="button"
							className={`${s.swatch} ${color === c ? s.swatchActive : ""}`}
							style={{ background: PLAYLIST_COLOR_VALUE[c] }}
							aria-pressed={color === c}
							aria-label={PLAYLIST_COLOR_LABEL[c]}
							title={PLAYLIST_COLOR_LABEL[c]}
							onClick={() => setColor(c)}
						/>
					))}
				</fieldset>
				<div className={s.field}>
					<TextAreaField
						label="Описание"
						value={description}
						rows={3}
						placeholder="Необязательно"
						onChange={(e) => setDescription(e.target.value)}
					/>
					{errors.description && (
						<p className={s.error}>{errors.description}</p>
					)}
				</div>
			</Dialog.Body>
			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={pending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={pending}>
					{pending ? "Сохраняем…" : playlist ? "Сохранить" : "Создать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
