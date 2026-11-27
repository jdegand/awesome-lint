import {lintRule} from 'unified-lint-rule';
import {visit} from 'unist-util-visit';

const DEFAULT_PUNCTUATIONS = '！!~～.。,，·?？';

const checkRepeatedPunctuation = (node, file, punctuations) => {
	let previousChar = null;
	let previousNode = null;

	visit(node, child => {
		if (child.type === 'inlineCode') {
			// Reset sequence across inline code so characters before and after it aren't treated as adjacent
			previousChar = '\u200B';
			previousNode = child;
			return 'skip';
		}

		if (child.type === 'text' && typeof child.value === 'string') {
			for (const [index, char] of [...child.value].entries()) {
				if (punctuations.includes(char) && char === previousChar) {
					const position = child.position
						? {
							start: {
								line: child.position.start.line,
								column: child.position.start.column + index,
								offset: child.position.start.offset === undefined ? undefined : child.position.start.offset + index,
							},
							end: {
								line: child.position.start.line,
								column: child.position.start.column + index + 1,
								offset: child.position.start.offset === undefined ? undefined : child.position.start.offset + index + 1,
							},
						}
						: (previousNode ?? child);

					file.message(`Should not repeat "${char}"`, position);
				}

				previousChar = char;
				previousNode = child;
			}
		}
	});
};

const noRepeatPunctuationRule = lintRule('remark-lint:no-repeat-punctuation', (ast, file, config = DEFAULT_PUNCTUATIONS) => {
	const punctuations = typeof config === 'string' ? config : DEFAULT_PUNCTUATIONS;

	visit(ast, ['paragraph', 'heading'], node => {
		checkRepeatedPunctuation(node, file, punctuations);
	});
});

export default noRepeatPunctuationRule;
