
import { useState, useEffect, useLayoutEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved === null) return initialValue
      const parsed = JSON.parse(saved)
      if (key.startsWith('nova-tech-entry-') && Array.isArray(parsed)) {
        const renamedAccounts = {
          'Cassa': 'Denaro in cassa',
          'Capitale netto': 'Patrimonio netto',
          'Trasporti su acquisti': 'Spese di trasporto',
          'Materiale di consumo c/acquisti': 'Materiali di consumo c/acquisti',
          "Macchine d'ufficio": 'Attrezzature informatiche',
        }
        return parsed.map(row => ({
          ...row,
          account: renamedAccounts[row.account] ?? row.account,
        }))
      }
      return parsed
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      console.error('Errore nel salvataggio:', error)
    }
  }, [key, value])

  return [value, setValue]
}

const missions = [
  { id: 1, title: 'La nascita dell’impresa', subtitle: 'Costituzione e prime operazioni', icon: '🏢' },
  { id: 2, title: 'I primi acquisti', subtitle: 'Merci, materiali e servizi', icon: '📦' },
  { id: 3, title: 'Gestire gli imprevisti', subtitle: 'Resi, ribassi e abbuoni', icon: '🔄' },
  { id: 4, title: 'Le spese accessorie', subtitle: 'Trasporti e clausole di consegna', icon: '🚚' },
  { id: 5, title: 'Contabilità sotto controllo', subtitle: 'Riepilogo delle registrazioni', icon: '📊' },
]

const accountOptions = [
  'Denaro in cassa',
  'Assegni bancari',
  'Mobili e arredi',
  'Attrezzature informatiche',
  'Patrimonio netto',
  'Banca c/c',
  'Merci',
  'Materiali di consumo',
  'Merci c/acquisti',
  'Spese di trasporto',
  'IVA ns/credito',
  'Materiali di consumo c/acquisti',
  'Debiti v/fornitori',
  'Resi su acquisti',
  'Ribassi e abbuoni attivi',
]

const makeRows = number =>
  Array.from({ length: number }, () => ({
    account: '',
    debit: '',
    credit: '',
  }))

function formatEuro(value) {
  return Number(value || 0).toLocaleString('it-IT')
}

function DocumentCard({ date, label, title, description, rows, number }) {
  return (
    <div className="document">
      <div className="document-top">
        <span>📄 {label}</span>
        <span>{date} · ANNO N</span>
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="document-table">
        {rows.map((row, index) => (
          <div className={row.total ? 'document-total' : ''} key={index}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        ))}
      </div>
      <div className="document-stamp">DOCUMENTO N. {number}</div>
    </div>
  )
}

// Ricerca dei conti: lo stesso elenco completo per ogni registrazione.
const sortedAccounts = [...accountOptions].sort((a, b) => a.localeCompare(b, 'it'))

const normalizeAccount = value => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('it-IT')
  .trim()

