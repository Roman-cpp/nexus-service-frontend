/*
 * Исходники, конфиги и структурированные данные — всё, что осмысленно
 * читать с подсветкой. От `isTextFile` отличается только этим: показываются
 * оба вида одинаково, но у кода своя иконка и своя грамматика.
 *
 * Список заведомо неполный, и это нормально: последнее слово всё равно за
 * сервером — он смотрит на сами байты. Расширения нужны, чтобы выбрать
 * иконку и не гонять заведомо двоичный файл в текстовую модалку.
 */
const CODE_EXTENSION =
	/\.(json|jsonc|json5|ya?ml|toml|ini|cfg|conf|properties|env|xml|xsl|svg|html?|css|s[ac]ss|less|jsx?|mjs|cjs|tsx?|mts|cts|vue|svelte|astro|go|rs|py|rb|php|java|kt|kts|swift|scala|clj|ex|exs|erl|hs|lua|pl|r|dart|c|h|cpp|cc|cxx|hpp|cs|fs|sql|sh|bash|zsh|fish|ps1|bat|cmd|make|mk|cmake|gradle|tf|tfvars|hcl|proto|graphql|gql|patch|diff|csv|tsv)$/i;

/*
 * Файлы, у которых имя целиком и есть тип: расширения нет, а содержимое
 * заведомо текстовое. Сюда же — точечные конфиги вроде `.gitignore`.
 */
const CODE_FILENAME =
	/^(dockerfile|makefile|rakefile|gemfile|procfile|justfile|vagrantfile|jenkinsfile|cmakelists\.txt|readme|license|licence|authors|changelog|contributing|notice|codeowners|\.[a-z0-9_-]+(rc|ignore|config|attributes|modules|env)?)$/i;

export function isCodeFile(fileName: string): boolean {
	if (CODE_EXTENSION.test(fileName)) return true;

	// Путь сюда отрезаем по последнему разделителю: имя может приехать
	// вместе с ним, а решает всё равно только сам файл.
	const base = fileName.split(/[\\/]/).pop() ?? fileName;
	return CODE_FILENAME.test(base);
}
