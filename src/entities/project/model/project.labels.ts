import type {
	ProjectColor,
	ProjectStatus,
	ProjectTaskPriority,
} from "./project.type";

/** Подписи — единственное место, где статусы и цвета переводятся на русский. */
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
	active: "Активный",
	paused: "На паузе",
	done: "Завершён",
	archived: "В архиве",
};

/** Порядок в переключателе статуса на странице проекта; архив — из меню. */
export const PROJECT_STATUS_OPTIONS: { value: ProjectStatus; label: string }[] =
	(["active", "paused", "done"] as const).map((value) => ({
		value,
		label: PROJECT_STATUS_LABEL[value],
	}));

export const PROJECT_COLOR_LABEL: Record<ProjectColor, string> = {
	gray: "Серый",
	blue: "Синий",
	green: "Зелёный",
	yellow: "Жёлтый",
	orange: "Оранжевый",
	red: "Красный",
	purple: "Фиолетовый",
};

/**
 * Цвет метки. Токенов под набор цветов в ui-kit нет; эти тона читаются и на
 * светлой, и на тёмной теме.
 */
export const PROJECT_COLOR_VALUE: Record<ProjectColor, string> = {
	gray: "#8a8f98",
	blue: "#3b82f6",
	green: "#22a06b",
	yellow: "#e2b203",
	orange: "#f07c2a",
	red: "#e5484d",
	purple: "#8e5cd9",
};

export const PROJECT_COLORS = Object.keys(
	PROJECT_COLOR_VALUE,
) as ProjectColor[];

export const PROJECT_TASK_PRIORITY_LABEL: Record<ProjectTaskPriority, string> =
	{
		low: "Низкий",
		normal: "Обычный",
		high: "Высокий",
	};

export const PROJECT_TASK_PRIORITY_OPTIONS: {
	value: ProjectTaskPriority;
	label: string;
}[] = (["high", "normal", "low"] as const).map((value) => ({
	value,
	label: PROJECT_TASK_PRIORITY_LABEL[value],
}));

/** Как CHECK в миграции 000008 и теги DTO на сервере. */
export const PROJECT_NAME_MAX = 200;
export const PROJECT_DESCRIPTION_MAX = 100_000;
export const PROJECT_TOPIC_NAME_MAX = 100;
export const PROJECT_TASK_TITLE_MAX = 200;
export const PROJECT_TASK_DESCRIPTION_MAX = 20_000;
