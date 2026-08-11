import type { ContextMenuAnchor } from "@/shared/ui-kit/overlays";
import { anchorFromElement, anchorFromPointer } from "@/shared/ui-kit/overlays";
import type { FileItem, FileType } from "../../model/types";
import s from "./FileCard.module.css";

const THUMB_CLASS: Record<FileType, string> = {
	pdf: s.pdf,
	img: s.img,
	doc: s.doc,
	zip: s.zip,
	vid: s.vid,
	aud: s.aud,
	md: s.md,
	txt: s.txt,
	code: s.code,
	json: s.json,
};

const FILE_ICONS: Record<FileType, React.ReactNode> = {
	pdf: (
		<svg viewBox="0 0 16 16">
			<path d="M4 2h6l3 3v9a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" />
			<path d="M10 2v4h3" />
		</svg>
	),
	img: (
		<svg viewBox="0 0 16 16">
			<rect x="2" y="3" width="12" height="10" rx="1" />
			<circle cx="5.5" cy="6.5" r="1" />
			<path d="M2 11l3-3 3 3 2-2 4 3" />
		</svg>
	),
	doc: (
		<svg viewBox="0 0 16 16">
			<path d="M4 2h6l3 3v9a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" />
			<path d="M10 2v4h3" />
			<path d="M5 8h6M5 10h4" />
		</svg>
	),
	zip: (
		<svg viewBox="0 0 16 16">
			<path d="M4 2h6l3 3v9a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" />
			<path d="M10 2v4h3" />
			<path d="M8 6v6M6 8h4" />
		</svg>
	),
	vid: (
		<svg viewBox="0 0 16 16">
			<rect x="2" y="3" width="9" height="10" rx="1" />
			<path d="M11 7l3-2v6l-3-2" />
		</svg>
	),
	aud: (
		<svg viewBox="0 0 16 16">
			<path d="M6 10V3l6-1.5V9" />
			<circle cx="4.5" cy="10.5" r="1.6" />
			<circle cx="10.5" cy="9" r="1.6" />
		</svg>
	),
	md: (
		<svg viewBox="0 0 16 16">
			<rect x="1.5" y="4" width="13" height="8" rx="1" />
			<path d="M4 10V6l2 2 2-2v4" />
			<path d="M10.5 6v4M9 8.5l1.5 1.5L12 8.5" />
		</svg>
	),
	txt: (
		<svg viewBox="0 0 16 16">
			<path d="M4 2h6l3 3v9a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" />
			<path d="M10 2v4h3" />
			<path d="M5 8h6M5 10h6M5 12h4" />
		</svg>
	),
	code: (
		<svg viewBox="0 0 16 16">
			<path d="M5.5 6L3 8l2.5 2M10.5 6L13 8l-2.5 2" />
			<path d="M9 4.5l-2 7" />
		</svg>
	),
	json: (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M6.5 2.5c-1.5 0-2 .8-2 2v1.6c0 .9-.5 1.4-1.5 1.9 1 .5 1.5 1 1.5 1.9v1.6c0 1.2.5 2 2 2" />
			<path d="M9.5 2.5c1.5 0 2 .8 2 2v1.6c0 .9.5 1.4 1.5 1.9-1 .5-1.5 1-1.5 1.9v1.6c0 1.2-.5 2-2 2" />
		</svg>
	),
};

const MENU_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<circle cx="3.5" cy="8" r="1.2" />
		<circle cx="8" cy="8" r="1.2" />
		<circle cx="12.5" cy="8" r="1.2" />
	</svg>
);

interface Props {
	file: FileItem;
	selected: boolean;
	onSelect: () => void;
	/** Контекстное меню: правый клик по карточке или кнопка «…». */
	onMenu: (anchor: ContextMenuAnchor) => void;
}

export function FileCard({ file, selected, onSelect, onMenu }: Props) {
	return (
		<div
			className={`${s.card} ${selected ? s.selected : ""}`}
			onClick={onSelect}
			onContextMenu={(e) => {
				e.preventDefault();
				onMenu(anchorFromPointer(e));
			}}
		>
			{/* кнопка дублирует правый клик: на тач-устройствах его нет,
			    а с клавиатуры до меню иначе не добраться */}
			<button
				type="button"
				className={s.menuBtn}
				aria-label={`Действия с файлом «${file.name}»`}
				title="Действия"
				onClick={(e) => {
					e.stopPropagation();
					onMenu(anchorFromElement(e.currentTarget));
				}}
			>
				{MENU_ICON}
			</button>

			<div className={`${s.thumb} ${THUMB_CLASS[file.type]}`}>
				{FILE_ICONS[file.type]}
			</div>
			<div className={s.name}>{file.name}</div>
			<div className={s.size}>{file.size}</div>
			<span
				className={`${s.badge} ${file.access === "public" ? s.badgePub : s.badgePriv}`}
			>
				{file.access === "public" ? "Общий" : "Личный"}
			</span>
		</div>
	);
}
