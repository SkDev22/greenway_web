/**
 * Hidden "company" field that people never see but form-filling bots tend to complete.
 * Server actions treat a filled value as a bot (see HONEYPOT in app/actions.ts).
 * Hidden from screen readers and skipped by Tab, so it never affects real visitors.
 */
export function Honeypot({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Company
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          {...(onChange ? { value: value ?? "", onChange: (e) => onChange(e.target.value) } : {})}
        />
      </label>
    </div>
  );
}
