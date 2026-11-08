import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";
import { useEffect, useRef, useState } from "react";
import {
	PROJECT_COLOR_LABEL,
	PROJECT_COLOR_VALUE,
	PROJECT_COLORS,
	PROJECT_DESCRIPTION_MAX,
	PROJECT_NAME_MAX,
	type Project,
	type ProjectColor,
} from "@/entities/project";
import s from "./ProjectFormDialog.module.css";

export interface ProjectFormValues {
	name: string;
	color: ProjectColor;
	description: string;
}

interface Props {
	open: boolean;
	/** null — новый проект; иначе — правка этого. */
	project: Pick<Project, "name" | "color" | "description"> | null;
	isPending?: boolean;
	/** Ошибки полей от сервера: { name: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (values: ProjectFormValues) => void;
	onClose: () => void;
}

/**
 * Новый проект или правка названия, цвета и описания. Монтируется только
 * на время показа: форма начинается с исходных значений без эффекта сброса.
 */
export function ProjectFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({
	project,
	isPending = false,
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [name, setName] = useState(project?.name ?? "");
	const [color, setColor] = useState<ProjectColor>(project?.color ?? "blue");
	const [description, setDescription] = useState(project?.description ?? "");
	const [touched, setTouched] = useState(false);
	// серверная ошибка — про то название, что ушло; правка поля её снимает
	const [sentName, setSentName] = useState<string | null>(null);
	const fieldRef = useRef<HTMLDivElement>(null);

	const trimmedName = name.trim();
	const trimmedDescription = description.trim();
	const nameError =
		(touched && trimmedName === "" && "Название обязательно") ||
		(trimmedName.length > PROJECT_NAME_MAX &&
			`Не длиннее ${PROJECT_NAME_MAX} символов`) ||
		(sentName === name ? serverErrors.name : undefined);
	const descriptionError =
		trimmedDescription.length > PROJECT_DESCRIPTION_MAX
			? `Не длиннее ${PROJECT_DESCRIPTION_MAX} символов`
			: serverErrors.description;

	useEffect(() => {
		// Dialog ставит фокус на крестик; полю названия он нужнее
		const input = fieldRef.current?.querySelector("input");
		input?.focus();
		input?.select();
	}, []);

	function submit() {
		setTouched(true);
		if (
			isPending ||
			trimmedName === "" ||
			trimmedName.length > PROJECT_NAME_MAX ||
			trimmedDescription.length > PROJECT_DESCRIPTION_MAX
		) {
			return;
		}
		setSentName(name);
		onSubmit({ name: trimmedName, color, description: trimmedDescription });
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={600}>
			<Dialog.Header>
				<Dialog.Title>
					{project ? "Изменить проект" : "Новый проект"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<div ref={fieldRef} className={s.field}>
					<TextField
						label="Название"
						value={name}
						placeholder="Например, Переезд на новый сервер"
						onChange={(e) => setName(e.target.value)}
						onBlur={() => setTouched(true)}
						onKeyDown={(e) => {
							if (e.key === "Enter") submit();
						}}
						aria-invalid={Boolean(nameError)}
					/>
					{nameError && <p className={s.error}>{nameError}</p>}
				</div>

				<fieldset className={s.colors}>
					<legend className={s.label}>Цвет</legend>
					{PROJECT_COLORS.map((value) => (
						<button
							key={value}
							type="button"
							className={`${s.swatch} ${color === value ? s.swatchActive : ""}`}
							style={{ background: PROJECT_COLOR_VALUE[value] }}
							aria-pressed={color === value}
							aria-label={PROJECT_COLOR_LABEL[value]}
							title={PROJECT_COLOR_LABEL[value]}
							onClick={() => setColor(value)}
						/>
					))}
				</fieldset>

				<div className={s.field}>
					<span className={s.label}>Описание</span>
					<MarkdownEditor
						value={description}
						onChange={setDescription}
						onSave={submit}
						placeholder="Что за проект: цель, контекст, договорённости — в Markdown"
						height={220}
						aria-label="Описание проекта"
					/>
					{descriptionError && <p className={s.error}>{descriptionError}</p>}
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
					{isPending ? "Сохраняем…" : project ? "Сохранить" : "Создать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
