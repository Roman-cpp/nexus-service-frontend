import type { User } from "./user.type";

/**
 * Срок жизни выданного кода подтверждения. Сам код приходит только письмом —
 * здесь лишь то, что нужно интерфейсу: когда он протухнет и когда можно
 * запросить следующий.
 */
export interface CodeChallenge {
	expiresAt: Date;
	resendAfterAt: Date;
}

/**
 * Результат входа. Размеченное объединение, а не флаг с опциональным
 * пользователем: до ввода второго фактора данных пользователя нет вовсе,
 * и типы не должны делать вид, что они могут быть.
 */
export type LoginOutcome =
	| { mfaRequired: false; user: User }
	| { mfaRequired: true; challenge: CodeChallenge };
