export default function ColorwayTabs({
  colorways,
  selectedId,
  onSelect,
  onAddNew,
  onEditColorway,
}) {
  return (
    <div className="flex flex-wrap gap-2 items-center border-b border-cream-border pb-3 mb-6">
      {colorways.map((cw) => {
        const isSelected = cw.id === selectedId;
        return (
          <button
            key={cw.id}
            type="button"
            onClick={() => onSelect(cw.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-3 transition-colors ${
              isSelected
                ? 'border-teal text-ink'
                : 'border-transparent text-ink-soft hover:text-ink'
            } ${!cw.active ? 'opacity-50' : ''}`}
          >
            {cw.name}
            {!cw.active && <span className="ml-1 text-xs">(inactive)</span>}
          </button>
        );
      })}

      <button
        type="button"
        onClick={onAddNew}
        className="px-4 py-2 text-sm font-medium text-teal hover:text-teal-dark border border-cream-border rounded-md ml-2"
      >
        + Add colorway
      </button>

      {selectedId && (
        <button
          type="button"
          onClick={() => onEditColorway(selectedId)}
          className="text-xs text-ink-soft hover:text-ink ml-auto underline"
        >
          Edit colorway
        </button>
      )}
    </div>
  );
}
