import { useState } from "react";
import { toast } from "@/core/toast";
import {
	PAGE_MARK_LABEL_MAX,
	usePageMarkMutations,
	usePageMarks,
} from "@/entities/library";
import type { OutlineItem } from "../../lib/outline";
import s from "./ReaderSidebar.module.css";

export type SidebarTab = "outline" | "marks";

interface Props {
	bookId: string;
	tab: SidebarTab;
	onTab: (tab: SidebarTab) => void;
	outline: OutlineItem[];
	currentPage: number;
	onGo: (page: number) => void;
	onClose: () => void;
}

/** Оглавление PDF и закладки страниц — справа от ленты, на телефоне поверх. */
export function ReaderSidebar({
	bookId,
	tab,
	onTab,
	outline,
	currentPage,
	onGo,
	onClose,
}: Props) {
	return (
		<aside className={s.sidebar} aria-label="Оглавление и закладки">
			<div className={s.tabs} role="tablist">
				<button
					type="button"
					role="tab"
					aria-selected={tab === "outline"}
					className={`${s.tab} ${tab === "outline" ? s.tabActive : ""}`}
					onClick={() => onTab("outline")}
				>
					Оглавление
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={tab === "marks"}
					className={`${s.tab} ${tab === "marks" ? s.tabActive : ""}`}
					onClick={() => onTab("marks")}
				>
					Закладки
				</button>
				<button
					type="button"
					className={s.close}
					onClick={onClose}
					aria-label="Закрыть панель"
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M4 4l8 8M12 4l-8 8" />
					</svg>
				</button>
			</div>
			<div className={s.content}>
				{tab === "outline" ? (
					outline.length > 0 ? (
						<OutlineList
							items={outline}
							currentPage={currentPage}
							onGo={onGo}
						/>
					) : (
						<p className={s.empty}>В этом PDF нет оглавления.</p>
					)
				) : (
					<Marks bookId={bookId} currentPage={currentPage} onGo={onGo} />
				)}
			</div>
		</aside>
	);
}

function OutlineList({
	items,
	currentPage,
	onGo,
	depth = 0,
}: {
	items: OutlineItem[];
	currentPage: number;
	onGo: (page: number) => void;
	depth?: number;
}) {
	return (
		<ul className={s.outline}>
			{items.map((item, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: оглавление PDF не меняется, а названия пунктов повторяются
				<li key={`${depth}-${i}`}>
					<button
						type="button"
						className={s.outlineItem}
						style={{ paddingLeft: 12 + depth * 14 }}
						disabled={item.page === null}
						onClick={() => item.page !== null && onGo(item.page)}
					>
						<span className={s.outlineTitle}>{item.title}</span>
						{item.page !== null && (
							<span className={s.pageNo}>{item.page}</span>
						)}
					</button>
					{item.items.length > 0 && (
						<OutlineList
							items={item.items}
							currentPage={currentPage}
							onGo={onGo}
							depth={depth + 1}
						/>
					)}
				</li>
			))}
		</ul>
	);
}

function Marks({
	bookId,
	currentPage,
	onGo,
}: {
	bookId: string;
	currentPage: number;
	onGo: (page: number) => void;
}) {
	const marks = usePageMarks(bookId);
	const { createMark, deleteMark } = usePageMarkMutations(bookId);
	const [label, setLabel] = useState("");

	function add() {
		createMark.mutate(
			{ page: currentPage, label: label.trim() },
			{
				onSuccess: () => setLabel(""),
				onError: () =>
					toast({ title: "Не удалось добавить закладку", variant: "error" }),
			},
		);
	}

	const list = marks.data ?? [];

	return (
		<>
			<form
				className={s.addMark}
				onSubmit={(e) => {
					e.preventDefault();
					add();
				}}
			>
				<input
					className={s.input}
					value={label}
					maxLength={PAGE_MARK_LABEL_MAX}
					placeholder={`Подпись к стр. ${currentPage}`}
					aria-label="Подпись закладки"
					onChange={(e) => setLabel(e.target.value)}
				/>
				<button
					type="submit"
					className={s.addBtn}
					disabled={createMark.isPending}
				>
					+ Стр. {currentPage}
				</button>
			</form>
			{list.length === 0 ? (
				<p className={s.empty}>
					{marks.isPending
						? "Загрузка…"
						: "Закладок нет. Добавьте текущую страницу кнопкой выше."}
				</p>
			) : (
				<ul className={s.marks}>
					{list.map((mark) => (
						<li key={mark.id} className={s.mark}>
							<button
								type="button"
								className={s.markGo}
								onClick={() => onGo(mark.page)}
							>
								<span className={s.markPage}>Стр. {mark.page}</span>
								{mark.label && (
									<span className={s.markLabel}>{mark.label}</span>
								)}
							</button>
							<button
								type="button"
								className={s.markDelete}
								aria-label={`Удалить закладку на стр. ${mark.page}`}
								onClick={() =>
									deleteMark.mutate(mark.id, {
										onError: () =>
											toast({
												title: "Не удалось удалить закладку",
												variant: "error",
											}),
									})
								}
							>
								<svg viewBox="0 0 16 16" aria-hidden="true">
									<path d="M4 4l8 8M12 4l-8 8" />
								</svg>
							</button>
						</li>
					))}
				</ul>
			)}
		</>
	);
}
