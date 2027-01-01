import { useEffect, useId, useRef, useState } from 'react'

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
  const buttonRef = useRef(null)
  const listRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const openList = () => {
    setOpen(true)
    setActiveIndex(Math.max(0, options.findIndex((option) => option === value)))
  }

  const closeList = () => {
    setOpen(false)
  }

  const commit = (option) => {
    onChange(option)
    setOpen(false)
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) closeList()
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    const active = listRef.current?.querySelector('[aria-selected="true"]')
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const moveActive = (direction) => {
    if (!options.length) return
    setActiveIndex((current) => {
      const next = current + direction
      if (next < 0) return options.length - 1
      if (next >= options.length) return 0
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

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      if (options[activeIndex]) commit(options[activeIndex])
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeList()
      return
    }

    if (event.key === 'Tab' && open) closeList()
  }

  return (
    <div className={`filter-select${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        id={fieldId}
        className={`filter-select__button${value ? '' : ' is-placeholder'}`}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-required={required || undefined}
        aria-activedescendant={open && options[activeIndex] ? optionId(listId, activeIndex) : undefined}
        onClick={() => {
          if (open) closeList()
          else openList()
        }}
        onKeyDown={handleKeyDown}
      >
        {value || placeholder}
      </button>
      <input
        className="filter-select__validator"
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={value}
        required={required}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault()
          const firstInvalid = event.currentTarget.form?.querySelector(':invalid')
          if (firstInvalid !== event.currentTarget) return
          requestAnimationFrame(() => {
            buttonRef.current?.focus()
            openList()
          })
        }}
      />
      {open ? (
        <ul className="filter-select__list" id={listId} role="listbox" ref={listRef}>
          {options.map((option, index) => (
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
          ))}
        </ul>
      ) : null}
    </div>
  )
}
