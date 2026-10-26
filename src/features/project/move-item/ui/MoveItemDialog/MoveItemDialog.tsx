import { Dialog, SelectField } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import s from "./MoveItemDialog.module.css";

const START = "__start__";

export interface MoveGroup {
	value: string;
	label: string;
}

interface Props {
	/** null — окно закрыто */
	item: { id: string; title: string } | null;
	/** Куда можно перенести (темы для задачи); нет — только порядок. */
	groups?: MoveGroup[];
	initialGroup?: string;
	/** Соседи в группе по порядку; сам элемент среди них не показывается. */
	siblings: (group: string) => { id: string; title: string }[];
	onConfirm: (group: string, afterId: string | null) => void;
	onClose: () => void;
}

/**
 * «Переместить…» — замена перетаскиванию на телефоне: группа (тема) и
 * место в ней — «в начало» или «после такой-то».
 */
export function MoveItemDialog({ item, ...rest }: Props) {
	if (!item) return null;
	return <MoveDialog item={item} {...rest} />;
}

function MoveDialog({
	item,
	groups,
	initialGroup = "",
	siblings,
	onConfirm,
	onClose,
}: Props & { item: { id: string; title: string } }) {
	const [group, setGroup] = useState(initialGroup);
	const list = siblings(group).filter((sibling) => sibling.id !== item.id);
	// по умолчанию — на прежнее место в своей группе, в чужой — в конец
	const [after, setAfter] = useState(() => {
		const own = siblings(initialGroup);
		const index = own.findIndex((sibling) => sibling.id === item.id);
		return index > 0 ? own[index - 1].id : START;
	});
	const afterValue =
		after === START || list.some((sibling) => sibling.id === after)
			? after
			: (list.at(-1)?.id ?? START);

	return (
		<Dialog.Root open onOpenChange={onClose} width={420}>
			<Dialog.Header>
				<Dialog.Title>Переместить «{item.title}»</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				{groups && (
					<SelectField
						label="Тема"
						options={groups}
						value={group}
						onChange={(e) => {
							setGroup(e.target.value);
							setAfter("");
						}}
					/>
				)}
				<SelectField
					label="Место"
					options={[
						{ value: START, label: "В начало" },
						...list.map((sibling) => ({
							value: sibling.id,
							label: `После «${sibling.title}»`,
						})),
					]}
					value={afterValue}
					onChange={(e) => setAfter(e.target.value)}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Отмена</Dialog.BtnCancel>
				<Dialog.BtnPrimary
					onClick={() =>
						onConfirm(group, afterValue === START ? null : afterValue)
					}
				>
					Переместить
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
