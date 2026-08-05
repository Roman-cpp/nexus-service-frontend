import { useEffect, useMemo, useRef, useState } from "react";
import c from "./ChatPage.module.css";

/** Идентификатор текущего пользователя — до подключения сессии это заглушка. */
const CURRENT_USER_ID = "me";

const MONTHS_GENITIVE = [
	"января",
	"февраля",
	"марта",
	"апреля",
	"мая",
	"июня",
	"июля",
	"августа",
	"сентября",
	"октября",
	"ноября",
	"декабря",
];

/** Сообщения одного автора внутри этого интервала склеиваются в блок. */
const GROUPING_WINDOW_MS = 5 * 60 * 1000;

type ChatMember = {
	id: string;
	name: string;
};

type ChatGroup = {
	id: string;
	name: string;
	members: ChatMember[];
	unread: number;
};

type ChatMessage = {
	id: string;
	groupId: string;
	authorId: string;
	authorName: string;
	text: string;
	createdAt: string;
};

/** Элемент ленты: либо разделитель дня, либо сообщение. */
type FeedItem =
	| { kind: "day"; key: string; label: string }
	| { kind: "message"; key: string; message: ChatMessage; showAuthor: boolean };

function hoursAgo(hours: number): string {
	return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

/** Заглушки вместо серверных данных — страница пока только шаблон. */
const MOCK_GROUPS: ChatGroup[] = [
	{
		id: "team",
		name: "Команда Nexus",
		unread: 2,
		members: [
			{ id: CURRENT_USER_ID, name: "Вы" },
			{ id: "u1", name: "Мария Ковалёва" },
			{ id: "u2", name: "Артём Лебедев" },
			{ id: "u3", name: "Игорь Смирнов" },
		],
	},
	{
		id: "infra",
		name: "Инфраструктура",
		unread: 0,
		members: [
			{ id: CURRENT_USER_ID, name: "Вы" },
			{ id: "u2", name: "Артём Лебедев" },
			{ id: "u4", name: "Дина Хабибулина" },
		],
	},
	{
		id: "duty",
		name: "Дежурства",
		unread: 0,
		members: [
			{ id: CURRENT_USER_ID, name: "Вы" },
			{ id: "u1", name: "Мария Ковалёва" },
			{ id: "u3", name: "Игорь Смирнов" },
			{ id: "u4", name: "Дина Хабибулина" },
		],
	},
];

const MOCK_MESSAGES: ChatMessage[] = [
	{
		id: "m1",
		groupId: "team",
		authorId: "u1",
		authorName: "Мария Ковалёва",
		text: "Всем привет! Собрал заметки по прошлому спринту.",
		createdAt: hoursAgo(27),
	},
	{
		id: "m2",
		groupId: "team",
		authorId: CURRENT_USER_ID,
		authorName: "Вы",
		text: "Отлично, посмотрю сегодня вечером.",
		createdAt: hoursAgo(26),
	},
	{
		id: "m3",
		groupId: "team",
		authorId: "u2",
		authorName: "Артём Лебедев",
		text: "Я подкинул правки в вёрстку календаря, гляньте.",
		createdAt: hoursAgo(3),
	},
	{
		id: "m4",
		groupId: "team",
		authorId: "u2",
		authorName: "Артём Лебедев",
		text: "И ещё поправил тёмную тему — контраст был низковат.",
		createdAt: hoursAgo(3),
	},
	{
		id: "m5",
		groupId: "team",
		authorId: "u1",
		authorName: "Мария Ковалёва",
		text: "Спасибо! Тогда завтра на созвоне обсудим релиз.",
		createdAt: hoursAgo(1),
	},
	{
		id: "m6",
		groupId: "infra",
		authorId: "u4",
		authorName: "Дина Хабибулина",
		text: "Ночью прошёл бэкап, ошибок нет.",
		createdAt: hoursAgo(6),
	},
	{
		id: "m7",
		groupId: "infra",
		authorId: CURRENT_USER_ID,
		authorName: "Вы",
		text: "Принято, спасибо.",
		createdAt: hoursAgo(5),
	},
];

function getAvatarColor(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++) {
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	}
	return `hsl(${Math.abs(hash) % 360} 60% 45%)`;
}

function getInitials(name: string): string {
	return name
		.split(" ")
		.slice(0, 2)
		.map((part) => part.charAt(0).toUpperCase())
		.join("");
}

