import { useEffect, useId, useMemo, useRef, useState } from 'react'

function optionId(listId, index) {
  return `${listId}-option-${index}`
}

export default function FilterSelect({
  id,
  name,
  options,
  value,
  required = true,
  placeholder = 'Choose one',
  onChange,
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const listId = `${fieldId}-list`
  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(value)
  const [activeIndex, setActiveIndex] = useState(0)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const browsing = !needle || needle === value.trim().toLowerCase()
    if (browsing) return options
    return options.filter((option) => option.toLowerCase().includes(needle))
  }, [options, query, value])

  const syncValidity = (nextValue) => {
    const input = inputRef.current
    if (!input) return
    input.setCustomValidity(
      required && !options.includes(nextValue) ? 'Choose one from the list.' : '',
    )
  }

  const commit = (option) => {
    onChange(option)
    setQuery(option)
    setOpen(false)
    syncValidity(option)
  }

  const commitOrRevert = (nextQuery) => {
    const match = options.find(
      (option) => option.toLowerCase() === nextQuery.trim().toLowerCase(),
    )
    if (match) {
      commit(match)
      return
    }
    setQuery(value)
    syncValidity(value)
  }

  const openList = () => {
    setOpen(true)
    setQuery(value)
    setActiveIndex(Math.max(0, options.findIndex((option) => option === value)))
  }

  useEffect(() => {
    if (!open) setQuery(value)
  }, [open, value])

  useEffect(() => {
    syncValidity(value)
  }, [options, required, value])

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        commitOrRevert(query)
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, query, value, options])

  useEffect(() => {
    if (!open) return
    const active = listRef.current?.querySelector('[aria-selected="true"]')
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, filtered, open])

  const moveActive = (direction) => {
    if (!filtered.length) return
    setActiveIndex((current) => {
      const next = current + direction
      if (next < 0) return filtered.length - 1
      if (next >= filtered.length) return 0
      return next
    })
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      moveActive(1)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      moveActive(-1)
      return
    }

    if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (filtered[activeIndex]) commit(filtered[activeIndex])
      return
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setQuery(value)
      setOpen(false)
      return
    }

    if (event.key === 'Tab' && open) {
      commitOrRevert(query)
      setOpen(false)
    }
  }

  return (
    <div className={`filter-select${open ? ' is-open' : ''}`} ref={rootRef}>
      <input
        ref={inputRef}
        id={fieldId}
        name={name}
        type="text"
        role="combobox"
        autoComplete="off"
        spellCheck="false"
        required={required}
        placeholder={placeholder}
        value={open ? query : value}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && filtered[activeIndex] ? optionId(listId, activeIndex) : undefined
        }
        onFocus={() => {
          openList()
          requestAnimationFrame(() => inputRef.current?.select())
        }}
        onClick={() => {
          if (!open) openList()
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
          setActiveIndex(0)
        }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (rootRef.current?.contains(event.relatedTarget)) return
          commitOrRevert(query)
          setOpen(false)
        }}
      />
      <button
        className="filter-select__toggle"
        type="button"
        tabIndex={-1}
        aria-label={open ? 'Close options' : 'Show options'}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (open) {
            commitOrRevert(query)
            setOpen(false)
            return
          }
          inputRef.current?.focus()
          openList()
        }}
      />
      {open ? (
        <ul className="filter-select__list" id={listId} role="listbox" ref={listRef}>
          {filtered.length ? (
            filtered.map((option, index) => (
              <li
                key={option}
                id={optionId(listId, index)}
                role="option"
                aria-selected={index === activeIndex}
                className={index === activeIndex ? 'is-active' : ''}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => commit(option)}
              >
                {option}
              </li>
            ))
          ) : (
            <li className="filter-select__empty" role="presentation">
              No match
            </li>
          )}
        </ul>
      ) : null}
    </div>
  )
}
