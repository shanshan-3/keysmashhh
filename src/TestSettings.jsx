import {
  CUSTOM_TEXT_LIMIT,
  DURATIONS,
  WORD_COUNTS,
} from "./practiceSettings.js";

export function formatPhoneSettingsSummary({
  missed,
  missedCount,
  custom,
  weak,
  endsOn,
  duration,
  wordCount,
  customDuration,
  punctuation,
  numbers,
}) {
  if (missed) {
    return `${missedCount} ${missedCount === 1 ? "word" : "words"} you missed`;
  }
  if (custom) {
    return `${customDuration} seconds, Custom`;
  }
  const limit =
    endsOn === "words" ? `${wordCount} words` : `${duration} seconds`;
  if (weak) {
    return `${limit}, Weak keys`;
  }
  const parts = [limit, "Standard"];
  if (punctuation) parts.push("punctuation");
  if (numbers) parts.push("numbers");
  return parts.join(", ");
}

export function CustomTextEditor({
  draft,
  onDraftChange,
  error,
  status,
  onApply,
}) {
  return (
    <div className="custom-editor">
      <label htmlFor="custom-text">Your practice text</label>
      <textarea
        id="custom-text"
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
        aria-describedby="custom-text-count"
        aria-invalid={!!error}
      />
      <p id="custom-text-count">
        {draft.length.toLocaleString()} of {CUSTOM_TEXT_LIMIT.toLocaleString()}{" "}
        characters
      </p>
      {error && <p role="alert">{error}</p>}
      <p role="status" aria-live="polite">
        {status}
      </p>
      <button type="button" className="button primary" onClick={onApply}>
        Use this text
      </button>
    </div>
  );
}

// Shared test settings controls used by both the desktop bar and phone panel.
export default function TestSettings({
  variant = "bar",
  missed,
  custom,
  standard,
  textSource,
  endsOn,
  barWords,
  duration,
  wordCount,
  customDuration,
  punctuation,
  numbers,
  onChooseSource,
  onChooseEndsOn,
  onChooseLimit,
  onToggleTextOption,
  customDraft,
  onCustomDraftChange,
  customError,
  customSetupStatus,
  onApplyCustomText,
}) {
  const isPanel = variant === "panel";
  const legendClass = isPanel ? undefined : "sr-only";

  return (
    <>
      <fieldset>
        <legend className={legendClass}>Text</legend>
        <div className="segmented">
          {[
            ["words", "Standard"],
            ["weak", "Weak keys"],
            ["custom", "Custom"],
          ].map(([source, name]) => (
            <button
              key={source}
              type="button"
              aria-pressed={!missed && textSource === source}
              onClick={() => onChooseSource(source)}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      {isPanel && custom && (
        <CustomTextEditor
          draft={customDraft}
          onDraftChange={onCustomDraftChange}
          error={customError}
          status={customSetupStatus}
          onApply={onApplyCustomText}
        />
      )}
      {!custom && (
        <fieldset>
          <legend className={legendClass}>Test ends on</legend>
          <div className="segmented">
            {[
              ["time", "Time"],
              ["words", "Words"],
            ].map(([value, name]) => (
              <button
                key={value}
                type="button"
                aria-pressed={!missed && endsOn === value}
                onClick={() => onChooseEndsOn(value)}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className={legendClass}>
          {barWords ? "Word count" : "Time limit"}
        </legend>
        <div className="segmented">
          {(barWords ? WORD_COUNTS : DURATIONS).map((amount) => (
            <button
              key={amount}
              type="button"
              aria-pressed={
                !missed &&
                amount ===
                  (barWords ? wordCount : custom ? customDuration : duration)
              }
              onClick={() => onChooseLimit(amount)}
            >
              {amount}
              {!barWords && <span>s</span>}
            </button>
          ))}
        </div>
      </fieldset>
      {(standard || missed) && (
        <fieldset>
          <legend className={legendClass}>
            {isPanel ? "Extras" : "Text options"}
          </legend>
          <div className="segmented segmented-multi">
            <button
              type="button"
              aria-pressed={!missed && punctuation}
              onClick={() => onToggleTextOption("punctuation")}
            >
              Punctuation
            </button>
            <button
              type="button"
              aria-pressed={!missed && numbers}
              onClick={() => onToggleTextOption("numbers")}
            >
              Numbers
            </button>
          </div>
        </fieldset>
      )}
    </>
  );
}
