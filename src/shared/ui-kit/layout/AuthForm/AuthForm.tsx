import {
	type ButtonHTMLAttributes,
	type FormHTMLAttributes,
	type InputHTMLAttributes,
	type ReactNode,
	useId,
	useState,
} from "react";
import { EyeIcon, EyeOffIcon, LockIcon } from "../auth-icons";
import s from "./AuthForm.module.css";

export function AuthForm(props: FormHTMLAttributes<HTMLFormElement>) {
	return <form className={s.form} noValidate {...props} />;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
	label: string;
	/** Иконка слева внутри поля. */
	icon?: ReactNode;
	/** Действие справа от подписи — например, «Забыли пароль?». */
	labelAction?: ReactNode;
}

export function AuthTextField({
	label,
	icon,
	labelAction,
	className,
	...rest
}: FieldProps) {
	const id = useId();

	return (
		<div className={s.field}>
			<div className={s.labelRow}>
				<label className={s.label} htmlFor={id}>
					{label}
				</label>
				{labelAction}
			</div>

			<div className={s.inputWrap}>
				{icon && <span className={s.inputIcon}>{icon}</span>}
				<input
					id={id}
					className={[s.input, icon ? s.inputWithIcon : "", className]
						.filter(Boolean)
						.join(" ")}
					{...rest}
				/>
			</div>
		</div>
	);
}

/**
 * Поле пароля с переключателем видимости. Состояние показа держится внутри:
 * наружу оно не нужно ни одной из форм, а хранение его в странице заставляло
 * бы дублировать один и тот же useState на каждом экране.
 */
export function AuthPasswordField({ label, labelAction, ...rest }: FieldProps) {
	const [visible, setVisible] = useState(false);
	const id = useId();

	return (
		<div className={s.field}>
			<div className={s.labelRow}>
				<label className={s.label} htmlFor={id}>
					{label}
				</label>
				{labelAction}
			</div>

			<div className={s.inputWrap}>
				<span className={s.inputIcon}>
					<LockIcon />
				</span>
				<input
					id={id}
					className={`${s.input} ${s.inputWithIcon}`}
					type={visible ? "text" : "password"}
					{...rest}
				/>
				<button
					type="button"
					className={s.eyeBtn}
					onClick={() => setVisible((prev) => !prev)}
					aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
				>
					{visible ? <EyeOffIcon /> : <EyeIcon />}
				</button>
			</div>
		</div>
	);
}

/**
 * Сообщение об ошибке формы. role="alert" — скринридер обязан озвучить его
 * сразу: иначе про неверный код узнают только зрячие пользователи.
 */
export function AuthError({ children }: { children: ReactNode }) {
	if (!children) return null;
	return (
		<p className={s.error} role="alert">
			{children}
		</p>
	);
}

/** Пояснение над формой — например, на какой адрес ушёл код. */
export function AuthNotice({ children }: { children: ReactNode }) {
	return <p className={s.notice}>{children}</p>;
}

interface SubmitProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	loading?: boolean;
}

export function AuthSubmit({ loading, children, ...rest }: SubmitProps) {
	return (
		<button
			type="submit"
			className={`${s.submitBtn} ${loading ? s.submitBtnLoading : ""}`}
			disabled={loading || rest.disabled}
			{...rest}
		>
			{loading ? <Spinner /> : children}
		</button>
	);
}

/** Текстовая кнопка: «отправить код ещё раз», «изменить адрес». */
export function AuthTextButton({
	children,
	...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
	return (
		<button type="button" className={s.textBtn} {...rest}>
			{children}
		</button>
	);
}

function Spinner() {
	return (
		// role="status": у голого span нет роли, и aria-label к нему не применяется
		<span className={s.spinner} role="status" aria-label="Загрузка">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="12" r="9" />
			</svg>
		</span>
	);
}
