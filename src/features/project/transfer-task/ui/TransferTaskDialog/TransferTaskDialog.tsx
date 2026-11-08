import { Dialog, SelectField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { useProjects } from "@/entities/project";
import s from "./TransferTaskDialog.module.css";

interface Props {
	open: boolean;
	/** Проект, где задача сейчас: в списке его нет. */
	projectId: string;
	isPending?: boolean;
	onConfirm: (projectId: string) => void;
	onClose: () => void;
}

/** «Перенести в другой проект»: тема в новом проекте — «Без темы». */
export function TransferTaskDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <TransferDialog {...rest} />;
}

function TransferDialog({
	projectId,
	isPending = false,
	onConfirm,
	onClose,
}: Omit<Props, "open">) {
	// архивные тоже: перенести задачу в архивный проект — осмысленное «убрать»
	const projects = useProjects("all");
	const archived = useProjects("archived");
	const options = [...(projects.data ?? []), ...(archived.data ?? [])]
		.filter((p) => p.id !== projectId)
		.map((p) => ({ value: p.id, label: p.name }));
	const [target, setTarget] = useState("");
	const value = target || options[0]?.value || "";

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={420}>
			<Dialog.Header>
				<Dialog.Title>Перенести в другой проект</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{projects.isPending ? (
					<p className={s.text}>Загрузка…</p>
				) : options.length === 0 ? (
					<p className={s.text}>Других проектов пока нет.</p>
				) : (
					<>
						<SelectField
							label="Проект"
							options={options}
							value={value}
							onChange={(e) => setTarget(e.target.value)}
						/>
						<p className={s.hint}>
							В новом проекте задача окажется в «Без темы».
						</p>
					</>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary
					onClick={() => value && onConfirm(value)}
					disabled={isPending || !value}
				>
					{isPending ? "Переносим…" : "Перенести"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
