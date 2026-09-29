import {
	type FilterFn,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import type { AdminUser, AdminUserStatus } from "@/entities/admin-user";
import { fullName, type UserActions, usersColumns } from "../model/columns";
import { pageItems } from "../model/pagination";
import s from "./UsersTable.module.css";

const PAGE_SIZE = 10;

const matchesUser: FilterFn<AdminUser> = (row, _columnId, query: string) => {
	const needle = query.trim().toLowerCase();
	if (!needle) return true;
	const user = row.original;
	return (
		fullName(user).toLowerCase().includes(needle) ||
		user.email.toLowerCase().includes(needle)
	);
};

interface Props extends UserActions {
	users: AdminUser[];
	/** Живые или удалённые — от этого зависят колонки дат и действия. */
	status: AdminUserStatus;
	currentUserId: string | null;
}

/**
 * Список пользователей для админки: поиск по ФИО и почте, сортировка
 * по клику на заголовок, постраничный вывод. Всё на клиенте — пока
 * данных немного и список приходит целиком.
 *
 * Сортировка по умолчанию зависит от списка, поэтому при смене status
 * таблицу монтируют заново (key на стороне страницы).
 */
export function UsersTable({
	users,
	status,
	currentUserId,
	onDelete,
	onRestore,
	onPurge,
}: Props) {
	const [sorting, setSorting] = useState<SortingState>([
		{ id: status === "deleted" ? "deletedAt" : "createdAt", desc: true },
	]);
	const [search, setSearch] = useState("");

	const columns = useMemo(
		() => usersColumns({ status, currentUserId, onDelete, onRestore, onPurge }),
		[status, currentUserId, onDelete, onRestore, onPurge],
	);

	const table = useReactTable({
		data: users,
		columns,
		state: { sorting, globalFilter: search },
		onSortingChange: setSorting,
		onGlobalFilterChange: setSearch,
		globalFilterFn: matchesUser,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		initialState: { pagination: { pageSize: PAGE_SIZE } },
	});

	const rows = table.getRowModel().rows;
	const total = table.getFilteredRowModel().rows.length;
	const { pageIndex, pageSize } = table.getState().pagination;
	const from = total === 0 ? 0 : pageIndex * pageSize + 1;
	const to = Math.min(total, (pageIndex + 1) * pageSize);
	const pageCount = table.getPageCount();
	const pages = pageItems(pageIndex, pageCount);

	return (
		<div className={s.root}>
			<div className={s.toolbar}>
				<input
					className={s.search}
					type="search"
					placeholder="Поиск по имени или почте"
					value={search}
					onChange={(event) => {
						setSearch(event.target.value);
						table.setPageIndex(0);
					}}
				/>
				<span className={s.count}>Всего: {total}</span>
			</div>

			<div className={s.scroll}>
				<table className={s.table}>
					<thead>
						{table.getHeaderGroups().map((group) => (
							<tr key={group.id}>
								{group.headers.map((header) => {
									if (!header.column.getCanSort()) {
										return (
											<th key={header.id} className={s.thPlain}>
												{flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
											</th>
										);
									}
									const sorted = header.column.getIsSorted();
									return (
										<th
											key={header.id}
											aria-sort={
												sorted === "asc"
													? "ascending"
													: sorted === "desc"
														? "descending"
														: "none"
											}
										>
											<button
												type="button"
												className={s.sortBtn}
												onClick={header.column.getToggleSortingHandler()}
											>
												{flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
												<span className={s.sortMark} aria-hidden="true">
													{sorted === "asc"
														? "↑"
														: sorted === "desc"
															? "↓"
															: ""}
												</span>
											</button>
										</th>
									);
								})}
							</tr>
						))}
					</thead>
					<tbody>
						{rows.length === 0 ? (
							<tr>
								<td className={s.empty} colSpan={columns.length}>
									Никого не нашлось
								</td>
							</tr>
						) : (
							rows.map((row) => (
								<tr key={row.id}>
									{row.getVisibleCells().map((cell) => (
										<td key={cell.id}>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext(),
											)}
										</td>
									))}
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>

			<div className={s.pagination}>
				<span className={s.count}>
					{from}–{to} из {total}
				</span>
				{pageCount > 1 && (
					<nav className={s.pageBtns} aria-label="Страницы">
						{pages.map((item, i) =>
							item === "gap" ? (
								<span
									// Разрыв однозначно задаётся номером перед ним.
									key={`gap-after-${pages[i - 1]}`}
									className={s.pageGap}
									aria-hidden="true"
								>
									…
								</span>
							) : (
								<button
									key={item}
									type="button"
									className={`${s.pageBtn} ${item === pageIndex ? s.pageBtnActive : ""}`}
									aria-current={item === pageIndex ? "page" : undefined}
									aria-label={`Страница ${item + 1}`}
									onClick={() => table.setPageIndex(item)}
								>
									{item + 1}
								</button>
							),
						)}
					</nav>
				)}
			</div>
		</div>
	);
}
