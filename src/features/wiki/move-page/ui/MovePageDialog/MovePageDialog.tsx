import { ComboboxField, Dialog, SelectField } from "@roman-cpp/nexus-ui-kit";
import { useMemo, useState } from "react";
import {
	childrenMap,
	isInside,
	pathLabel,
	readingOrder,
	type WikiNode,
} from "@/entities/wiki";
import s from "./MovePageDialog.module.css";

/** Значение корня в списке: у ComboboxField null занят под «не выбрано». */
const ROOT = "__root__";

type Place = "end" | "start";

interface Props {
	/** null — окно закрыто */
	page: WikiNode | null;
	nodes: WikiNode[];
	isPending?: boolean;
	onSubmit: (parentId: string | null, position: number) => void;
	onClose: () => void;
}

/**
 * Перенос страницы к другому родителю. Вложенные едут вместе с ней. Внутрь
 * самой себя положить нельзя — такие варианты в списке недоступны.
 */
export function MovePageDialog({ page, ...rest }: Props) {
	if (!page) return null;
	return <MoveDialog key={page.id} page={page} {...rest} />;
}

function MoveDialog({
	page,
	nodes,
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "page"> & { page: WikiNode }) {
	const [parent, setParent] = useState<string | null>(page.parentId ?? ROOT);
	const [place, setPlace] = useState<Place>("end");

	const options = useMemo(
		() => [
			{ value: ROOT, label: "Корень вики" },
			...readingOrder(nodes).map((n) => ({
				value: n.id,
				label: pathLabel(nodes, n.id),
				disabled: isInside(nodes, n.id, page.id),
			})),
		],
		[nodes, page.id],
	);

	function submit() {
		if (!parent) return;
		const parentId = parent === ROOT ? null : parent;
		// «в конец» — номер после последнего соседа; сама страница, если она
		// уже здесь, в счёт не идёт — так же считает сервер
		const siblings = (childrenMap(nodes).get(parentId) ?? []).filter(
			(n) => n.id !== page.id,
		);
		onSubmit(parentId, place === "start" ? 0 : siblings.length);
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={480}>
			<Dialog.Header>
				<Dialog.Title>Перенести страницу</Dialog.Title>
				<Dialog.Subtitle>«{page.title}» — вместе с вложенными</Dialog.Subtitle>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<ComboboxField
					label="Куда"
					options={options}
					value={parent}
					onChange={setParent}
					placeholder="Найдите страницу"
				/>
				<SelectField<Place>
					label="Место среди вложенных"
					options={[
						{ value: "end", label: "В конец" },
						{ value: "start", label: "В начало" },
					]}
					value={place}
					onChange={(e) => setPlace(e.target.value as Place)}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending || !parent}>
					{isPending ? "Переносим…" : "Перенести"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
