import { CODE_FILE_NAME, CODE_LANGUAGE, CODE_LINES } from './codeSample';

/** The static code view: decorative markup only, nothing here is interactive. */
export function CodeEditor({ hidden }: { hidden: boolean }) {
  return (
    <div className="editor__view editor__view--code" aria-hidden={hidden || undefined} inert={hidden || undefined}>
      <div className="editor__breadcrumbs" aria-hidden="true">
        portfolio <span>›</span> src <span>›</span> {CODE_FILE_NAME}
      </div>

      <p className="visually-hidden">Decorative TypeScript snippet describing Charan Sai Yalla's engineering profile.</p>
      <div className="editor__code" aria-hidden="true">
        {CODE_LINES.map((tokens, index) => (
          <div className="editor__line" key={index}>
            <span className="editor__line-number">{index + 1}</span>
            <span className="editor__line-text">
              {tokens.map((token, tokenIndex) => (
                <span key={tokenIndex} className={`tok tok--${token.kind}`}>
                  {token.text}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>

      <div className="editor__statusbar" aria-hidden="true">
        <span className="editor__branch">main</span>
        <span>Ln {CODE_LINES.length}, Col 23</span>
        <span>UTF-8</span>
        <span>{CODE_LANGUAGE}</span>
      </div>
    </div>
  );
}
