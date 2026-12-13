/* eslint-disable */
// @ts-nocheck
function LanguageSwitcher() {
  const { language, setLanguage } = useLocale();
  const options: { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'pa', label: 'ਪੰਜਾਬੀ' },
    { value: 'hi', label: 'हिन्दी' },
  ];
  return (
    <div className="language-switcher" aria-label="Language">
      {options.map((item, index) => (
        <span key={item.value}>
          <button
            className={language === item.value ? 'language-current' : ''}
            type="button"
            aria-pressed={language === item.value}
            onClick={() => setLanguage(item.value)}
          >
            {item.label}
          </button>
          {index < options.length - 1 ? <span aria-hidden="true"> · </span> : null}
        </span>
      ))}
    </div>
  );
}
