import { Dialog } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import s from "./DeleteTopicDialog.module.css";

interface Props {
	/** null — окно закрыто */
	topic: { name: string } | null;
	/** Сколько задач в теме: без задач выбирать нечего. */
	tasksCount: number;
	isPending?: boolean;
	onConfirm: (withTasks: boolean) => void;
	onClose: () => void;
}

/**
 * Удаление темы с выбором, что делать с её задачами: по умолчанию они
 * уходят в «Без темы», удалить их вместе с темой — только явным выбором.
 */
export function DeleteTopicDialog({ topic, ...rest }: Props) {
	if (!topic) return null;
	return <ConfirmDelete topic={topic} {...rest} />;
}

function ConfirmDelete({
	topic,
	tasksCount,
	isPending = false,
	onConfirm,
	onClose,
}: Props & { topic: { name: string } }) {
	const [withTasks, setWithTasks] = useState(false);

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>Удалить тему «{topic.name}»?</Dialog.Title>
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{tasksCount === 0 ? (
					<p className={s.text}>В теме нет задач.</p>
				) : (
					<fieldset className={s.choice}>
						<legend className={s.text}>
							Что сделать с задачами темы ({tasksCount})?
						</legend>
						<label className={s.option}>
							<input
								type="radio"
								name="topic-tasks"
								checked={!withTasks}
								onChange={() => setWithTasks(false)}
							/>
							Перенести в «Без темы»
						</label>
						<label className={s.option}>
							<input
								type="radio"
								name="topic-tasks"
								checked={withTasks}
								onChange={() => setWithTasks(true)}
							/>
							Удалить вместе с темой
						</label>
					</fieldset>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnDanger
					onClick={() => onConfirm(withTasks && tasksCount > 0)}
					disabled={isPending}
				>
					{isPending ? "Удаляем…" : "Удалить"}
				</Dialog.BtnDanger>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