function toDayKey(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

function formatTime(date: Date): string {
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${hours}:${minutes}`;
}

function formatDayLabel(date: Date): string {
	const now = new Date();
	const yesterday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() - 1,
	);

	if (toDayKey(date) === toDayKey(now)) return "Сегодня";
	if (toDayKey(date) === toDayKey(yesterday)) return "Вчера";

	const label = `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
	return date.getFullYear() === now.getFullYear()
		? label
		: `${label} ${date.getFullYear()}`;
}

function formatMembers(count: number): string {
	const mod10 = count % 10;
	const mod100 = count % 100;
	if (mod10 === 1 && mod100 !== 11) return `${count} участник`;
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
		return `${count} участника`;
	return `${count} участников`;
}

/** Разворачивает список сообщений в ленту с разделителями дней. */
function buildFeed(messages: ChatMessage[]): FeedItem[] {
	const feed: FeedItem[] = [];
	let prev: ChatMessage | null = null;

	for (const message of messages) {
		const date = new Date(message.createdAt);
		const prevDate = prev ? new Date(prev.createdAt) : null;
		const isNewDay = !prevDate || toDayKey(prevDate) !== toDayKey(date);

		if (isNewDay) {
			feed.push({
				kind: "day",
				key: `day-${toDayKey(date)}`,
				label: formatDayLabel(date),
			});
		}

		const isSameAuthorBlock =
			!isNewDay &&
			prev !== null &&
			prevDate !== null &&
			prev.authorId === message.authorId &&
			date.getTime() - prevDate.getTime() < GROUPING_WINDOW_MS;

		feed.push({
			kind: "message",
			key: message.id,
			message,
			showAuthor: !isSameAuthorBlock,
		});

		prev = message;
	}

	return feed;
}

function BackIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M10 3L5 8l5 5" />
		</svg>
	);
}

function SearchIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="7" cy="7" r="4.5" />
			<path d="M10.5 10.5L14 14" />
		</svg>
	);
}

function SendIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 8l12-5.5L9.5 14 8 9l-6-1z" />
		</svg>
	);
}

function ChatGlyph() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2.5 3.5h11a1 1 0 011 1v6a1 1 0 01-1 1H6l-3.5 2.5v-2.5h-.5a1 1 0 01-1-1v-6a1 1 0 011-1z" />
		</svg>
	);
}

