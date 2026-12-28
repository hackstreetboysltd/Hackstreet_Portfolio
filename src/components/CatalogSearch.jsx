export default function CatalogSearch({ value, onChange, label }) {
  return (
    <label className="catalog-search">
      <svg
        className="catalog-search__icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search"
        aria-label={label}
        autoComplete="off"
      />
    </label>
  )
}
