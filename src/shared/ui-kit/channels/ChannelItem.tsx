import s from "./Channels.module.css";

interface Props {
	label: string;
	value: string;
	/** Куда ведет значение: tel:, mailto:, ссылка; null — только текст. */
	href: string | null;
	/** Открывать в новой вкладке (мессенджеры, карты). */
	external?: boolean;
	/** Отдельная подпись-ссылка рядом со значением («На карте»). */
	actionLabel?: string;
	onCopy: () => void;
}

/** Строка канала связи в карточке: метка, значение-ссылка, «скопировать». */
export function ChannelItem({
	label,
	value,
	href,
	external = false,
	actionLabel,
	onCopy,
}: Props) {
	const linkProps = external
		? { target: "_blank", rel: "noopener noreferrer" }
		: {};
	return (
		<li className={s.item}>
			<span className={s.itemLabel}>{label}</span>
			<span className={s.itemValue}>
				{href && !actionLabel ? (
					<a href={href} {...linkProps}>
						{value}
					</a>
				) : (
					value
				)}
				{href && actionLabel && (
					<a className={s.itemAction} href={href} {...linkProps}>
						{actionLabel}
					</a>
				)}
			</span>
			<button
				type="button"
				className={s.copyBtn}
				onClick={onCopy}
				aria-label={`Скопировать ${value}`}
				title="Скопировать"
			>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
					<path d="M10.5 5.5V3.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2" />
				</svg>
			</button>
		</li>
	);
}

/** Список строк каналов. */
export function ChannelItems({ children }: { children: React.ReactNode }) {
	return <ul className={s.list}>{children}</ul>;
}
