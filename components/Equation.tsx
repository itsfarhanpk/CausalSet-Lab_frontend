import katex from "katex";

type Props = { expression: string; displayMode?: boolean };

export function Equation({ expression, displayMode = false }: Props) {
  const html = katex.renderToString(expression, {
    displayMode,
    throwOnError: false,
    strict: "ignore",
  });
  return (
    <span
      className={displayMode ? "equation-display" : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
