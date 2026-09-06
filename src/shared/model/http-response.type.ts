// meta необязательна: помимо сырого ответа axios (там она есть всегда) этот
// тип переиспользуют api-функции сущностей как обёртку { data } над уже
// смаппленным доменным объектом — туда meta исходного ответа не пробрасывается.
export interface HttpSuccessResponse<T> {
	data: T;
	meta?: ApiMeta;
}

export interface HttpErrorResponse {
	error: HttpError;
	meta: ApiMeta;
}

interface HttpError {
	code: string;
	message: string;
	// открытый контекст ошибки, не привязанный к полю формы (сейчас бэкенд
	// его не заполняет — задел под будущий источник, вроде кода апстрима)
	details?: unknown;
	violations?: Violation[];
}

// Поле формы, не прошедшее проверку. Field — путь в snake_case, как он ушёл
// на бэкенд (например, "qty" или "legs.0.price"); пустая строка — межполевая
// ошибка, привязывать её к конкретному инпуту нельзя.
export interface Violation {
	field: string;
	message: string;
}

// Общая часть успеха и ошибки: request_id для тикета в поддержку достаётся
// одним и тем же путём независимо от исхода запроса — response.data.meta.request_id
// или error.response.data.meta.request_id в catch-ветке axios.
export interface ApiMeta {
	request_id?: string;
	timestamp: string;
}
