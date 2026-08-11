import { useEffect, useState } from "react";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./RenameEntryModal.module.css";

/** Переименовываются и файлы, и каталоги — окно одно, мутации разные. */
export interface RenameTarget {
	kind: "file" | "folder";
	id: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	target: RenameTarget | null;
	isPending?: boolean;
	onSubmit: (name: string) => void;
	onClose: () => void;
}

export function RenameEntryModal({
	target,
	isPending = false,
	onSubmit,
	onClose,
}: Props) {
	const [name, setName] = useState("");

	// поле заполняется текущим именем при каждом открытии, а не один раз
	useEffect(() => {
		if (target) setName(target.name);
	}, [target]);

	if (!target) return null;

	const trimmed = name.trim();
	const canSubmit = trimmed !== "" && trimmed !== target.name && !isPending;

	function submit() {
		if (!canSubmit) return;
		onSubmit(trimmed);
	}

	return (
		<Dialog.Root open onOpenChange={onClose} width={360}>
			<Dialog.Header>
				<Dialog.Title>
					{target.kind === "folder"
						? "Переименовать каталог"
						: "Переименовать файл"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<input
					className={s.input}
					value={name}
					placeholder={
						target.kind === "folder" ? "Название каталога" : "Имя файла"
					}
					onChange={(e) => setName(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") submit();
					}}
					// biome-ignore lint/a11y/noAutofocus: поле — единственное действие в окне
					autoFocus
				/>
				{target.kind === "file" && (
					<p className={s.hint}>
						Расширение указывайте вместе с именем — оно влияет на предпросмотр.
					</p>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<button type="button" className={s.cancelBtn} onClick={onClose}>
					Отмена
				</button>
				<button
					type="button"
					className={s.submitBtn}
					onClick={submit}
					disabled={!canSubmit}
				>
					Сохранить
				</button>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
