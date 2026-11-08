import { ConfirmDialog, Dialog } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import { toast } from "@/core/toast";
import {
	SHELF_COLOR_LABEL,
	SHELF_COLOR_VALUE,
	SHELF_COLORS,
	SHELF_NAME_MAX,
	type Shelf,
	type ShelfColor,
	useShelfMutations,
	useShelves,
} from "@/entities/library";
import { fieldViolations } from "@/shared/lib";
import s from "./ShelvesDialog.module.css";

interface Props {
	open: boolean;
	onClose: () => void;
}

/**
 * Полки: добавить, переименовать, сменить цвет, удалить. Каждое изменение
 * сохраняется сразу — у окна нет кнопки «Сохранить».
 */
export function ShelvesDialog({ open, onClose }: Props) {
	if (!open) return null;
	return <ShelvesBody onClose={onClose} />;
}

function ShelvesBody({ onClose }: { onClose: () => void }) {
	const shelves = useShelves();
	const { createShelf, deleteShelf } = useShelfMutations();
	const [name, setName] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<Shelf | null>(null);

	function add() {
		const trimmed = name.trim();
		if (!trimmed || createShelf.isPending) return;
		if (trimmed.length > SHELF_NAME_MAX) {
			setError(`Не длиннее ${SHELF_NAME_MAX} символов`);
			return;
		}
		createShelf.mutate(
			{ name: trimmed },
			{
				onSuccess: () => {
					setName("");
					setError(null);
				},
				onError: (err) =>
					setError(fieldViolations(err).name ?? "Не удалось добавить полку"),
			},
		);
	}

	return (
		<>
			<Dialog.Root open onOpenChange={onClose} width={480}>
				<Dialog.Header>
					<Dialog.Title>Полки</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>
				<Dialog.Body className={s.body}>
					<form
						className={s.add}
						onSubmit={(e) => {
							e.preventDefault();
							add();
						}}
					>
						<input
							className={s.input}
							value={name}
							placeholder="Новая полка, например «Работа»"
							aria-label="Название новой полки"
							onChange={(e) => {
								setName(e.target.value);
								setError(null);
							}}
						/>
						<button
							type="submit"
							className={s.addBtn}
							disabled={!name.trim() || createShelf.isPending}
						>
							Добавить
						</button>
					</form>
					{error && <p className={s.error}>{error}</p>}

					{shelves.data && shelves.data.length > 0 ? (
						<ul className={s.list}>
							{shelves.data.map((shelf) => (
								<ShelfRow
									key={shelf.id}
									shelf={shelf}
									onDelete={() => setDeleting(shelf)}
								/>
							))}
						</ul>
					) : (
						<p className={s.empty}>
							{shelves.isPending
								? "Загрузка…"
								: "Полок пока нет. Книга может стоять на нескольких полках сразу."}
						</p>
					)}
				</Dialog.Body>
				<Dialog.Footer>
					<Dialog.BtnPrimary onClick={onClose}>Готово</Dialog.BtnPrimary>
				</Dialog.Footer>
			</Dialog.Root>

			<ConfirmDialog
				open={deleting !== null}
				title="Удалить полку?"
				description={
					deleting
						? `Полка «${deleting.name}» исчезнет, а книги${
								deleting.books ? ` (${deleting.books})` : ""
							} останутся в библиотеке.`
						: undefined
				}
				onConfirm={() => {
					if (!deleting) return;
					deleteShelf.mutate(deleting.id, {
						onError: () =>
							toast({ title: "Не удалось удалить полку", variant: "error" }),
					});
					setDeleting(null);
				}}
				onCancel={() => setDeleting(null)}
			/>
		</>
	);
}

function ShelfRow({ shelf, onDelete }: { shelf: Shelf; onDelete: () => void }) {
	const { updateShelf } = useShelfMutations();
	const [name, setName] = useState(shelf.name);
	const [error, setError] = useState<string | null>(null);

	function save(dto: { name?: string; color?: ShelfColor }) {
		updateShelf.mutate(
			{ id: shelf.id, dto },
			{
				onSuccess: () => setError(null),
				onError: (err) => {
					setError(fieldViolations(err).name ?? "Не удалось сохранить");
					setName(shelf.name);
				},
			},
		);
	}

	function rename() {
		const trimmed = name.trim();
		if (trimmed === shelf.name) return;
		if (!trimmed) {
			setName(shelf.name);
			return;
		}
		save({ name: trimmed });
	}

	return (
		<li className={s.row}>
			<div className={s.rowMain}>
				<div className={s.colors}>
					{SHELF_COLORS.map((color) => (
						<button
							key={color}
							type="button"
							className={`${s.swatch} ${shelf.color === color ? s.swatchActive : ""}`}
							style={{ background: SHELF_COLOR_VALUE[color] }}
							aria-pressed={shelf.color === color}
							aria-label={SHELF_COLOR_LABEL[color]}
							title={SHELF_COLOR_LABEL[color]}
							onClick={() => shelf.color !== color && save({ color })}
						/>
					))}
				</div>
				<input
					className={s.input}
					value={name}
					maxLength={SHELF_NAME_MAX}
					aria-label="Название полки"
					onChange={(e) => setName(e.target.value)}
					onBlur={rename}
					onKeyDown={(e) => {
						if (e.key === "Enter") e.currentTarget.blur();
						if (e.key === "Escape") setName(shelf.name);
					}}
				/>
				<span className={s.count}>{shelf.books}</span>
				<button
					type="button"
					className={s.delete}
					onClick={onDelete}
					aria-label={`Удалить полку ${shelf.name}`}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
					</svg>
				</button>
			</div>
			{error && <p className={s.error}>{error}</p>}
		</li>
	);
}