export function ChatPage() {
	const [groups, setGroups] = useState<ChatGroup[]>(MOCK_GROUPS);
	const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
	const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
	const [search, setSearch] = useState("");
	const [draft, setDraft] = useState("");

	const feedRef = useRef<HTMLDivElement>(null);
	const composerRef = useRef<HTMLTextAreaElement>(null);

	const activeGroup = groups.find((g) => g.id === activeGroupId) ?? null;

	const visibleGroups = useMemo(() => {
		const query = search.trim().toLowerCase();
		if (!query) return groups;
		return groups.filter((g) => g.name.toLowerCase().includes(query));
	}, [groups, search]);

	const groupMessages = useMemo(
		() =>
			messages
				.filter((m) => m.groupId === activeGroupId)
				.sort(
					(a, b) =>
						new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
				),
		[messages, activeGroupId],
	);

	const feed = useMemo(() => buildFeed(groupMessages), [groupMessages]);

	/** Последнее сообщение чата — превью в списке слева. */
	const getPreview = (groupId: string): ChatMessage | null => {
		const groupFeed = messages.filter((m) => m.groupId === groupId);
		return groupFeed.length > 0 ? groupFeed[groupFeed.length - 1] : null;
	};

	// Лента всегда прокручена к последнему сообщению.
	useEffect(() => {
		const feedEl = feedRef.current;
		if (!feedEl || feed.length === 0) return;
		feedEl.scrollTop = feedEl.scrollHeight;
	}, [feed]);

	const handleSelectGroup = (groupId: string) => {
		setActiveGroupId(groupId);
		setDraft("");
		setGroups((prev) =>
			prev.map((g) => (g.id === groupId ? { ...g, unread: 0 } : g)),
		);
	};

	const handleSend = async () => {
		const text = draft.trim();
		if (!text || !activeGroup) return;

		const message: ChatMessage = {
			id: crypto.randomUUID(),
			groupId: activeGroup.id,
			authorId: CURRENT_USER_ID,
			authorName: "Вы",
			text,
			createdAt: new Date().toISOString(),
		};

		setMessages((prev) => [...prev, message]);
		setDraft("");

		const composer = composerRef.current;
		if (composer) composer.style.height = "auto";
	};

	/** Enter отправляет, Shift+Enter — перенос строки. */
	const handleComposerKeyDown = (
		e: React.KeyboardEvent<HTMLTextAreaElement>,
	) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	const handleComposerInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
		setDraft(e.target.value);
		e.target.style.height = "auto";
		e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
	};

	return (
		<div className={`${c.page} ${activeGroup ? c.pageThreadOpen : ""}`}>
			<aside className={c.groups}>
				<div className={c.groupsHeader}>
					<span className={c.groupsTitle}>Чаты</span>
					<button type="button" className={c.newGroupBtn}>
						+ Создать
					</button>
				</div>

				<div className={c.searchRow}>
					<span className={c.searchIcon}>
						<SearchIcon />
					</span>
					<input
						className={c.searchInput}
						type="search"
						placeholder="Поиск чата..."
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</div>

				<div className={c.groupList}>
					{visibleGroups.length === 0 ? (
						<div className={c.groupsEmpty}>Ничего не найдено</div>
					) : (
						visibleGroups.map((group) => {
							const preview = getPreview(group.id);

							return (
								<button
									key={group.id}
									type="button"
									className={`${c.groupRow} ${group.id === activeGroupId ? c.groupRowActive : ""}`}
									onClick={() => handleSelectGroup(group.id)}
								>
									<span
										className={c.groupAvatar}
										style={{ background: getAvatarColor(group.name) }}
									>
										{getInitials(group.name)}
									</span>
									<span className={c.groupInfo}>
										<span className={c.groupTopLine}>
											<span className={c.groupName}>{group.name}</span>
											{preview && (
												<span className={c.groupTime}>
													{formatTime(new Date(preview.createdAt))}
												</span>
											)}
										</span>
										<span className={c.groupBottomLine}>
											<span className={c.groupPreview}>
												{preview
													? `${preview.authorName}: ${preview.text}`
													: "Нет сообщений"}
											</span>
											{group.unread > 0 && (
												<span className={c.unreadBadge}>{group.unread}</span>
											)}
										</span>
									</span>
								</button>
							);
						})
					)}
				</div>
			</aside>

			<section className={c.thread}>
				{!activeGroup ? (
					<div className={c.placeholder}>
						<span className={c.placeholderIcon}>
							<ChatGlyph />
						</span>
						Выберите чат слева, чтобы открыть переписку
					</div>
				) : (
					<>
						<header className={c.threadHeader}>
							<button
								type="button"
								className={c.backBtn}
								onClick={() => setActiveGroupId(null)}
								aria-label="К списку чатов"
							>
								<BackIcon />
							</button>
							<span
								className={c.threadAvatar}
								style={{ background: getAvatarColor(activeGroup.name) }}
							>
								{getInitials(activeGroup.name)}
							</span>
							<span className={c.threadInfo}>
								<span className={c.threadName}>{activeGroup.name}</span>
								<span className={c.threadMembers}>
									{formatMembers(activeGroup.members.length)}
								</span>
							</span>
							<span className={c.memberStack}>
								{activeGroup.members.slice(0, 4).map((member) => (
									<span
										key={member.id}
										className={c.memberChip}
										style={{ background: getAvatarColor(member.name) }}
										title={member.name}
									>
										{getInitials(member.name)}
									</span>
								))}
							</span>
						</header>

						<div className={c.feed} ref={feedRef}>
							{feed.length === 0 ? (
								<div className={c.feedEmpty}>
									Сообщений пока нет — напишите первым
								</div>
							) : (
								feed.map((item) => {
									if (item.kind === "day") {
										return (
											<div key={item.key} className={c.daySeparator}>
												<span className={c.dayLabel}>{item.label}</span>
											</div>
										);
									}

									const { message, showAuthor } = item;
									const isOwn = message.authorId === CURRENT_USER_ID;

									return (
										<div
											key={item.key}
											className={[
												c.messageRow,
												isOwn ? c.messageRowOwn : "",
												showAuthor ? "" : c.messageRowStacked,
											]
												.filter(Boolean)
												.join(" ")}
										>
											{!isOwn &&
												(showAuthor ? (
													<span
														className={c.messageAvatar}
														style={{
															background: getAvatarColor(message.authorName),
														}}
													>
														{getInitials(message.authorName)}
													</span>
												) : (
													<span className={c.messageAvatarSpacer} />
												))}

											<div className={c.bubbleWrap}>
												{!isOwn && showAuthor && (
													<span className={c.messageAuthor}>
														{message.authorName}
													</span>
												)}
												<div className={c.bubble}>
													<span className={c.bubbleText}>{message.text}</span>
													<span className={c.bubbleTime}>
														{formatTime(new Date(message.createdAt))}
													</span>
												</div>
											</div>
										</div>
									);
								})
							)}
						</div>

						<div className={c.composer}>
							<textarea
								ref={composerRef}
								className={c.composerInput}
								placeholder="Написать сообщение..."
								value={draft}
								onChange={handleComposerInput}
								onKeyDown={handleComposerKeyDown}
								rows={1}
							/>
							<button
								type="button"
								className={c.sendBtn}
								onClick={handleSend}
								disabled={!draft.trim()}
								aria-label="Отправить сообщение"
							>
								<SendIcon />
							</button>
						</div>
					</>
				)}
			</section>
		</div>
	);
}
