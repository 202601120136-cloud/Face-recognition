import katex from "katex";

type KatexFormulaProps = {
  formula: string;
  display?: boolean;
  className?: string;
};

export function KatexFormula({ formula, display = false, className }: KatexFormulaProps) {
  let html = "";
  try {
    html = katex.renderToString(formula, {
      displayMode: display,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    html = `<code>${formula.replace(/</g, "&lt;")}</code>`;
  }
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
      aria-label={formula}
    />
  );
}
