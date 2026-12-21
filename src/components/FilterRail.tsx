import type { Category, CategoryId } from '../data/courses'
import { lengthOptions } from '../data/filters'
import type { CategoryFilter, LengthFilter, LevelFilter } from '../data/filters'

interface FilterRailProps {
  categories: Category[]
  categoryCounts: Map<CategoryId, number>
  totalCount: number
  category: CategoryFilter
  onCategoryChange: (value: CategoryFilter) => void
  level: LevelFilter
  onLevelChange: (value: LevelFilter) => void
  length: LengthFilter
  onLengthChange: (value: LengthFilter) => void
  hasFilters: boolean
  onReset: () => void
}

const levels: LevelFilter[] = ['all', 'Beginner', 'Intermediate', 'Advanced']
const levelSteps: Record<LevelFilter, number> = { all: 0, Beginner: 1, Intermediate: 2, Advanced: 3 }

export function FilterRail({
  categories,
  categoryCounts,
  totalCount,
  category,
  onCategoryChange,
  level,
  onLevelChange,
  length,
  onLengthChange,
  hasFilters,
  onReset,
}: FilterRailProps) {
  return (
    <aside className="rail" aria-label="Filters">
      <div className="rail-head">
        <h2>Filters</h2>
        <button type="button" className="rail-reset" onClick={onReset} disabled={!hasFilters}>
          Reset
        </button>
      </div>

      <section className="facet" aria-labelledby="facet-topic">
        <h3 id="facet-topic">Topic</h3>
        <div className="facet-options" role="group" aria-labelledby="facet-topic">
          <button
            type="button"
            className="facet-option"
            aria-pressed={category === 'all'}
            onClick={() => onCategoryChange('all')}
          >
            <span>All topics</span>
            <span className="facet-count">{totalCount}</span>
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              className="facet-option"
              data-category={item.id}
              aria-pressed={category === item.id}
              onClick={() => onCategoryChange(item.id)}
            >
              <span>
                <i className="facet-swatch" aria-hidden="true" />
                {item.label}
              </span>
              <span className="facet-count">{categoryCounts.get(item.id) ?? 0}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="facet" aria-labelledby="facet-level">
        <h3 id="facet-level">Level</h3>
        <div className="facet-options" role="group" aria-labelledby="facet-level">
          {levels.map((item) => (
            <button
              key={item}
              type="button"
              className="facet-option"
              aria-pressed={level === item}
              onClick={() => onLevelChange(item)}
            >
              <span>
                {item !== 'all' && (
                  <span className="level-meter" data-steps={levelSteps[item]} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                {item === 'all' ? 'Any level' : item}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="facet" aria-labelledby="facet-length">
        <h3 id="facet-length">Length</h3>
        <div className="facet-options" role="group" aria-labelledby="facet-length">
          {lengthOptions.map((item) => (
            <button
              key={item.id}
              type="button"
              className="facet-option"
              aria-pressed={length === item.id}
              onClick={() => onLengthChange(item.id)}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>
    </aside>
  )
}