function AccountPicker({ value, onChange, rowNumber, disabled = false, onAccountEnter }) {
  const listId = useId()
  const inputRef = useRef(null)
  const optionRefs = useRef([])
  const listRef = useRef(null)
  const skipNormalizeOnBlur = useRef(false)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [menuPosition, setMenuPosition] = useState(null)
  const query = normalizeAccount(value)
  const matches = sortedAccounts.filter(account =>
    normalizeAccount(account).includes(query)
  )
  const validAccount = sortedAccounts.includes(value)

  // Posiziona l'elenco rispetto al campo, fuori dai contenitori del giornale.
  // Se lo spazio sotto non basta, apre la tendina verso l'alto.
  useLayoutEffect(() => {
    if (!open || disabled) {
      setMenuPosition(null)
      return
    }

    function updatePosition() {
      const input = inputRef.current
      if (!input) return
      const rect = input.getBoundingClientRect()
      const viewport = window.visualViewport
      const viewLeft = viewport?.offsetLeft ?? 0
      const viewTop = viewport?.offsetTop ?? 0
      const viewWidth = viewport?.width ?? document.documentElement.clientWidth
      const viewHeight = viewport?.height ?? window.innerHeight
      const margin = 8
      const gap = 4
      const maxListHeight = 205
      const viewRight = viewLeft + viewWidth
      const viewBottom = viewTop + viewHeight
      const spaceBelow = Math.max(0, viewBottom - rect.bottom - gap - margin)
      const spaceAbove = Math.max(0, rect.top - viewTop - gap - margin)
      const opensAbove = spaceBelow < maxListHeight && spaceAbove > spaceBelow
      const width = Math.max(0, Math.min(Math.max(rect.width, 220), viewWidth - margin * 2))
      const left = Math.max(viewLeft + margin, Math.min(rect.left, viewRight - margin - width))
      const visible = rect.bottom > viewTop && rect.top < viewBottom &&
        rect.right > viewLeft && rect.left < viewRight
      const next = {
        left,
        top: opensAbove ? rect.top - gap : rect.bottom + gap,
        width,
        maxHeight: Math.min(maxListHeight, opensAbove ? spaceAbove : spaceBelow),
        transform: opensAbove ? 'translateY(-100%)' : 'none',
        visibility: visible ? 'visible' : 'hidden',
      }
      setMenuPosition(previous =>
        previous && Object.keys(next).every(key => previous[key] === next[key])
          ? previous : next
      )
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    window.visualViewport?.addEventListener('resize', updatePosition)
    window.visualViewport?.addEventListener('scroll', updatePosition)
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updatePosition) : null
    if (inputRef.current) observer?.observe(inputRef.current)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      window.visualViewport?.removeEventListener('resize', updatePosition)
      window.visualViewport?.removeEventListener('scroll', updatePosition)
      observer?.disconnect()
    }
  }, [open, disabled])

  // Scorre solo l'elenco: la pagina e il campo rimangono fermi.
  useLayoutEffect(() => {
    if (!open || activeIndex < 0 || !menuPosition) return
    const option = optionRefs.current[activeIndex]
    const list = listRef.current
    if (!option || !list) return
    const itemRect = option.getBoundingClientRect()
    const listRect = list.getBoundingClientRect()
    if (itemRect.top < listRect.top + list.clientTop) {
      list.scrollTop -= listRect.top + list.clientTop - itemRect.top
    } else if (itemRect.bottom > listRect.top + list.clientTop + list.clientHeight) {
      list.scrollTop += itemRect.bottom - (listRect.top + list.clientTop + list.clientHeight)
    }
  }, [open, activeIndex, menuPosition])

  function choose(account) {
    onChange(account)
    setOpen(false)
    setActiveIndex(-1)
  }

  function handleChange(event) {
    onChange(event.target.value)
    setActiveIndex(-1)
    setOpen(true)
  }

  function handleBlur() {
    const exact = sortedAccounts.find(account =>
      normalizeAccount(account) === normalizeAccount(value)
    )
    if (!skipNormalizeOnBlur.current && exact && exact !== value) onChange(exact)
    setOpen(false)
    setActiveIndex(-1)
  }

  function handleKeyDown(event) {
    if (event.nativeEvent?.isComposing) return
    if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (!matches.length) return
      setActiveIndex(previous => {
        if (!open || previous < 0) {
          return event.key === 'ArrowDown' ? 0 : matches.length - 1
        }
        return event.key === 'ArrowDown'
          ? (previous + 1) % matches.length
          : (previous - 1 + matches.length) % matches.length
      })
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const exact = sortedAccounts.find(account =>
        normalizeAccount(account) === normalizeAccount(value)
      )
      const selected = open && activeIndex >= 0 && matches[activeIndex]
        ? matches[activeIndex]
        : exact ?? (open && matches.length === 1 ? matches[0] : null)

      if (selected) {
        choose(selected)
        // Il cambio di focus provoca il blur: non ripristinare il testo precedente.
        skipNormalizeOnBlur.current = true
        try {
          onAccountEnter?.()
        } finally {
          skipNormalizeOnBlur.current = false
        }
      } else {
        // Con una ricerca ambigua, lascia scegliere il conto con le frecce.
        setOpen(true)
      }
    }
  }

  return (
    <div style={{ position: 'relative', minWidth: 0 }}>
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          disabled={disabled}
          type="text"
          role="combobox"
          aria-label={`Conto riga ${rowNumber}`}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-invalid={Boolean(value) && !validAccount && !open}
          autoComplete="off"
          spellCheck={false}
          value={value}
          placeholder="Cerca conto..."
          onChange={handleChange}
          onFocus={() => { setOpen(true); setActiveIndex(-1) }}
          onClick={() => setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          style={{
            width: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            padding: '10px 28px 10px 10px',
            border: `1px solid ${value && !validAccount && !open ? '#c2413b' : '#d8dee8'}`,
            borderRadius: '7px',
            background: '#fff',
            color: '#172334',
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label={open ? 'Chiudi elenco conti' : 'Apri elenco conti'}
          onMouseDown={event => event.preventDefault()}
          onClick={() => {
            if (open) {
              setOpen(false)
              setActiveIndex(-1)
            } else {
              inputRef.current?.focus()
              setOpen(true)
              setActiveIndex(-1)
            }
          }}
          style={{
            position: 'absolute', top: '50%', right: '4px',
            transform: 'translateY(-50%)',
            width: '23px', height: '26px', minWidth: 0,
            padding: 0, margin: 0, border: 0, borderRadius: '4px',
            background: 'transparent', color: '#586578', cursor: 'pointer',
            fontSize: '13px', lineHeight: 1,
          }}
        >{open ? '▴' : '▾'}</button>
      </div>
      {open && !disabled && menuPosition && createPortal(
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Conti disponibili"
          style={{
            position: 'fixed',
            ...menuPosition,
            zIndex: 1100,
            overflowY: 'auto', boxSizing: 'border-box',
            background: '#fff', color: '#172334',
            border: '1px solid #d8dee8', borderRadius: '8px',
            boxShadow: '0 8px 22px rgba(20, 35, 55, .16)',
            textAlign: 'left',
          }}
        >
          {matches.length === 0 ? (
            <div role="status" style={{ padding: '12px', fontSize: '13px', color: '#586578' }}>
              Nessun conto trovato
            </div>
          ) : matches.map((account, index) => (
            <div
              key={account}
              id={`${listId}-${index}`}
              ref={element => { optionRefs.current[index] = element }}
              role="option"
              aria-selected={account === value}
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(account)}
              style={{
                padding: '10px 12px', cursor: 'pointer', fontSize: '13px',
                lineHeight: 1.4, overflowWrap: 'anywhere',
                background: index === activeIndex ? '#e5eefc' : account === value ? '#f0f4f9' : '#fff',
                borderBottom: index === matches.length - 1 ? 0 : '1px solid #edf0f4',
              }}
            >
              {account}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  )
}

function JournalEditor({
  date,
  entries,
  setEntries,
  onCheck,
  feedback,
  success,
  onContinue,
  document,
  lockCompleted = false,
}) {
  const locked = lockCompleted && success
  const rowRefs = useRef([])
  const checkButtonRef = useRef(null)
  const continueButtonRef = useRef(null)

  function focusDebit(index) {
    rowRefs.current[index]?.querySelector('input[type="number"]')?.focus()
  }

  function handleAmountKeyDown(event, index) {
    if (event.key !== 'Enter' || event.nativeEvent?.isComposing || locked) return
    event.preventDefault()
    if (index + 1 < entries.length) {
      rowRefs.current[index + 1]?.querySelector('input[role="combobox"]')?.focus()
    } else {
      // Non inviare automaticamente: porta il focus al pulsante appropriato.
      const button = success ? continueButtonRef.current : checkButtonRef.current
      button?.focus()
    }
  }

  function updateRow(index, field, value) {
    if (locked) return
    setEntries(previous =>
      previous.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    )
  }

  const totalDebit = entries.reduce(
    (sum, row) => sum + (Number(row.debit) || 0), 0
  )
  const totalCredit = entries.reduce(
    (sum, row) => sum + (Number(row.credit) || 0), 0
  )

  return (
    <div className="journal-layout">
      <div>{document}</div>

      <section className="entry-card">
        <span className="eyebrow">LIBRO GIORNALE · {date} · ANNO N</span>
        <h2>Inserisci la scrittura contabile</h2>
        <p>
          Per ogni riga digita il nome del conto, selezionalo dall'elenco
          e inserisci l'importo in Dare oppure in Avere.
        </p>
        <p style={{ fontSize: '13px', marginTop: '0' }}>
          Tab: passa alla casella successiva. Invio: conferma il conto e passa
          in Dare; dopo un importo, vai al conto della riga successiva.
        </p>

        <div className="journal">
          <div className="journal-head">
            <span>CONTO</span>
            <span>DARE (€)</span>
            <span>AVERE (€)</span>
          </div>

          {entries.map((row, index) => (
            <div className="journal-row" key={index}
              ref={element => { rowRefs.current[index] = element }}
            >
              <AccountPicker
                value={row.account}
                onChange={value => updateRow(index, 'account', value)}
                rowNumber={index + 1}
                disabled={locked}
                onAccountEnter={() => focusDebit(index)}
              />

              <input
                type="number"
                min="0"
                placeholder="0"
                value={row.debit}
                disabled={locked}
                onChange={e => updateRow(index, 'debit', e.target.value)}
                onKeyDown={event => handleAmountKeyDown(event, index)}
                aria-label={`Dare riga ${index + 1}`}
                style={{
                  width: '100%',
                  minWidth: 0,
                  padding: '10px',
                  border: '1px solid #d8dee8',
                  borderRadius: '7px',
                }}
              />

              <input
                type="number"
                min="0"
                placeholder="0"
                value={row.credit}
                disabled={locked}
                onChange={e => updateRow(index, 'credit', e.target.value)}
                onKeyDown={event => handleAmountKeyDown(event, index)}
                aria-label={`Avere riga ${index + 1}`}
                style={{
                  width: '100%',
                  minWidth: 0,
                  padding: '10px',
                  border: '1px solid #d8dee8',
                  borderRadius: '7px',
                }}
              />
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
            padding: '16px',
            marginTop: '12px',
            background: '#f3f6fa',
            borderRadius: '10px',
          }}
        >
          <strong>Totale Dare: € {formatEuro(totalDebit)}</strong>
          <strong>Totale Avere: € {formatEuro(totalCredit)}</strong>
        </div>

        <div className="hint">
          <strong>💡 Ricorda</strong>
          <p>
            Il totale Dare deve coincidere con il totale Avere.
            Verifica anche che i conti e gli importi siano corretti.
          </p>
        </div>

        <button
          className="primary-button"
          ref={checkButtonRef}
          onClick={onCheck}
          disabled={success}
        >
          VERIFICA LA REGISTRAZIONE
        </button>

        {feedback && (
          <div className="feedback" style={{ marginTop: '16px' }}>
            {feedback}
          </div>
        )}

        {success && (
          <button
            className="primary-button"
            ref={continueButtonRef}
            onClick={onContinue}
            style={{ marginTop: '16px' }}
          >
            CONTINUA →
          </button>
        )}
      </section>
    </div>
  )
}

function TaskCard({ title, description, hint, buttonText, onClick }) {
  return (
    <div className="task-card">
      <span className="eyebrow">IL TUO INCARICO</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {hint && (
        <div className="hint">
          <strong>💡 Suggerimento</strong>
          <p>{hint}</p>
        </div>
      )}
      <button className="primary-button" onClick={onClick}>
        {buttonText} →
      </button>
    </div>
  )
}

// Calcolatrice generica: non legge i dati delle missioni e non suggerisce soluzioni.
function calculateExpression(expression) {
  const source = expression.replace(/\s/g, '').replace(/,/g, '.')
    .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
  if (!source || source.length > 160) throw new Error('Espressione non valida')
  let index = 0

  function take(character) {
    if (source[index] !== character) return false
    index += 1
    return true
  }

  function primary() {
    let value
    if (take('(')) {
      value = sum()
      if (!take(')')) throw new Error('Chiudi la parentesi')
    } else {
      const match = source.slice(index).match(/^(?:\d+(?:\.\d*)?|\.\d+)/)
      if (!match) throw new Error('Espressione non valida')
      index += match[0].length
      value = Number(match[0])
    }
    while (take('%')) value /= 100
    return value
  }

  function unary() {
    if (take('+')) return unary()
    if (take('-')) return -unary()
    return primary()
  }

  function product() {
    let value = unary()
    while (index < source.length) {
      if (take('*')) {
        value *= unary()
      } else if (take('/')) {
        const divisor = unary()
        if (divisor === 0) throw new Error('Divisione per zero')
        value /= divisor
      } else break
    }
    return value
  }

  function sum() {
    let value = product()
    while (index < source.length) {
      if (take('+')) value += product()
      else if (take('-')) value -= product()
      else break
    }
    return value
  }

  const result = sum()
  if (index !== source.length) throw new Error('Espressione non valida')
  if (!Number.isFinite(result) || Math.abs(result) > 1e15) {
    throw new Error('Risultato fuori limite')
  }
  return Number(result.toPrecision(14)).toLocaleString('it-IT', {
    useGrouping: false, maximumFractionDigits: 12,
  })
}

const calculatorStyles = `
  .nova-calc-launcher, .nova-calc-panel, .nova-calc-panel * {
    box-sizing: border-box;
  }
  .nova-calc-launcher {
    position: fixed; right: 20px; bottom: 20px; z-index: 1000;
    display: flex; align-items: center; gap: 9px;
    width: auto; margin: 0; min-height: 46px; padding: 11px 16px;
    border: 1px solid #334964; border-radius: 12px;
    background: #17283e; color: #fff;
    box-shadow: 0 6px 22px rgba(10, 23, 40, .24);
    font-family: inherit; font-size: 13px; font-weight: 600; line-height: 1.3;
    letter-spacing: 0; cursor: pointer;
  }
  .nova-calc-launcher:hover { background: #25415f; }
  .nova-calc-panel {
    position: fixed; right: 20px; bottom: 20px; z-index: 1001;
    width: min(310px, calc(100vw - 24px));
    max-height: calc(100vh - 40px); max-height: calc(100dvh - 40px); overflow-y: auto;
    border: 1px solid #41536a; border-radius: 16px;
    background: #17283e; color: #f5f8fc; text-align: left;
    box-shadow: 0 16px 48px rgba(8, 18, 30, .32);
  }
  .nova-calc-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; }
  .nova-calc-drag {
    display: flex; align-items: center; gap: 8px; flex: 1; min-height: 34px;
    cursor: move; touch-action: none; user-select: none; font-size: 14px; font-weight: 700;
  }
  .nova-calc-drag small { color: #a4b8ce; font-size: 10px; font-weight: 400; }
  .nova-calc-panel button {
    display: flex; align-items: center; justify-content: center;
    width: auto; min-width: 0; margin: 0; padding: 0;
    border: 1px solid #3c516a; border-radius: 8px;
    background: #263b52; color: #f5f8fc;
    font-family: inherit; font-size: 16px; font-weight: 600;
    letter-spacing: 0; line-height: 1; cursor: pointer;
  }
  .nova-calc-panel button:hover { background: #39536d; }
  .nova-calc-panel button:focus-visible, .nova-calc-launcher:focus-visible,
  .nova-calc-panel input:focus-visible { outline: 2px solid #83b9fc; outline-offset: 2px; }
  .nova-calc-panel .nova-calc-close {
    width: 34px; height: 34px; background: transparent; border-color: transparent; font-size: 23px;
  }
  .nova-calc-body { padding: 0 12px 12px; }
  .nova-calc-display {
    background: #0e1b2b; border: 1px solid #3c516a; border-radius: 10px;
    padding: 10px 12px; margin-bottom: 10px;
  }
  .nova-calc-history { display: block; min-height: 16px; text-align: right; color: #a4b8ce; font-size: 12px; overflow-wrap: anywhere; }
  .nova-calc-panel .nova-calc-input {
    display: block; width: 100%; min-width: 0; height: 44px; margin: 0; padding: 0;
    color: #fff; background: transparent; border: 0; border-radius: 0;
    text-align: right; font: 600 24px/1.3 ui-monospace, Consolas, monospace;
    font-variant-numeric: tabular-nums;
  }
  .nova-calc-error { display: block; margin-top: 5px; font-size: 12px; color: #ffb8ad; }
  .nova-calc-keys { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .nova-calc-keys button { min-height: 39px; }
  .nova-calc-keys .nova-calc-op { background: #344b65; color: #c9e2ff; }
  .nova-calc-keys .nova-calc-clear { color: #ffd2cd; }
  .nova-calc-keys .nova-calc-equals { background: #2563a9; border-color: #4a87c9; }
  .nova-calc-keys .nova-calc-equals:hover { background: #3279c2; }
  .nova-calc-note { display: block; margin-top: 10px; color: #b7c8db; font-size: 11px; line-height: 1.4; }
  @media (max-width: 600px) {
    .nova-calc-launcher, .nova-calc-panel { right: 12px; bottom: 12px; }
  }
`

function CalculatorIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="2.5" width="14" height="19" rx="2" />
      <path d="M8 6.5h8M8 11h1m3 0h1m3 0h.1M8 14.5h1m3 0h1m3 0h.1M8 18h1m3 0h1m3 0h.1" />
    </svg>
  )
}

function Calculator() {
  const [open, setOpen] = useState(false)
  const [expression, setExpression] = useState('')
  const [history, setHistory] = useState('')
  const [error, setError] = useState('')
  const [solved, setSolved] = useState(false)
  const [position, setPosition] = useState(null)
  const panelRef = useRef(null)
  const dragRef = useRef(null)
  const inputRef = useRef(null)
  const launcherRef = useRef(null)
  const hasOpened = useRef(false)

  useEffect(() => {
    if (open) {
      hasOpened.current = true
      inputRef.current?.focus()
    } else if (hasOpened.current) launcherRef.current?.focus()
  }, [open])

  useEffect(() => {
    const resetPosition = () => setPosition(null)
    window.addEventListener('resize', resetPosition)
    return () => window.removeEventListener('resize', resetPosition)
  }, [])

  function closeCalculator() {
    setOpen(false)
  }

  function solve() {
    if (!expression.trim()) return
    try {
      const result = calculateExpression(expression)
      setHistory(`${expression} =`)
      setExpression(result)
      setError('')
      setSolved(true)
    } catch (problem) {
      setError(problem.message)
      setSolved(false)
    }
  }

  function press(key) {
    if (key === '=') { solve(); return }
    setError('')
    if (key === 'AC') {
      setExpression(''); setHistory(''); setSolved(false); return
    }
    if (key === '⌫') {
      setExpression(previous => previous.slice(0, -1))
      setSolved(false); return
    }
    const startNew = solved && /^[0-9,(]$/.test(key)
    setExpression(previous => (startNew ? key : previous + key).slice(0, 160))
    if (startNew) setHistory('')
    setSolved(false)
  }

  function startDrag(event) {
    if (event.button !== 0 || !panelRef.current) return
    const bounds = panelRef.current.getBoundingClientRect()
    dragRef.current = {
      pointerId: event.pointerId,
      dx: event.clientX - bounds.left,
      dy: event.clientY - bounds.top,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !panelRef.current) return
    const { width, height } = panelRef.current.getBoundingClientRect()
    setPosition({
      left: Math.max(0, Math.min(window.innerWidth - width, event.clientX - drag.dx)),
      top: Math.max(0, Math.min(window.innerHeight - height, event.clientY - drag.dy)),
    })
  }

  function endDrag(event) {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const keys = [
    ['AC', 'Cancella tutto', 'nova-calc-clear'], ['(', 'Parentesi aperta', 'nova-calc-op'], [')', 'Parentesi chiusa', 'nova-calc-op'], ['⌫', 'Cancella ultima cifra', 'nova-calc-clear'],
    ['7'], ['8'], ['9'], ['÷', 'Diviso', 'nova-calc-op'],
    ['4'], ['5'], ['6'], ['×', 'Per', 'nova-calc-op'],
    ['1'], ['2'], ['3'], ['−', 'Meno', 'nova-calc-op'],
    ['0'], [',', 'Virgola'], ['%', 'Percentuale', 'nova-calc-op'], ['+', 'Più', 'nova-calc-op'],
  ]

  return (
    <>
      <style>{calculatorStyles}</style>
      {!open ? (
        <button type="button" className="nova-calc-launcher" ref={launcherRef} aria-expanded={false} onClick={() => setOpen(true)}>
          <CalculatorIcon /> Calcolatrice
        </button>
      ) : (
        <aside
          className="nova-calc-panel"
          aria-label="Calcolatrice"
          ref={panelRef}
          style={position ? { left: position.left, top: position.top, right: 'auto', bottom: 'auto' } : undefined}
          onKeyDown={event => {
            if (event.key === 'Escape') { event.preventDefault(); closeCalculator() }
          }}
        >
          <div className="nova-calc-head">
            <div className="nova-calc-drag" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={() => { dragRef.current = null }}>
              <CalculatorIcon />
              <div>Calcolatrice <small>· trascina</small></div>
            </div>
            <button type="button" className="nova-calc-close" aria-label="Chiudi calcolatrice" onClick={closeCalculator}>×</button>
          </div>
          <div className="nova-calc-body">
            <div className="nova-calc-display">
              <span className="nova-calc-history">{history || ' '}</span>
              <input
                ref={inputRef}
                className="nova-calc-input"
                aria-label="Espressione della calcolatrice"
                type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
                maxLength={160} placeholder="0" value={expression}
                onChange={event => {
                  setExpression(event.target.value)
                  setError(''); setSolved(false)
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === '=') {
                    event.preventDefault(); solve()
                  }
                }}
              />
              {error && <span className="nova-calc-error" role="alert">{error}</span>}
            </div>
            <div className="nova-calc-keys">
              {keys.map(([key, label, className]) => (
                <button key={key} type="button" className={className || ''} aria-label={label || key} onClick={() => press(key)}>{key}</button>
              ))}
              <button type="button" className="nova-calc-equals" style={{ gridColumn: '1 / -1' }} aria-label="Calcola risultato" onClick={() => press('=')}>=</button>
            </div>
            <span className="nova-calc-note">% significa diviso per 100. Puoi usare anche la tastiera.</span>
          </div>
        </aside>
      )}
    </>
  )
}


// Missioni 4 e 5. Documenti e soluzioni separati dalla logica di visualizzazione.
const debit = (account, amount) => ({ account, debit: amount, credit: 0 })
const credit = (account, amount) => ({ account, debit: 0, credit: amount })
const documentRow = (label, value) => ({ label, value })
const advancedMissions = {
  4: {
    title: 'Le spese accessorie',
    description: 'Distingui le clausole di consegna, registra le fatture di acquisto e gestisci il trasporto affidato a un vettore.',
    finishTitle: 'Trasporti sotto controllo!',
    finishText: 'Hai gestito le spese accessorie e distinto correttamente gli obblighi del compratore e del venditore.',
    operations: [
      {
        date: '01 OTTOBRE', number: '008', label: 'FATTURA DI ACQUISTO',
        title: 'Acquisto franco magazzino venditore',
        description: 'NOVA TECH acquista da Delta S.r.l. merci per € 6.000, oltre IVA al 22%. La consegna è franco magazzino venditore, porto assegnato: il trasporto è a carico di NOVA TECH e sarà fatturato direttamente da un vettore. La fattura di Delta S.r.l. viene regolata successivamente.',
        rows: [documentRow('Fornitore', 'Delta S.r.l.'), documentRow('Merci', '€ 6.000,00'), documentRow('IVA', '22%'), documentRow('Consegna', 'FMV · porto assegnato'), documentRow('Pagamento', 'Differito')],
        task: 'Registra la fattura delle merci',
        instruction: 'Registra soltanto la fattura di Delta S.r.l. Il trasporto sarà oggetto di un documento distinto.',
        hint: 'Con la clausola franco magazzino venditore le spese di trasporto sono a carico del compratore. Non inserire nella fattura delle merci costi che il fornitore non ha addebitato.',
        expected: [debit('Merci c/acquisti', 6000), debit('IVA ns/credito', 1320), credit('Debiti v/fornitori', 7320)],
        summary: '1 ottobre: fattura merci € 7.320, IVA compresa; trasporto escluso.',
      },
      {
        date: '02 OTTOBRE', number: '009', label: 'FATTURA DEL VETTORE',
        title: 'Trasporto a carico del compratore',
        description: 'Il vettore Logistica Tirrena S.r.l. invia a NOVA TECH la propria fattura per il trasporto delle merci acquistate il 1 ottobre: € 300, oltre IVA al 22%. Il pagamento avverrà con bonifico il giorno successivo.',
        rows: [documentRow('Fornitore del servizio', 'Logistica Tirrena S.r.l.'), documentRow('Servizio', 'Trasporto merci del 01/10'), documentRow('Imponibile', '€ 300,00'), documentRow('IVA', '22%')],
        task: 'Registra la fattura del vettore',
        instruction: 'Calcola il totale della fattura e registra il costo del servizio e il debito verso il vettore.',
        hint: 'Il servizio di trasporto è un costo distinto dall’acquisto delle merci. La fattura del vettore genera un debito commerciale.',
        expected: [debit('Spese di trasporto', 300), debit('IVA ns/credito', 66), credit('Debiti v/fornitori', 366)],
        summary: '2 ottobre: fattura del vettore € 366, di cui IVA € 66.',
      },
      {
        date: '03 OTTOBRE', number: '010', label: 'OPERAZIONE BANCARIA',
        title: 'Pagamento del vettore',
        description: 'NOVA TECH dispone un bonifico a favore di Logistica Tirrena S.r.l. per saldare interamente la fattura del 2 ottobre. Non sono previste commissioni bancarie.',
        rows: [documentRow('Beneficiario', 'Logistica Tirrena S.r.l.'), documentRow('Riferimento', 'Fattura del 02/10'), documentRow('Imponibile fattura', '€ 300,00'), documentRow('IVA', '22%'), documentRow('Pagamento', 'Bonifico bancario')],
        task: 'Registra il pagamento del trasporto',
        instruction: 'Determina l’importo del bonifico e registra il saldo del debito verso il vettore.',
        hint: 'La fattura del trasporto è già stata rilevata: il pagamento estingue il debito, senza registrare nuovamente il costo o l’IVA.',
        expected: [debit('Debiti v/fornitori', 366), credit('Banca c/c', 366)],
        summary: '3 ottobre: saldo del debito verso il vettore mediante bonifico di € 366.',
      },
      {
        date: '04 OTTOBRE', number: '011', label: 'FATTURA DI ACQUISTO',
        title: 'Acquisto franco magazzino compratore',
        description: 'NOVA TECH acquista da Prisma S.r.l. merci per € 4.200, oltre IVA al 22%. La consegna è franco magazzino compratore, porto franco: il trasporto è interamente a carico di Prisma S.r.l. e non viene addebitato a NOVA TECH. Il pagamento è differito.',
        rows: [documentRow('Fornitore', 'Prisma S.r.l.'), documentRow('Merci', '€ 4.200,00'), documentRow('IVA', '22%'), documentRow('Consegna', 'FMC · porto franco'), documentRow('Pagamento', 'Differito')],
        task: 'Registra il nuovo acquisto',
        instruction: 'Determina quali costi devono essere rilevati nella contabilità di NOVA TECH.',
        hint: 'Con la clausola franco magazzino compratore, il venditore sostiene il costo del trasporto. In questo caso il compratore registra solo ciò che gli è fatturato.',
        expected: [debit('Merci c/acquisti', 4200), debit('IVA ns/credito', 924), credit('Debiti v/fornitori', 5124)],
        summary: '4 ottobre: fattura merci € 5.124, senza spese di trasporto a carico di NOVA TECH.',
      },
    ],
  },
  5: {
    title: 'Contabilità sotto controllo',
    description: 'Sfida finale: gestisci cinque documenti di nuove operazioni aziendali. Calcola gli importi e scegli autonomamente i conti.',
    finishTitle: 'Complimenti, contabile di NOVA TECH!',
    finishText: 'Hai completato il percorso di cinque missioni. Hai gestito costituzione, acquisti, rettifiche, spese accessorie e pagamenti.',
    operations: [
      {
        date: '07 OTTOBRE', number: '012', label: 'FATTURA DI ACQUISTO',
        title: 'Una nuova fornitura di merci',
        description: 'NOVA TECH riceve da Orion S.r.l. una fattura per merci di € 4.800 e spese di trasporto addebitate dal fornitore di € 200. Entrambi gli importi sono soggetti a IVA al 22%. Il pagamento avverrà successivamente con bonifico.',
        rows: [documentRow('Fornitore', 'Orion S.r.l.'), documentRow('Merci', '€ 4.800,00'), documentRow('Trasporto addebitato', '€ 200,00'), documentRow('IVA', '22%'), documentRow('Pagamento', 'Differito')],
        task: 'Elabora il documento n. 012', instruction: 'Registra l’operazione nel libro giornale.',
        expected: [debit('Merci c/acquisti', 4800), debit('Spese di trasporto', 200), debit('IVA ns/credito', 1100), credit('Debiti v/fornitori', 6100)],
        summary: '7 ottobre: fattura Orion S.r.l. € 6.100.',
      },
      {
        date: '08 OTTOBRE', number: '013', label: 'FATTURA DI ACQUISTO',
        title: 'Materiali per l’attività aziendale',
        description: 'NOVA TECH riceve da UfficioPiù S.r.l. una fattura per materiali di consumo destinati all’attività corrente per € 350, oltre IVA al 22%. La fattura sarà saldata in contanti il 12 ottobre.',
        rows: [documentRow('Fornitore', 'UfficioPiù S.r.l.'), documentRow('Materiali di consumo', '€ 350,00'), documentRow('IVA', '22%'), documentRow('Pagamento', 'Differito')],
        task: 'Elabora il documento n. 013', instruction: 'Registra l’operazione nel libro giornale.',
        expected: [debit('Materiali di consumo c/acquisti', 350), debit('IVA ns/credito', 77), credit('Debiti v/fornitori', 427)],
        summary: '8 ottobre: fattura materiali di consumo € 427.',
      },
      {
        date: '09 OTTOBRE', number: '014', label: 'NOTA DI CREDITO RICEVUTA',
        title: 'Merce non conforme',
        description: 'NOVA TECH restituisce a Orion S.r.l. merci acquistate il 7 ottobre per € 600. Il fornitore emette una nota di credito con IVA al 22%. Le spese di trasporto della fattura originaria non sono rimborsate. La fattura è ancora da saldare.',
        rows: [documentRow('Fornitore', 'Orion S.r.l.'), documentRow('Riferimento', 'Fattura del 07/10'), documentRow('Merci restituite', '€ 600,00'), documentRow('IVA', '22%')],
        task: 'Elabora il documento n. 014', instruction: 'Registra l’operazione nel libro giornale.',
        expected: [debit('Debiti v/fornitori', 732), credit('Resi su acquisti', 600), credit('IVA ns/credito', 132)],
        summary: '9 ottobre: nota di credito Orion S.r.l. € 732.',
      },
      {
        date: '11 OTTOBRE', number: '015', label: 'OPERAZIONE BANCARIA',
        title: 'Bonifico a Orion S.r.l.',
        description: 'NOVA TECH salda con bonifico il debito residuo relativo alla fattura del 7 ottobre, tenendo conto della nota di credito del 9 ottobre. Nessuna commissione bancaria.',
        rows: [documentRow('Beneficiario', 'Orion S.r.l.'), documentRow('Fattura del 07/10', 'Merci € 4.800 + trasporto € 200 + IVA 22%'), documentRow('Nota di credito del 09/10', '€ 600 + IVA 22%'), documentRow('Pagamento', 'Bonifico bancario')],
        task: 'Elabora il documento n. 015', instruction: 'Calcola l’importo e registra l’operazione nel libro giornale.',
        expected: [debit('Debiti v/fornitori', 5368), credit('Banca c/c', 5368)],
        summary: '11 ottobre: saldo del debito residuo verso Orion S.r.l. € 5.368.',
      },
      {
        date: '12 OTTOBRE', number: '016', label: 'QUIETANZA DI PAGAMENTO',
        title: 'Saldo in contanti',
        description: 'NOVA TECH paga in contanti la fattura di UfficioPiù S.r.l. dell’8 ottobre per materiali di consumo.',
        rows: [documentRow('Beneficiario', 'UfficioPiù S.r.l.'), documentRow('Riferimento', 'Fattura del 08/10'), documentRow('Imponibile fattura', '€ 350,00'), documentRow('IVA', '22%'), documentRow('Pagamento', 'Contanti')],
        task: 'Elabora il documento n. 016', instruction: 'Calcola l’importo e registra l’operazione nel libro giornale.',
        expected: [debit('Debiti v/fornitori', 427), credit('Denaro in cassa', 427)],
        summary: '12 ottobre: pagamento in contanti di € 427.',
      },
    ],
  },
}

// Tutte le registrazioni devono essere corrette; le righe vuote non contano.
function advancedEntryIsCorrect(entries, expected) {
  const filled = entries.filter(row => row.account || row.debit || row.credit)
  return filled.length === expected.length && expected.every(item => filled.some(row =>
    row.account === item.account &&
    Number(row.debit || 0) === item.debit &&
    Number(row.credit || 0) === item.credit
  ))
}

function AdvancedMission({ id, step, setStep, onExit, onComplete }) {
  const mission = advancedMissions[id]
  const operations = mission.operations
  const total = operations.length
  const [records, setRecords] = usePersistentState(`nova-tech-mission-${id}-records`,
    operations.map(operation => ({
      entries: makeRows(id === 5 ? 5 : operation.expected.length),
      feedback: '',
      success: false,
    }))
  )
  const completedOperations = records.filter(record => record.success).length
  const index = Math.floor(step / 2)
  const finished = step >= total * 2 && completedOperations === total
  const safeIndex = index < total ? index : records.findIndex(record => !record.success)
  const operation = operations[safeIndex]
  const record = records[safeIndex]

  function updateEntries(updater) {
    setRecords(previous => previous.map((item, i) => i === safeIndex && !item.success
      ? { ...item, entries: typeof updater === 'function' ? updater(item.entries) : updater }
      : item))
  }

  function check() {
    if (!record || record.success) return
    const valid = advancedEntryIsCorrect(record.entries, operation.expected)
    setRecords(previous => previous.map((item, i) => i === safeIndex ? {
      ...item,
      success: valid,
      feedback: valid ? 'Registrazione corretta! Puoi continuare.' :
        'La registrazione non è ancora corretta. Controlla i conti, gli importi e la collocazione in Dare e Avere.',
    } : item))
    if (valid && records.every((item, i) => i === safeIndex || item.success)) onComplete()
  }

  function advance() {
    if (!record?.success) return
    if (safeIndex === total - 1) {
      const firstIncomplete = records.findIndex(item => !item.success)
      if (firstIncomplete === -1) {
        onComplete()
        setStep(total * 2)
      } else setStep(firstIncomplete * 2)
    } else setStep((safeIndex + 1) * 2)
  }

  const document = operation && (
    <DocumentCard date={operation.date} label={operation.label} title={operation.title}
      description={operation.description} rows={operation.rows} number={operation.number} />
  )

  return (
    <main className="mission-page">
      <button className="back-button" onClick={onExit}>← TORNA ALLE MISSIONI</button>
      <div className="mission-header">
        <span className="eyebrow">MISSIONE 0{id} · NOVA TECH</span>
        <h1>{mission.title}</h1>
        <p>{mission.description}</p>
        <p style={{ marginTop: '12px', fontWeight: 600 }}>
          REGISTRAZIONI COMPLETATE · {completedOperations} / {total}
        </p>
      </div>
      {finished ? (
        <section className="entry-card">
          <span className="eyebrow">{id === 5 ? 'PERCORSO COMPLETATO' : 'MISSIONE COMPLETATA'}</span>
          <h2>{mission.finishTitle}</h2>
          <p>{mission.finishText}</p>
          <div className="hint">
            <strong>Riepilogo delle registrazioni</strong>
            {operations.map(item => <p key={item.number}>{item.summary}</p>)}
          </div>
          {id === 5 && <p><strong>5 / 5 missioni completate · 500 punti</strong></p>}
          <button className="primary-button" onClick={onExit}>TORNA ALLE MISSIONI →</button>
        </section>
      ) : operation && record && (
        step % 2 === 0 ? (
          <section className="mission-content" key={operation.number}>
            {document}
            <TaskCard title={operation.task} description={operation.instruction} hint={operation.hint}
              buttonText="INIZIA LA REGISTRAZIONE" onClick={() => setStep(safeIndex * 2 + 1)} />
          </section>
        ) : (
          <JournalEditor key={operation.number} date={operation.date} document={document}
            entries={record.entries} setEntries={updateEntries} onCheck={check}
            feedback={record.feedback} success={record.success} onContinue={advance} lockCompleted />
        )
      )}
    </main>
  )
}

function App() {
  const [student, setStudent] = usePersistentState('nova-tech-student', {
    name: '',
    surname: '',
    className: '',
  })

  const [started, setStarted] = usePersistentState('nova-tech-started', false)
  const [activeMission, setActiveMission] = usePersistentState('nova-tech-active-mission', 0)

  // Nuova versione dello stato: riparte dall'inizio della missione aggiornata.
  const [step, setStep] = usePersistentState('nova-tech-step-v2', 0)

  const [completed, setCompleted] = usePersistentState('nova-tech-completed', false)

  // Nuova chiave per evitare che le vecchie prove risultino già completate.
  const [mission2Completed, setMission2Completed] = usePersistentState(
    'nova-tech-mission2-completed-v2',
    false
  )

  const [entry15, setEntry15] = usePersistentState('nova-tech-entry-15', makeRows(5))
  const [entry16, setEntry16] = usePersistentState('nova-tech-entry-16', makeRows(3))
  const [entry20, setEntry20] = usePersistentState('nova-tech-entry-20', makeRows(4))

  // Due registrazioni distinte per il 22 settembre.
  const [entry22Invoice, setEntry22Invoice] = usePersistentState(
    'nova-tech-entry-22-invoice',
    makeRows(3)
  )
  const [entry22Payment, setEntry22Payment] = usePersistentState(
    'nova-tech-entry-22-payment',
    makeRows(2)
  )

  const [feedback15, setFeedback15] = usePersistentState('nova-tech-feedback-15', '')
  const [feedback16, setFeedback16] = usePersistentState('nova-tech-feedback-16', '')
  const [feedback20, setFeedback20] = usePersistentState('nova-tech-feedback-20', '')
  const [feedback22Invoice, setFeedback22Invoice] = usePersistentState(
    'nova-tech-feedback-22-invoice',
    ''
  )
  const [feedback22Payment, setFeedback22Payment] = usePersistentState(
    'nova-tech-feedback-22-payment',
    ''
  )

  const [success15, setSuccess15] = usePersistentState('nova-tech-success-15', false)
  const [success16, setSuccess16] = usePersistentState('nova-tech-success-16', false)
  const [success20, setSuccess20] = usePersistentState('nova-tech-success-20', false)
  const [success22Invoice, setSuccess22Invoice] = usePersistentState(
    'nova-tech-success-22-invoice',
    false
  )
  const [success22Payment, setSuccess22Payment] = usePersistentState(
    'nova-tech-success-22-payment',
    false
  )

  // Missione 3: le tre registrazioni e i relativi esiti restano salvati.
  const [mission3Completed, setMission3Completed] = usePersistentState(
    'nova-tech-mission3-completed', false
  )
  const [entry24, setEntry24] = usePersistentState('nova-tech-entry-24', makeRows(3))
  const [entry25, setEntry25] = usePersistentState('nova-tech-entry-25', makeRows(3))
  const [entry28, setEntry28] = usePersistentState('nova-tech-entry-28', makeRows(2))
  const [feedback24, setFeedback24] = usePersistentState('nova-tech-feedback-24', '')
  const [feedback25, setFeedback25] = usePersistentState('nova-tech-feedback-25', '')
  const [feedback28, setFeedback28] = usePersistentState('nova-tech-feedback-28', '')
  const [success24, setSuccess24] = usePersistentState('nova-tech-success-24', false)
  const [success25, setSuccess25] = usePersistentState('nova-tech-success-25', false)
  const [success28, setSuccess28] = usePersistentState('nova-tech-success-28', false)

  const [mission4Completed, setMission4Completed] = usePersistentState('nova-tech-mission4-completed', false)
  const [mission5Completed, setMission5Completed] = usePersistentState('nova-tech-mission5-completed', false)

  function checkEntry(entries, expected, setFeedback, setSuccess, message) {
    const filled = entries.filter(row =>
      row.account || row.debit || row.credit
    )

    const valid =
      filled.length === expected.length &&
      expected.every(item =>
        filled.some(row =>
          row.account === item.account &&
          Number(row.debit || 0) === item.debit &&
          Number(row.credit || 0) === item.credit
        )
      )

    if (valid) {
      setFeedback(message)
      setSuccess(true)
    } else {
      setFeedback(
        'La registrazione non è ancora corretta. Controlla i conti, gli importi e la collocazione in Dare e Avere.'
      )
    }
    return valid
  }

  function checkEntry15() {
    checkEntry(
      entry15,
      [
        { account: 'Denaro in cassa', debit: 25000, credit: 0 },
        { account: 'Assegni bancari', debit: 45000, credit: 0 },
        { account: 'Mobili e arredi', debit: 12000, credit: 0 },
        { account: 'Attrezzature informatiche', debit: 8000, credit: 0 },
        { account: 'Patrimonio netto', debit: 0, credit: 90000 },
      ],
      setFeedback15,
      setSuccess15,
      'Ottimo! La registrazione della costituzione di NOVA TECH è corretta.'
    )
  }

  function checkEntry16() {
    checkEntry(
      entry16,
      [
        { account: 'Banca c/c', debit: 45000, credit: 0 },
        { account: 'Assegni bancari', debit: 0, credit: 45000 },
      ],
      setFeedback16,
      setSuccess16,
      'Perfetto! Anche la registrazione del versamento è corretta.'
    )

    const filled = entry16.filter(row =>
      row.account || row.debit || row.credit
    )
    const valid =
      filled.length === 2 &&
      [
        { account: 'Banca c/c', debit: 45000, credit: 0 },
        { account: 'Assegni bancari', debit: 0, credit: 45000 },
      ].every(item =>
        filled.some(row =>
          row.account === item.account &&
          Number(row.debit || 0) === item.debit &&
          Number(row.credit || 0) === item.credit
        )
      )

    if (valid) setCompleted(true)
  }

  function checkEntry20() {
    checkEntry(
      entry20,
      [
        { account: 'Merci c/acquisti', debit: 14000, credit: 0 },
        { account: 'Spese di trasporto', debit: 400, credit: 0 },
        { account: 'IVA ns/credito', debit: 3168, credit: 0 },
        { account: 'Debiti v/fornitori', debit: 0, credit: 17568 },
      ],
      setFeedback20,
      setSuccess20,
      'Ben fatto! Hai registrato correttamente l’acquisto di merci e il trasporto.'
    )
  }

  function checkEntry22Invoice() {
    checkEntry(
      entry22Invoice,
      [
        { account: 'Materiali di consumo c/acquisti', debit: 600, credit: 0 },
        { account: 'IVA ns/credito', debit: 132, credit: 0 },
        { account: 'Debiti v/fornitori', debit: 0, credit: 732 },
      ],
      setFeedback22Invoice,
      setSuccess22Invoice,
      'Perfetto! La fattura è stata registrata correttamente. Ora puoi registrare il pagamento.'
    )
  }

  function checkEntry22Payment() {
    checkEntry(
      entry22Payment,
      [
        { account: 'Debiti v/fornitori', debit: 732, credit: 0 },
        { account: 'Denaro in cassa', debit: 0, credit: 732 },
      ],
      setFeedback22Payment,
      setSuccess22Payment,
      'Ottimo! Anche il pagamento in contanti è stato registrato correttamente.'
    )

    const filled = entry22Payment.filter(row =>
      row.account || row.debit || row.credit
    )
    const valid =
      filled.length === 2 &&
      [
        { account: 'Debiti v/fornitori', debit: 732, credit: 0 },
        { account: 'Denaro in cassa', debit: 0, credit: 732 },
      ].every(item =>
        filled.some(row =>
          row.account === item.account &&
          Number(row.debit || 0) === item.debit &&
          Number(row.credit || 0) === item.credit
        )
      )

    if (valid) setMission2Completed(true)
  }

  function checkEntry24() {
    checkEntry(
      entry24,
      [
        { account: 'Debiti v/fornitori', debit: 2440, credit: 0 },
        { account: 'Resi su acquisti', debit: 0, credit: 2000 },
        { account: 'IVA ns/credito', debit: 0, credit: 440 },
      ],
      setFeedback24,
      setSuccess24,
      'Ben fatto! Hai registrato correttamente la nota di credito relativa al reso.'
    )
  }

  function checkEntry25() {
    checkEntry(
      entry25,
      [
        { account: 'Debiti v/fornitori', debit: 366, credit: 0 },
        { account: 'Ribassi e abbuoni attivi', debit: 0, credit: 300 },
        { account: 'IVA ns/credito', debit: 0, credit: 66 },
      ],
      setFeedback25,
      setSuccess25,
      'Ottimo! Hai rilevato correttamente la riduzione del costo e del debito.'
    )
  }

  function checkEntry28() {
    const valid = checkEntry(
      entry28,
      [
        { account: 'Debiti v/fornitori', debit: 14762, credit: 0 },
        { account: 'Banca c/c', debit: 0, credit: 14762 },
      ],
      setFeedback28,
      setSuccess28,
      'Perfetto! Il debito residuo verso il fornitore è stato saldato correttamente.'
    )
    if (valid && success24 && success25) setMission3Completed(true)
  }

  const completedCount = Number(completed) + Number(mission2Completed) + Number(mission3Completed)
    + Number(mission4Completed) + Number(mission5Completed)

  const document15 = (
    <DocumentCard
      date="15 SETTEMBRE"
      label="DOCUMENTO AZIENDALE"
      title="Atto di costituzione"
      description="Il signor Andrea Moretti costituisce l'impresa individuale NOVA TECH, apportando i seguenti beni e valori:"
      number="001"
      rows={[
        { label: 'Denaro in cassa', value: '€ 25.000,00' },
        { label: 'Assegni bancari', value: '€ 45.000,00' },
        { label: 'Mobili e arredi', value: '€ 12.000,00' },
        { label: 'Attrezzature informatiche', value: '€ 8.000,00' },
        { label: 'Totale conferimenti', value: '€ 90.000,00', total: true },
      ]}
    />
  )

  const document16 = (
    <DocumentCard
      date="16 SETTEMBRE"
      label="OPERAZIONE BANCARIA"
      title="Versamento degli assegni"
      description="Il giorno successivo alla costituzione, Andrea Moretti versa gli assegni bancari ricevuti sul conto corrente bancario dell'azienda."
      number="002"
      rows={[
        { label: 'Operazione', value: 'Versamento in banca' },
        { label: 'Importo', value: '€ 45.000,00' },
        { label: 'Modalità', value: 'Versamento assegni' },
      ]}
    />
  )

  const document20 = (
    <DocumentCard
      date="20 SETTEMBRE"
      label="FATTURA DI ACQUISTO"
      title="Acquisto di merci"
      description="NOVA TECH acquista merci per la rivendita per € 14.000. Il fornitore addebita in fattura anche € 400 per il trasporto. Entrambi gli importi sono soggetti a IVA al 22%. Il pagamento avverrà tramite bonifico bancario."
      number="003"
      rows={[
        { label: 'Merci', value: '€ 14.000,00' },
        { label: 'Trasporto', value: '€ 400,00' },
        { label: 'Imponibile', value: '€ 14.400,00' },
        { label: 'IVA 22%', value: '€ 3.168,00' },
        { label: 'Totale fattura', value: '€ 17.568,00', total: true },
      ]}
    />
  )

  const document22 = (
    <DocumentCard
      date="22 SETTEMBRE"
      label="FATTURA DI ACQUISTO"
      title="Acquisto di materiale di consumo"
      description="NOVA TECH acquista materiale di consumo per € 600, oltre IVA al 22%. La fattura viene pagata immediatamente in contanti. Registra prima la fattura e poi il pagamento."
      number="004"
      rows={[
        { label: 'Materiale di consumo', value: '€ 600,00' },
        { label: 'IVA 22%', value: '€ 132,00' },
        { label: 'Totale fattura', value: '€ 732,00', total: true },
      ]}
    />
  )

  const document24 = (
    <DocumentCard
      date="24 SETTEMBRE"
      label="NOTA DI CREDITO RICEVUTA"
      title="Reso di merci difettose"
      description="Una parte delle merci acquistate il 20 settembre risulta inutilizzabile. NOVA TECH restituisce merci per € 2.000. Il fornitore emette una nota di credito con IVA al 22%. La fattura originaria non è ancora stata pagata."
      number="005"
      rows={[
        { label: 'Riferimento', value: 'Fattura del 20/09' },
        { label: 'Merci restituite', value: '€ 2.000,00' },
        { label: 'IVA 22%', value: '€ 440,00' },
        { label: 'Totale nota di credito', value: '€ 2.440,00', total: true },
      ]}
    />
  )

  const document25 = (
    <DocumentCard
      date="25 SETTEMBRE"
      label="NOTA DI CREDITO RICEVUTA"
      title="Abbuono sulle merci trattenute"
      description="Alcune delle merci non restituite presentano lievi difetti, ma possono essere utilizzate. NOVA TECH decide di conservarle. Il fornitore concede un abbuono di € 300, oltre IVA al 22%, ed emette una seconda nota di credito."
      number="006"
      rows={[
        { label: 'Riferimento', value: 'Fattura del 20/09' },
        { label: 'Abbuono concesso', value: '€ 300,00' },
        { label: 'IVA 22%', value: '€ 66,00' },
        { label: 'Totale nota di credito', value: '€ 366,00', total: true },
      ]}
    />
  )

  const document28 = (
    <DocumentCard
      date="28 SETTEMBRE"
      label="OPERAZIONE BANCARIA"
      title="Saldo del debito verso il fornitore"
      description="NOVA TECH dispone un bonifico bancario per saldare il debito residuo relativo alla fattura del 20 settembre, tenendo conto delle due note di credito ricevute. Non sono previste commissioni bancarie."
      number="007"
      rows={[
        { label: 'Fattura del 20/09', value: '€ 17.568,00' },
        { label: 'Nota di credito del 24/09', value: '− € 2.440,00' },
        { label: 'Nota di credito del 25/09', value: '− € 366,00' },
        { label: 'Modalità di pagamento', value: 'Bonifico bancario' },
      ]}
    />
  )

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">N</div>
          <div>
            <strong>NOVA TECH</strong>
            <span>GESTIONE AZIENDALE</span>
          </div>
        </div>
        <span className="top-label">AREA STUDENTI</span>
      </header>

      {!started ? (
        <main className="welcome">
          <div className="welcome-content">
            <span className="eyebrow">SIMULAZIONE AZIENDALE · ECONOMIA AZIENDALE</span>
            <h1>Benvenuto in<br /><span>NOVA TECH.</span></h1>
            <p>
              La tua carriera da contabile inizia qui. Gestisci i documenti,
              registra le operazioni e accompagna l'azienda verso il successo.
            </p>

            <div className="login-card">
              <h2>Identificati per iniziare</h2>
              <label>Nome</label>
              <input
                value={student.name}
                onChange={e => setStudent({ ...student, name: e.target.value })}
                placeholder="Il tuo nome"
              />
              <label>Cognome</label>
              <input
                value={student.surname}
                onChange={e => setStudent({ ...student, surname: e.target.value })}
                placeholder="Il tuo cognome"
              />
              <label>Classe</label>
              <input
                value={student.className}
                onChange={e => setStudent({ ...student, className: e.target.value })}
                placeholder="Es. 3A SIA"
              />
              <button
                disabled={!student.name.trim() || !student.surname.trim() || !student.className.trim()}
                onClick={() => setStarted(true)}
              >
                ENTRA IN AZIENDA <span>→</span>
              </button>
            </div>
          </div>

          <div className="welcome-decoration">
            <div className="circle circle-one"></div>
            <div className="circle circle-two"></div>
            <div className="floating-card">
              <span>IL TUO NUOVO INCARICO</span>
              <strong>Responsabile<br />amministrativo</strong>
              <div className="floating-icon">📈</div>
            </div>
            <div className="decoration-caption">PRECISIONE · STRATEGIA · RISULTATI</div>
          </div>
        </main>
      ) : activeMission === 0 ? (
        <main className="dashboard">
          <div className="welcome-student">
            <div>
              <span className="eyebrow">AREA PERSONALE · {student.className.toUpperCase()}</span>
              <h1>Benvenuto, {student.name}!</h1>
              <p>Sei pronto a gestire la contabilità di NOVA TECH?</p>
            </div>
            <div className="avatar">{student.name.charAt(0).toUpperCase()}</div>
          </div>

          <section className="company-banner">
            <div>
              <span>LA TUA AZIENDA</span>
              <h2>NOVA TECH</h2>
              <p>Un'impresa commerciale. Una nuova sfida. La tua contabilità.</p>
            </div>
            <div className="company-symbol">N</div>
          </section>

          <section className="stats">
            <div><span>MISSIONI COMPLETATE</span><strong>{completedCount} / 5</strong></div>
            <div><span>PUNTEGGIO</span><strong>{completedCount * 100} pt</strong></div>
            <div>
              <span>STATO</span>
              <strong className="active">
                {completedCount > 0 ? 'In attività' : 'In formazione'}
              </strong>
            </div>
          </section>

          <section className="missions-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">IL TUO PERCORSO</span>
                <h2>Le missioni</h2>
              </div>
              <span className="mission-count">01 — 05</span>
            </div>

            <div className="missions-grid">
              {missions.map(mission => {
                const isCompleted =
                  mission.id === 1 ? completed :
                  mission.id === 2 ? mission2Completed :
                  mission.id === 3 ? mission3Completed :
                  mission.id === 4 ? mission4Completed :
                  mission.id === 5 ? mission5Completed : false

                const isAvailable =
                  mission.id === 1 ||
                  (mission.id === 2 && completed) ||
                  (mission.id === 3 && mission2Completed) ||
                  (mission.id === 4 && mission3Completed) ||
                  (mission.id === 5 && mission4Completed)

                return (
                  <article
                    className={`mission-card ${isAvailable ? 'available' : 'locked'}`}
                    key={mission.id}
                  >
                    <div className="mission-top">
                      <span className="mission-icon">{mission.icon}</span>
                      <span className="mission-number">MISSIONE 0{mission.id}</span>
                    </div>
                    <h3>{mission.title}</h3>
                    <p>{mission.subtitle}</p>
                    <div className="mission-bottom">
                      <span>
                        {isCompleted ? 'Completata' : isAvailable ? 'Disponibile' : 'Bloccata'}
                      </span>
                      {isAvailable
                        ? (
                          <button onClick={() => {
                            setStep(0)
                            setActiveMission(mission.id)
                          }}>
                            {isCompleted ? 'RIVEDI →' : 'ENTRA →'}
                          </button>
                        )
                        : <span>🔒</span>}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </main>
      ) : activeMission === 1 ? (
        <main className="mission-page">
          <button className="back-button" onClick={() => setActiveMission(0)}>
            ← TORNA ALLE MISSIONI
          </button>

          <div className="mission-header">
            <span className="eyebrow">MISSIONE 01 · NOVA TECH</span>
            <h1>La nascita dell'impresa</h1>
            <p>Avvia l'attività e registra correttamente le prime operazioni contabili.</p>
          </div>

          {step === 0 && (
            <section className="mission-content">
              {document15}
              <TaskCard
                title="Registra la costituzione"
                description="Devi registrare l'apporto iniziale del titolare. Individua i valori conferiti e il conto che rappresenta il capitale di proprietà."
                hint="I beni e i valori conferiti si registrano in Dare. Il patrimonio netto si registra in Avere."
                buttonText="INIZIA LA REGISTRAZIONE"
                onClick={() => setStep(1)}
              />
            </section>
          )}

          {step === 1 && (
            <JournalEditor
              date="15 SETTEMBRE"
              document={document15}
              entries={entry15}
              setEntries={setEntry15}
              onCheck={checkEntry15}
              feedback={feedback15}
              success={success15}
              onContinue={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <section className="mission-content">
              {document16}
              <TaskCard
                title="Registra il versamento"
                description="Gli assegni bancari vengono versati sul conto corrente aziendale. Devi registrare l'aumento della disponibilità bancaria e la diminuzione degli assegni in portafoglio."
                hint="La Banca c/c aumenta e si registra in Dare. Gli assegni bancari diminuiscono e si registrano in Avere."
                buttonText="REGISTRA L'OPERAZIONE"
                onClick={() => setStep(3)}
              />
            </section>
          )}

          {step === 3 && (
            <JournalEditor
              date="16 SETTEMBRE"
              document={document16}
              entries={entry16}
              setEntries={setEntry16}
              onCheck={checkEntry16}
              feedback={feedback16}
              success={success16}
              onContinue={() => setStep(4)}
            />
          )}

          {step === 4 && (
            <section className="entry-card">
              <span className="eyebrow">MISSIONE COMPLETATA</span>
              <h2>Ottimo lavoro!</h2>
              <p>Hai registrato correttamente le prime due operazioni di NOVA TECH.</p>
              <div className="hint">
                <strong>Riepilogo delle registrazioni</strong>
                <p>15 settembre: costituzione dell'impresa per € 90.000.</p>
                <p>16 settembre: versamento degli assegni bancari per € 45.000.</p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  setStep(0)
                  setActiveMission(0)
                }}
              >
                TORNA ALLE MISSIONI →
              </button>
            </section>
          )}
        </main>
      ) : activeMission === 2 ? (
        <main className="mission-page">
          <button className="back-button" onClick={() => setActiveMission(0)}>
            ← TORNA ALLE MISSIONI
          </button>

          <div className="mission-header">
            <span className="eyebrow">MISSIONE 02 · NOVA TECH</span>
            <h1>I primi acquisti</h1>
            <p>L'azienda è operativa: registra i primi acquisti e gestisci correttamente l'IVA.</p>
          </div>

          {step === 0 && (
            <section className="mission-content">
              {document20}
              <TaskCard
                title="Registra la fattura"
                description="Devi rilevare il costo delle merci, il costo del trasporto, l'IVA a credito e il debito verso il fornitore."
                hint="Il trasporto addebitato dal fornitore concorre alla base imponibile IVA. Il debito verso il fornitore comprende l'intero importo della fattura."
                buttonText="INIZIA LA REGISTRAZIONE"
                onClick={() => setStep(1)}
              />
            </section>
          )}

          {step === 1 && (
            <JournalEditor
              date="20 SETTEMBRE"
              document={document20}
              entries={entry20}
              setEntries={setEntry20}
              onCheck={checkEntry20}
              feedback={feedback20}
              success={success20}
              onContinue={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <section className="mission-content">
              {document22}
              <TaskCard
                title="Registra la fattura"
                description="Prima di effettuare il pagamento, devi registrare la fattura ricevuta dal fornitore."
                hint="Rileva il costo del materiale di consumo e l'IVA a credito in Dare. Il debito verso il fornitore si registra in Avere."
                buttonText="REGISTRA LA FATTURA"
                onClick={() => setStep(3)}
              />
            </section>
          )}

          {step === 3 && (
            <JournalEditor
              date="22 SETTEMBRE · REGISTRAZIONE FATTURA"
              document={document22}
              entries={entry22Invoice}
              setEntries={setEntry22Invoice}
              onCheck={checkEntry22Invoice}
              feedback={feedback22Invoice}
              success={success22Invoice}
              onContinue={() => setStep(4)}
            />
          )}

          {step === 4 && (
            <section className="mission-content">
              {document22}
              <TaskCard
                title="Registra il pagamento"
                description="La fattura è stata registrata. Ora NOVA TECH salda immediatamente il debito verso il fornitore pagando in contanti."
                hint="Il debito verso il fornitore diminuisce e si registra in Dare. Il denaro in cassa diminuisce e si registra in Avere."
                buttonText="REGISTRA IL PAGAMENTO"
                onClick={() => setStep(5)}
              />
            </section>
          )}

          {step === 5 && (
            <JournalEditor
              date="22 SETTEMBRE · PAGAMENTO"
              document={document22}
              entries={entry22Payment}
              setEntries={setEntry22Payment}
              onCheck={checkEntry22Payment}
              feedback={feedback22Payment}
              success={success22Payment}
              onContinue={() => setStep(6)}
            />
          )}

          {step === 6 && (
            <section className="entry-card">
              <span className="eyebrow">MISSIONE COMPLETATA</span>
              <h2>Complimenti!</h2>
              <p>
                Hai registrato correttamente i primi acquisti di NOVA TECH,
                distinguendo la fattura dal successivo pagamento.
              </p>
              <div className="hint">
                <strong>Riepilogo delle registrazioni</strong>
                <p>
                  20 settembre: acquisto merci e trasporto per un imponibile
                  di € 14.400, IVA € 3.168, totale € 17.568.
                </p>
                <p>
                  22 settembre – fattura: materiale di consumo € 600,
                  IVA € 132, debiti v/fornitori € 732.
                </p>
                <p>
                  22 settembre – pagamento: debiti v/fornitori in Dare
                  € 732 e Denaro in cassa in Avere € 732.
                </p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  setStep(0)
                  setActiveMission(0)
                }}
              >
                TORNA ALLE MISSIONI →
              </button>
            </section>
          )}
        </main>
      ) : activeMission === 3 && mission2Completed ? (
        <main className="mission-page">
          <button className="back-button" onClick={() => setActiveMission(0)}>
            ← TORNA ALLE MISSIONI
          </button>

          <div className="mission-header">
            <span className="eyebrow">MISSIONE 03 · NOVA TECH</span>
            <h1>Gestire gli imprevisti</h1>
            <p>Gestisci le rettifiche degli acquisti e salda correttamente il debito residuo verso il fornitore.</p>
          </div>

          {step === 0 && (
            <section className="mission-content">
              {document24}
              <TaskCard
                title="Registra il reso di merci"
                description="Esamina la nota di credito ricevuta dal fornitore e registra la rettifica dell'acquisto del 20 settembre."
                hint="La nota di credito riduce il debito verso il fornitore, il costo delle merci acquistate e l'IVA a credito."
                buttonText="INIZIA LA REGISTRAZIONE"
                onClick={() => setStep(1)}
              />
            </section>
          )}

          {step === 1 && (
            <JournalEditor
              date="24 SETTEMBRE"
              document={document24}
              entries={entry24}
              setEntries={setEntry24}
              onCheck={checkEntry24}
              feedback={feedback24}
              success={success24}
              onContinue={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <section className="mission-content">
              {document25}
              <TaskCard
                title="Registra l'abbuono"
                description="Le merci rimangono in azienda, ma il fornitore concede una riduzione del prezzo. Registra la seconda nota di credito."
                hint="Un abbuono ottenuto dal fornitore è una rettifica del costo d'acquisto. Ricorda di rettificare anche l'IVA."
                buttonText="REGISTRA L'ABBUONO"
                onClick={() => setStep(3)}
              />
            </section>
          )}

          {step === 3 && (
            <JournalEditor
              date="25 SETTEMBRE"
              document={document25}
              entries={entry25}
              setEntries={setEntry25}
              onCheck={checkEntry25}
              feedback={feedback25}
              success={success25}
              onContinue={() => setStep(4)}
            />
          )}

          {step === 4 && (
            <section className="mission-content">
              {document28}
              <TaskCard
                title="Calcola e salda il debito residuo"
                description="Calcola quanto NOVA TECH deve ancora pagare per la fattura del 20 settembre e registra il bonifico bancario."
                hint="Sottrai dal totale della fattura il totale di entrambe le note di credito. Il pagamento estingue il debito residuo."
                buttonText="REGISTRA IL PAGAMENTO"
                onClick={() => setStep(5)}
              />
            </section>
          )}

          {step === 5 && (
            <JournalEditor
              date="28 SETTEMBRE"
              document={document28}
              entries={entry28}
              setEntries={setEntry28}
              onCheck={checkEntry28}
              feedback={feedback28}
              success={success28}
              onContinue={() => setStep(6)}
            />
          )}

          {step === 6 && (
            <section className="entry-card">
              <span className="eyebrow">MISSIONE COMPLETATA</span>
              <h2>Imprevisti superati!</h2>
              <p>Hai gestito le rettifiche degli acquisti e saldato il debito residuo. La contabilità di NOVA TECH è aggiornata.</p>
              <div className="hint">
                <strong>Riepilogo delle registrazioni</strong>
                <p>24 settembre: reso di merci € 2.000, IVA € 440, riduzione del debito € 2.440.</p>
                <p>25 settembre: abbuono € 300, IVA € 66, riduzione del debito € 366.</p>
                <p>28 settembre: saldo con bonifico bancario del debito residuo di € 14.762.</p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  setStep(0)
                  setActiveMission(0)
                }}
              >
                TORNA ALLE MISSIONI →
              </button>
            </section>
          )}
        </main>
      ) : (activeMission === 4 && mission3Completed) || (activeMission === 5 && mission4Completed) ? (
        <AdvancedMission key={activeMission} id={activeMission} step={step} setStep={setStep}
          onExit={() => { setStep(0); setActiveMission(0) }}
          onComplete={() => activeMission === 4 ? setMission4Completed(true) : setMission5Completed(true)} />
      ) : (
        <main className="mission-page">
          <button className="back-button" onClick={() => setActiveMission(0)}>
            ← TORNA ALLE MISSIONI
          </button>
          <div className="mission-header">
            <h1>Missione non ancora disponibile</h1>
            <p>Completa le missioni precedenti per proseguire.</p>
          </div>
        </main>
      )}

      {started && activeMission > 0 && activeMission <= 5 && <Calculator />}

      <footer>
        NOVA TECH <span>·</span> LABORATORIO DI ECONOMIA AZIENDALE
      </footer>
    </div>
  )
}

export default App
