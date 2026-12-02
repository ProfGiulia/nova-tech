
import { useState, useEffect, useLayoutEffect, useId, useRef, createContext, useContext } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

// Nuovo percorso: azzeramento una sola volta dei dati delle edizioni precedenti.
const DATA_VERSION = 'nova-tech-v3'
const VERSION_KEY = `${DATA_VERSION}-version`
const storageKey = key => `${DATA_VERSION}-${key.replace(/^nova-tech-/, '')}`
function prepareStorage() {
  try {
    if (localStorage.getItem(VERSION_KEY) === '1') return
    const obsolete = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('nova-tech-') && !key.startsWith(`${DATA_VERSION}-`)) obsolete.push(key)
    }
    obsolete.forEach(key => localStorage.removeItem(key))
    localStorage.setItem(VERSION_KEY, '1')
  } catch (error) {
    console.warn('Memoria locale non disponibile:', error)
  }
}
prepareStorage()

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey(key))
      if (saved === null) return initialValue
      const parsed = JSON.parse(saved)
      if (key.startsWith('nova-tech-entry-') && Array.isArray(parsed)) {
        const renamedAccounts = {
          'Cassa': 'Denaro in cassa',
          'Assegni bancari': 'Assegni',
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
      localStorage.setItem(storageKey(key), JSON.stringify(value))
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
  { id: 5, title: 'Contabilità sotto controllo – Caso riepilogativo', subtitle: 'Documenti aziendali da elaborare in autonomia', icon: '📊' },
]

const MAX_SCORE = missions.length * 100
const HINT_COST = 10
const percentage = score => (score / MAX_SCORE * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%'

// Quadro dei conti TE213FT: 174 conti, con le denominazioni gia adottate in Nova Tech.
const accountOptions = [
  "Costi di impianto", // 01.01
  "Brevetti", // 01.03
  "Software", // 01.04
  "Avviamento", // 01.05
  "Fondo ammortamento costi di impianto", // 01.11
  "Fondo ammortamento brevetti", // 01.13
  "Fondo ammortamento software", // 01.14
  "Fondo ammortamento avviamento", // 01.15
  "Fornitori immobilizzazioni immateriali c/acconti", // 01.20
  "Fabbricati", // 02.01
  "Impianti e macchinari", // 02.02
  "Attrezzature commerciali", // 02.04
  "Attrezzature informatiche", // 02.05
  "Mobili e arredi", // 02.06
  "Automezzi", // 02.07
  "Imballaggi durevoli", // 02.08
  "Fondo ammortamento fabbricati", // 02.11
  "Fondo ammortamento impianti e macchinari", // 02.12
  "Fondo ammortamento attrezzature commerciali", // 02.14
  "Fondo ammortamento attrezzature informatiche", // 02.15
  "Fondo ammortamento mobili e arredi", // 02.16
  "Fondo ammortamento automezzi", // 02.17
  "Fondo ammortamento imballaggi durevoli", // 02.18
  "Fornitori immobilizzazioni materiali c/acconti", // 02.30
  "Mutui attivi", // 03.01
  "Materiali di consumo", // 04.01
  "Merci", // 04.04
  "Fornitori c/acconti", // 04.10
  "Crediti v/clienti", // 05.01
  "Fatture da emettere", // 05.02
  "Crediti commerciali diversi", // 05.03
  "Clienti c/costi anticipati", // 05.05
  "Cambiali attive", // 05.06
  "Cambiali allo sconto", // 05.07
  "Cambiali all’incasso", // 05.08
  "Crediti da liquidare", // 05.09
  "Crediti insoluti", // 05.10
  "Cambiali insolute", // 05.11
  "Crediti per acconti da clienti", // 05.15
  "Fondo svalutazione crediti", // 05.20
  "IVA ns/credito", // 06.01
  "IVA c/acconto", // 06.02
  "Crediti per IVA", // 06.03
  "Crediti v/Istituti previdenziali", // 06.04
  "Crediti per cauzioni", // 06.05
  "Crediti diversi", // 06.10
  "Personale c/acconti", // 06.20
  "Banche c/c attivi", // 08.01
  "C/c postali", // 08.02
  "Assegni", // 08.10
  "Denaro in cassa", // 08.20
  "Valori bollati", // 08.21
  "Ratei attivi", // 09.01
  "Risconti attivi", // 09.02
  "Patrimonio netto", // 10.01
  "Prelevamenti extragestione", // 10.02
  "Titolare c/ritenute subite", // 10.03
  "Utile d’esercizio", // 10.04
  "Perdita d’esercizio", // 10.05
  "Fondo responsabilità civile", // 11.01
  "Fondo manutenzioni programmate", // 11.10
  "Debiti per TFR", // 12.01
  "Mutui passivi", // 13.01
  "Banche c/Ri.Ba. sbf", // 13.10
  "Banche c/anticipi su fatture", // 13.11
  "Sovvenzioni bancarie", // 13.15
  "Banche c/c passivi", // 13.20
  "Banche c/interessi maturati", // 13.21
  "Debiti v/altri finanziatori", // 13.30
  "Debiti v/fornitori", // 14.01
  "Fatture da ricevere", // 14.02
  "Debiti commerciali diversi", // 14.03
  "Cambiali passive", // 14.06
  "Debiti da liquidare", // 14.09
  "Debiti per acconti a fornitori", // 14.15
  "Clienti c/acconti", // 14.20
  "IVA ns/debito", // 15.01
  "Debiti per ritenute da versare", // 15.02
  "Debiti per IVA", // 15.03
  "Debiti fiscali diversi", // 15.04
  "Debiti v/Istituti previdenziali", // 15.06
  "Debiti per cauzioni", // 15.07
  "Personale c/retribuzioni", // 15.20
  "Personale c/liquidazione", // 15.21
  "Debiti v/fondi pensione", // 15.22
  "Cedente c/cessione", // 15.23
  "Debiti diversi", // 15.30
  "Ratei passivi", // 16.01
  "Risconti passivi", // 16.02
  "Bilancio di apertura", // 18.01
  "Bilancio di chiusura", // 18.02
  "IVA c/liquidazione", // 18.10
  "Istituti previdenziali", // 18.11
  "Banca c/c", // 18.20
  "Beni di terzi", // 19.01
  "Depositanti beni", // 19.02
  "Impegni per beni in leasing", // 19.11
  "Creditori c/leasing", // 19.12
  "Rischi per fideiussioni", // 19.21
  "Creditori per fideiussioni", // 19.22
  "Merci c/vendite", // 20.01
  "Merci c/vendite on line", // 20.02
  "Servizi on line", // 20.03
  "Resi su vendite", // 20.10
  "Ribassi e abbuoni passivi", // 20.11
  "Premi su vendite", // 20.12
  "Fitti attivi", // 20.15
  "Proventi vari", // 20.16
  "Arrotondamenti attivi", // 20.17
  "Plusvalenze", // 20.20
  "Sopravvenienze attive", // 20.21
  "Insussistenze attive", // 20.22
  "Rimborsi costi di vendita", // 20.30
  "Merci c/acquisti", // 30.01
  "Materiali di consumo c/acquisti", // 30.02
  "Merci c/apporti", // 30.05
  "Resi su acquisti", // 30.10
  "Ribassi e abbuoni attivi", // 30.11
  "Premi su acquisti", // 30.12
  "Spese di trasporto", // 31.01
  "Costi per energia", // 31.02
  "Pubblicità", // 31.03
  "Consulenze", // 31.04
  "Costi telefonici", // 31.05
  "Costi di vigilanza", // 31.06
  "Costi postali", // 31.07
  "Assicurazioni", // 31.08
  "Costi per i locali", // 31.09
  "Manutenzioni e riparazioni", // 31.10
  "Costi di etichettatura", // 31.11
  "Provvigioni passive", // 31.13
  "Costi di incasso", // 31.14
  "Commissioni bancarie", // 31.15
  "Costi di tenuta c/c", // 31.16
  "Fitti passivi", // 32.01
  "Canoni di leasing", // 32.02
  "Salari e stipendi", // 33.01
  "Oneri sociali", // 33.02
  "TFR", // 33.03
  "Ammortamento costi di impianto", // 34.01
  "Ammortamento brevetti", // 34.03
  "Ammortamento software", // 34.04
  "Ammortamento avviamento", // 34.05
  "Ammortamento fabbricati", // 35.01
  "Ammortamento impianti e macchinari", // 35.02
  "Ammortamento attrezzature commerciali", // 35.04
  "Ammortamento attrezzature informatiche", // 35.05
  "Ammortamento mobili e arredi", // 35.06
  "Ammortamento automezzi", // 35.07
  "Ammortamento imballaggi durevoli", // 35.08
  "Svalutazione crediti", // 36.20
  "Merci c/esistenze iniziali", // 37.01
  "Materiali di consumo c/esistenze iniziali", // 37.02
  "Merci c/rimanenze finali", // 37.10
  "Materiali di consumo c/rimanenze finali", // 37.11
  "Accantonamento per responsabilità civile", // 38.01
  "Accantonamento per manutenzioni programmate", // 38.10
  "Arrotondamenti passivi", // 39.01
  "Oneri fiscali diversi", // 39.02
  "Perdite su crediti", // 39.05
  "Accantonamento per imposte indirette", // 39.06
  "Minusvalenze", // 39.10
  "Sopravvenienze passive", // 39.11
  "Insussistenze passive", // 39.12
  "Interessi attivi da clienti", // 40.01
  "Interessi attivi bancari", // 40.02
  "Interessi attivi postali", // 40.03
  "Proventi finanziari diversi", // 40.20
  "Interessi passivi a fornitori", // 41.01
  "Interessi passivi bancari", // 41.02
  "Sconti passivi bancari", // 41.03
  "Interessi passivi su mutui", // 41.04
  "Oneri finanziari diversi", // 41.20
  "Conto di risultato economico", // 90.01
]

const makeRows = number =>
  Array.from({ length: number }, () => ({
    account: '',
    debit: '',
    credit: '',
  }))

function formatEuro(value) {
  return Number(value || 0).toLocaleString('it-IT', { useGrouping: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 })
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
    if (event.key === 'Enter' || event.code === 'NumpadEnter') {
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

function normalizeAmountInput(text, pasted = false) {
  let value = String(text).replace(/\s/g, '')
  if (pasted) {
    // Accetta anche importi copiati da un documento: 17.568,00.
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{0,2})?$/.test(value)) value = value.replace(/\./g, '')
  }
  value = value.replace(',', '.')
  return /^\d{0,12}(?:\.\d{0,2})?$/.test(value) ? value : null
}

function JournalAmount({ value, field, disabled, rowNumber, onChange, onKeyDown }) {
  const [editing, setEditing] = useState(false)
  const raw = String(value ?? '')
  const shown = editing ? raw.replace('.', ',') : raw && Number.isFinite(Number(raw)) ? formatEuro(raw) : raw.replace('.', ',')
  return <input
    type="text" inputMode="decimal" data-journal-amount={field}
    autoComplete="off" spellCheck={false} placeholder="0,00" value={shown}
    disabled={disabled}
    onFocus={() => setEditing(true)}
    onBlur={() => {
      setEditing(false)
      if (raw === '.') onChange('')
    }}
    onChange={event => {
      const normalized = normalizeAmountInput(event.target.value)
      if (normalized !== null) onChange(normalized)
    }}
    onPaste={event => {
      const normalized = normalizeAmountInput(event.clipboardData.getData('text'), true)
      if (normalized !== null) { event.preventDefault(); onChange(normalized) }
    }}
    onKeyDown={onKeyDown}
    aria-label={`${field === 'debit' ? 'Dare' : 'Avere'} riga ${rowNumber}`}
    style={{width:'100%', minWidth:0, padding:'10px', border:'1px solid #d8dee8', borderRadius:'7px', fontVariantNumeric:'tabular-nums'}}
  />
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
  lockCompleted = true,
}) {
  const locked = lockCompleted && success
  const rowRefs = useRef([])
  const checkButtonRef = useRef(null)
  const continueButtonRef = useRef(null)

  function focusDebit(index) {
    rowRefs.current[index]?.querySelector('[data-journal-amount]')?.focus()
  }

  function handleAmountKeyDown(event, index) {
    if ((event.key !== 'Enter' && event.code !== 'NumpadEnter') || event.nativeEvent?.isComposing || locked) return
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

              <JournalAmount value={row.debit} field="debit" rowNumber={index + 1}
                disabled={locked} onChange={value => updateRow(index, 'debit', value)}
                onKeyDown={event => handleAmountKeyDown(event, index)} />
              <JournalAmount value={row.credit} field="credit" rowNumber={index + 1}
                disabled={locked} onChange={value => updateRow(index, 'credit', value)}
                onKeyDown={event => handleAmountKeyDown(event, index)} />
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

        {!success && <HintPanel />}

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

const HintContext = createContext(null)
const baseHints = {
  "1": [
    "I beni e i valori conferiti si registrano in Dare. Il patrimonio netto si registra in Avere.",
    "La Banca c/c aumenta e si registra in Dare. Gli assegni diminuiscono e si registrano in Avere."
  ],
  "2": [
    "Il trasporto addebitato dal fornitore concorre alla base imponibile IVA. Il debito verso il fornitore comprende l'intero importo della fattura.",
    "Rileva il costo del materiale di consumo e l'IVA a credito in Dare. Il debito verso il fornitore si registra in Avere.",
    "Il debito verso il fornitore diminuisce e si registra in Dare. Il denaro in cassa diminuisce e si registra in Avere."
  ],
  "3": [
    "La nota di credito riduce il debito verso il fornitore, il costo delle merci acquistate e l'IVA a credito.",
    "Un abbuono ottenuto dal fornitore è una rettifica del costo d'acquisto. Ricorda di rettificare anche l'IVA.",
    "Sottrai dal totale della fattura il totale di entrambe le note di credito. Il pagamento estingue il debito residuo."
  ]
}

function HintPanel({ hint }) {
  const policy = useContext(HintContext)
  const text = hint || policy?.hint
  const [reviewHint, setReviewHint] = useState(false)
  if (!text) return null
  const revealed = reviewHint || Boolean(policy?.revealed)
  function revealHint() {
    if (revealed) return
    if (policy?.completed || !policy) setReviewHint(true)
    else if (window.confirm(`Consultare questo suggerimento costa ${HINT_COST} punti. Vuoi continuare? La penalità viene applicata una sola volta.`)) policy.reveal()
  }
  return <div className="hint">
    <strong>💡 Suggerimento</strong>
    {revealed ? <><p>{text}</p>{policy?.revealed && <small>Suggerimento già consultato · −{HINT_COST} punti</small>}</> : <>
      <p style={{fontSize:13}}>{policy?.completed ? 'Puoi consultarlo gratuitamente durante il ripasso.' : `Facoltativo · ${HINT_COST} punti di penalità, una sola volta.`}</p>
      <button type="button" onClick={revealHint} style={{padding:'9px 12px', border:'1px solid #c59a50', borderRadius:8, background:'#fff',color:'#75501d',fontWeight:700,cursor:'pointer'}}>
        {policy?.completed ? 'MOSTRA SUGGERIMENTO' : `MOSTRA SUGGERIMENTO (−${HINT_COST} PT)`}
      </button>
    </>}
    {policy && !policy.completed && <p style={{fontSize:12,marginTop:8}}>Punti ancora disponibili per la missione: {policy.remaining}/100</p>}
  </div>
}

function TaskCard({ title, description, hint, buttonText, onClick }) {
  return <div className="task-card">
    <span className="eyebrow">IL TUO INCARICO</span>
    <h2>{title}</h2><p>{description}</p>
    <HintPanel hint={hint} />
    <button className="primary-button" onClick={onClick}>{buttonText} →</button>
  </div>
}

// Calcolatrice: parser aritmetico, senza eval.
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
  const [tape, setTape] = useState([])
  const [error, setError] = useState('')
  const [solved, setSolved] = useState(false)
  const [accumulator, setAccumulator] = useState(0)
  const [justAccumulated, setJustAccumulated] = useState(false)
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

  const displayNumber = value => Number(value).toLocaleString('it-IT', { useGrouping:'always', maximumFractionDigits: 12 })
  function addToTape(line) { setTape(previous => [...previous.slice(-199), line]) }

  function solve() {
    if (!expression.trim()) return
    try {
      const result = calculateExpression(expression)
      setHistory(`${expression} =`)
      addToTape(`${expression} = ${displayNumber(result.replace(',', '.'))}`)
      setExpression(result)
      setError('')
      setSolved(true)
      setJustAccumulated(false)
    } catch (problem) {
      setError(problem.message)
      setSolved(false)
    }
  }

  function press(key) {
    if (key === '=') { solve(); return }
    if (key === '+=') {
      if (!expression.trim() || justAccumulated) return
      try {
        const value = Number(calculateExpression(expression).replace(',', '.'))
        const total = Number((accumulator + value).toPrecision(14))
        if (!Number.isFinite(total) || Math.abs(total) > 1e15) throw new Error('Risultato fuori limite')
        setHistory(`${displayNumber(accumulator)} + (${expression})`)
        addToTape(`+ ${displayNumber(value)} → ${displayNumber(total)}`)
        setAccumulator(total)
        setExpression(total.toLocaleString('it-IT', { useGrouping:false, maximumFractionDigits:12 }))
        setError(''); setSolved(true); setJustAccumulated(true)
      } catch (problem) { setError(problem.message) }
      return
    }
    setError('')
    setJustAccumulated(false)
    if (key === 'AC') {
      setExpression(''); setHistory(''); setSolved(false); setAccumulator(0); return
    }
    if (key === '⌫') {
      setExpression(previous => previous.slice(0, -1))
      setSolved(false); return
    }
    const startNew = solved && /^[0-9,.(]$/.test(key)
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
            if (event.key === 'Escape') { event.preventDefault(); closeCalculator(); return }
            if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent?.isComposing) return
            if (event.key === 'Enter' || event.code === 'NumpadEnter' || event.key === '=') {
              event.preventDefault(); solve(); inputRef.current?.focus(); return
            }
            const keyboardKey = event.code === 'NumpadDecimal' && (event.key === '.' || event.key === ',') ? ',' : (({ '*':'×', '/':'÷', '-':'−', '.':',' })[event.key] || event.key)
            const accepted = /^[0-9,()+%]$/.test(keyboardKey) || ['×','÷','−'].includes(keyboardKey)
            if (accepted && (event.target !== inputRef.current || solved)) {
              event.preventDefault(); press(keyboardKey); inputRef.current?.focus()
            } else if (event.key === 'Backspace' && event.target !== inputRef.current) {
              event.preventDefault(); press('⌫'); inputRef.current?.focus()
            }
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
                  setError(''); setSolved(false); setJustAccumulated(false)
                }}
              />
              {error && <span className="nova-calc-error" role="alert">{error}</span>}
            </div>
            <div className="nova-calc-keys">
              {keys.map(([key, label, className]) => (
                <button key={key} type="button" className={className || ''} aria-label={label || key} onClick={() => { press(key); inputRef.current?.focus() }}>{key}</button>
              ))}
              <button type="button" className="nova-calc-op" style={{gridColumn:'span 2'}} aria-label="Aggiungi al totale accumulato" onClick={() => {press('+='); inputRef.current?.focus()}}>+=</button>
              <button type="button" className="nova-calc-equals" style={{gridColumn:'span 2'}} aria-label="Calcola risultato" onClick={() => {press('='); inputRef.current?.focus()}}>=</button>
            </div>
            <span className="nova-calc-note">% significa diviso per 100. += aggiunge il risultato al totale accumulato; AC azzera anche il totale. Puoi usare il tastierino numerico.</span>
            <span className="nova-calc-note" style={{fontWeight:700}}>Totale accumulato: {displayNumber(accumulator)}</span>
            <div style={{marginTop:12,padding:10,borderRadius:8,background:'#f4f0e5',color:'#17283e',font:'12px/1.5 ui-monospace, Consolas, monospace'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:6,marginBottom:6}}>
                <strong>ROTOLO OPERAZIONI</strong>
                <button type="button" onClick={() => setTape([])} style={{padding:'5px 8px',fontSize:10}}>SVUOTA</button>
              </div>
              <div role="log" aria-label="Storico operazioni" style={{maxHeight:115,overflowY:'auto',overflowWrap:'anywhere'}}>
                {tape.length ? [...tape].reverse().map((line,i)=><div key={i} style={{padding:'4px 0',borderTop:'1px dashed #c9c4b8',textAlign:'right'}}>{line}</div>) : <div>Nessuna operazione.</div>}
              </div>
            </div>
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
        rows: [documentRow('Beneficiario', 'Logistica Tirrena S.r.l.'), documentRow('Riferimento', 'Fattura del 02/10'), documentRow('Totale fattura', '€ 366,00'), documentRow('Pagamento', 'Bonifico bancario')],
        task: 'Registra il pagamento del trasporto',
        instruction: 'Registra il saldo del debito verso il vettore mediante bonifico.',
        hint: 'La fattura del trasporto è già stata rilevata: il pagamento estingue il debito, senza registrare nuovamente il costo o l’IVA.',
        expected: [debit('Debiti v/fornitori', 366), credit('Banca c/c', 366)],
        summary: '3 ottobre: saldo del debito verso il vettore mediante bonifico di € 366.',
      },
      {
        date: '04 OTTOBRE', number: '011', label: 'FATTURA DI ACQUISTO',
        title: 'Acquisto franco magazzino compratore',
        description: 'NOVA TECH acquista da Prisma S.r.l. merci per € 4.200, oltre IVA al 22%. La consegna è franco magazzino compratore, porto franco. Le spese di trasporto sostenute dal venditore ammontano a € 200, oltre IVA ad aliquota ordinaria, come da fattura di Logistica Tirrena S.r.l. intestata a Prisma S.r.l. Il pagamento delle merci è differito.',
        rows: [documentRow('Fornitore', 'Prisma S.r.l.'), documentRow('Merci', '€ 4.200,00'), documentRow('IVA', '22%'), documentRow('Consegna', 'FMC · porto franco'), documentRow('Corriere', 'Logistica Tirrena S.r.l.'), documentRow('Trasporto sostenuto dal venditore', '€ 200,00 + IVA'), documentRow('Intestatario fattura del corriere', 'Prisma S.r.l.'), documentRow('Pagamento merci', 'Differito')],
        task: 'Registra il nuovo acquisto',
        instruction: 'Determina quali costi devono essere rilevati nella contabilità di NOVA TECH.',
        hint: 'Con la clausola franco magazzino compratore, il venditore sostiene il costo del trasporto. In questo caso il compratore registra solo ciò che gli è fatturato.',
        expected: [debit('Merci c/acquisti', 4200), debit('IVA ns/credito', 924), credit('Debiti v/fornitori', 5124)],
        summary: '4 ottobre: fattura merci € 5.124, senza spese di trasporto a carico di NOVA TECH.',
      },
    ],
  },
  5: {
    title: 'Contabilità sotto controllo – Caso riepilogativo',
    description: 'Caso riepilogativo: consulta il fascicolo dei documenti aziendali, individua le operazioni, calcola gli importi e scegli autonomamente i conti da utilizzare.',
    finishTitle: 'Complimenti, contabile di NOVA TECH!',
    finishText: 'Hai completato il percorso di cinque missioni. Hai gestito costituzione, acquisti, rettifiche, spese accessorie e pagamenti.',
    operations: [
      {
        date: '07 OTTOBRE', number: '012', label: 'FATTURA DI ACQUISTO',
        title: 'Una nuova fornitura di merci',
        description: 'Orion S.r.l. emette fattura per una nuova fornitura di merci a NOVA TECH. Consegna a carico del venditore, pagamento differito tramite bonifico bancario.',
        rows: [documentRow('Fornitore', 'Orion S.r.l.'), documentRow('Merci', '€ 4.800,00'), documentRow('IVA', 'Aliquota ordinaria'), documentRow('Pagamento', 'Differito · bonifico')],
        task: 'Elabora il documento n. 012', instruction: 'Registra l’operazione nel libro giornale.',
        expected: [debit('Merci c/acquisti', 4800), debit('IVA ns/credito', 1056), credit('Debiti v/fornitori', 5856)],
        summary: '7 ottobre: fattura Orion S.r.l. € 5.856.',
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
        title: 'Nota di variazione per difetti lievi',
        description: 'Orion S.r.l. riconosce a NOVA TECH una riduzione del prezzo di € 150, oltre IVA ad aliquota ordinaria, per difetti lievi delle merci consegnate il 7 ottobre. Le merci rimangono in azienda; la fattura originaria non è stata saldata.',
        rows: [documentRow('Emittente', 'Orion S.r.l.'), documentRow('Riferimento', 'Fattura del 07/10'), documentRow('Riduzione del prezzo', '€ 150,00'), documentRow('IVA', 'Aliquota ordinaria')],
        task: 'Elabora il documento n. 014', instruction: 'Registra l’operazione nel libro giornale.',
        expected: [debit('Debiti v/fornitori', 183), credit('Ribassi e abbuoni attivi', 150), credit('IVA ns/credito', 33)],
        summary: '9 ottobre: nota di credito Orion S.r.l. € 183.',
      },
      {
        date: '11 OTTOBRE', number: '015', label: 'OPERAZIONE BANCARIA',
        title: 'Bonifico a Orion S.r.l.',
        description: 'NOVA TECH salda con bonifico il debito residuo relativo alla fattura del 7 ottobre, tenendo conto della nota di credito del 9 ottobre. Nessuna commissione bancaria.',
        rows: [documentRow('Beneficiario', 'Orion S.r.l.'), documentRow('Documenti di riferimento', '012 e 014'), documentRow('Pagamento', 'Bonifico bancario')],
        task: 'Elabora il documento n. 015', instruction: 'Consulta il fascicolo e registra l’operazione nel libro giornale.',
        expected: [debit('Debiti v/fornitori', 5673), credit('Banca c/c', 5673)],
        summary: '11 ottobre: saldo del debito residuo verso Orion S.r.l. € 5.673.',
      },
      {
        date: '12 OTTOBRE', number: '016', label: 'QUIETANZA DI PAGAMENTO',
        title: 'Saldo in contanti',
        description: 'NOVA TECH paga in contanti la fattura di UfficioPiù S.r.l. dell’8 ottobre per materiali di consumo.',
        rows: [documentRow('Beneficiario', 'UfficioPiù S.r.l.'), documentRow('Riferimento', 'Fattura del 08/10'), documentRow('Totale fattura', '€ 427,00'), documentRow('Pagamento', 'Contanti')],
        task: 'Elabora il documento n. 016', instruction: 'Registra l’operazione nel libro giornale.',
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

function initialAdvancedRecords(id) {
  return advancedMissions[id].operations.map(operation => ({
    entries: makeRows(id === 5 ? 5 : operation.expected.length),
    feedback: '', success: false, attempts: 0,
  }))
}

function AdvancedMission({ id, step, setStep, onExit, onComplete, records, setRecords, finalDocuments, score, transportDecisionDone, setTransportDecisionDone, onTransportWrongChoice, onTransportCheck }) {
  const [transportChoice, setTransportChoice] = useState('')
  const [transportDraft, setTransportDraft] = usePersistentState('nova-tech-transport-draft', makeRows(3))
  const [transportFeedback, setTransportFeedback] = useState('')
  const mission = advancedMissions[id]
  const operations = mission.operations
  const total = operations.length
  const completedOperations = records.filter(record => record.success).length
  const index = Math.floor(step / 2)
  const finished = completedOperations === total && (id === 4 ? transportDecisionDone && step >= total * 2 + 2 : step >= total * 2)
  const decidingTransport = id === 4 && completedOperations === total && !finished && step >= total * 2
  const transportDocument = decidingTransport && (
    <DocumentCard date="04 OTTOBRE" label="FATTURA DEL CORRIERE · ALLEGATO" title="Trasporto delle merci" number="011 · ALLEGATO"
      description="Logistica Tirrena S.r.l. ha emesso una fattura intestata al venditore Prisma S.r.l. per il trasporto relativo alla consegna del 4 ottobre."
      rows={[documentRow('Corriere','Logistica Tirrena S.r.l.'), documentRow('Intestatario','Prisma S.r.l.'), documentRow('Spese di trasporto','€ 200,00'), documentRow('IVA','Aliquota ordinaria')]} />
  )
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
      attempts: (item.attempts || 0) + 1,
      success: valid,
      feedback: valid ? 'Registrazione corretta! Puoi continuare.' :
        'La registrazione non è ancora corretta. Controlla i conti, gli importi e la collocazione in Dare e Avere.',
    } : item))
    if (id !== 4 && valid && records.every((item, i) => i === safeIndex || item.success)) onComplete()
  }

  function advance() {
    if (!record?.success) return
    if (safeIndex === total - 1) {
      const firstIncomplete = records.findIndex(item => !item.success)
      if (firstIncomplete === -1) {
        if (id === 4 && !transportDecisionDone) {
          setTransportChoice(''); setTransportFeedback(''); setStep(total * 2)
        } else {
          onComplete(); setStep(id === 4 ? total * 2 + 2 : total * 2)
        }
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
      {id === 5 && !finished && <details style={{margin:'20px 0',padding:16,border:'1px solid #d6e0e9',borderRadius:10,background:'#fff',color:'#17283e'}}>
        <summary style={{cursor:'pointer',fontWeight:700}}>FASCICOLO DOCUMENTI AZIENDALI · {operations.length} documenti</summary>
        <p style={{fontSize:13,margin:'12px 0'}}>Consulta i documenti del caso riepilogativo quando necessario. Non sono indicate le soluzioni contabili.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,300px),1fr))',gap:14}}>
          {operations.map(item=><DocumentCard key={item.number} date={item.date} label={item.label} title={item.title} description={item.description} rows={item.rows} number={item.number} />)}
        </div>
      </details>}
      {decidingTransport ? (
        step === total * 2 + 1 ? (
          <>
            <JournalEditor date="04 OTTOBRE · FATTURA DEL CORRIERE" document={transportDocument}
              entries={transportDraft} setEntries={setTransportDraft} success={false} feedback={transportFeedback}
              onCheck={() => { onTransportCheck(); setTransportFeedback('La fattura del corriere è intestata a Prisma S.r.l., che sostiene il costo del trasporto. NOVA TECH non deve registrarla. Torna alla domanda e modifica la risposta.') }}
              onContinue={() => {}} />
            <button type="button" className="back-button" onClick={() => {setTransportChoice('');setTransportDraft(makeRows(3));setTransportFeedback('');setStep(total * 2)}} style={{marginTop:16}}>← TORNA ALLA DOMANDA</button>
          </>
        ) : (
          <section className="mission-content">
            {transportDocument}
            <div className="task-card">
              <span className="eyebrow">DECIDI COME PROCEDERE</span>
              <h2>Devo registrarla?</h2>
              <p>La fattura del corriere deve essere registrata nel libro giornale di NOVA TECH?</p>
              <fieldset style={{border:0,padding:0,margin:'12px 0'}}>
                <legend style={{fontSize:13,marginBottom:8}}>Seleziona una risposta</legend>
                {[['yes','Sì, devo registrarla'],['no','No, non devo registrarla']].map(([value,label]) => (
                  <label key={value} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 0',cursor:'pointer'}}>
                    <input type="radio" name="transport-decision" value={value} checked={transportChoice===value} onChange={()=>setTransportChoice(value)} style={{width:18,height:18,margin:0,flexShrink:0}} /> {label}
                  </label>
                ))}
              </fieldset>
              <button type="button" className="primary-button" disabled={!transportChoice} onClick={() => {
                if (transportChoice === 'yes') {onTransportWrongChoice();setTransportDraft(makeRows(3));setTransportFeedback('');setStep(total * 2 + 1)}
                else if (transportChoice === 'no') {setTransportDecisionDone(true);setTransportDraft(makeRows(3));onComplete();setStep(total * 2 + 2)}
              }}>CONFERMA E CONTINUA →</button>
            </div>
          </section>
        )
      ) : finished ? (
        <>
        <section className="entry-card">
          <span className="eyebrow">{id === 5 ? 'PERCORSO COMPLETATO' : 'MISSIONE COMPLETATA'}</span>
          <h2>{mission.finishTitle}</h2>
          <p>{mission.finishText}</p>
          <div className="hint">
            <strong>Riepilogo delle registrazioni</strong>
            {operations.map(item => <p key={item.number}>{item.summary}</p>)}
          </div>
          {id === 4 && transportDecisionDone && <p>Hai riconosciuto che la fattura del corriere intestata al venditore non va registrata da NOVA TECH.</p>}
          {id === 5 && <p><strong>{missions.length} / {missions.length} missioni completate · {score}/{MAX_SCORE} punti</strong></p>}
          <button className="primary-button" onClick={onExit}>TORNA ALLE MISSIONI →</button>
        </section>
        {id === 5 && finalDocuments}
        </>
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

const baseExpected = {
  '15': [
        { account: 'Denaro in cassa', debit: 25000, credit: 0 },
        { account: 'Assegni', debit: 45000, credit: 0 },
        { account: 'Mobili e arredi', debit: 12000, credit: 0 },
        { account: 'Attrezzature informatiche', debit: 8000, credit: 0 },
        { account: 'Patrimonio netto', debit: 0, credit: 90000 },
      ],
  '16': [
        { account: 'Banca c/c', debit: 45000, credit: 0 },
        { account: 'Assegni', debit: 0, credit: 45000 },
      ],
  '20': [
        { account: 'Merci c/acquisti', debit: 14000, credit: 0 },
        { account: 'Spese di trasporto', debit: 400, credit: 0 },
        { account: 'IVA ns/credito', debit: 3168, credit: 0 },
        { account: 'Debiti v/fornitori', debit: 0, credit: 17568 },
      ],
  '22Invoice': [
        { account: 'Materiali di consumo c/acquisti', debit: 600, credit: 0 },
        { account: 'IVA ns/credito', debit: 132, credit: 0 },
        { account: 'Debiti v/fornitori', debit: 0, credit: 732 },
      ],
  '22Payment': [
        { account: 'Debiti v/fornitori', debit: 732, credit: 0 },
        { account: 'Denaro in cassa', debit: 0, credit: 732 },
      ],
  '24': [
        { account: 'Debiti v/fornitori', debit: 2440, credit: 0 },
        { account: 'Resi su acquisti', debit: 0, credit: 2000 },
        { account: 'IVA ns/credito', debit: 0, credit: 440 },
      ],
  '25': [
        { account: 'Debiti v/fornitori', debit: 366, credit: 0 },
        { account: 'Ribassi e abbuoni attivi', debit: 0, credit: 300 },
        { account: 'IVA ns/credito', debit: 0, credit: 66 },
      ],
  '28': [
        { account: 'Debiti v/fornitori', debit: 14762, credit: 0 },
        { account: 'Banca c/c', debit: 0, credit: 14762 },
      ],
}

// Documenti finali: generati nel browser, senza servizi esterni o librerie aggiuntive.
const PDF_INK = '#17283e'
const PDF_MUTED = '#526579'
const PDF_ACCENT = '#23639a'
const PDF_GOLD = '#c59a50'
const PDF_LIGHT = '#eef4f9'
const PDF_LINE = '#d6e0e9'
const pdfEuro = n => Number(n || 0).toLocaleString('it-IT', { useGrouping: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pdfDate = () => new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' })
const fullName = student => `${student.name} ${student.surname}`.trim()
const fileNamePart = student => (fullName(student) + '_' + student.className)
  .normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 100) || 'studente'

function pdfPage(width = 595.28, height = 841.89) {
  const canvas = document.createElement('canvas')
  const scale = 2.5
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas non disponibile')
  ctx.scale(canvas.width / width, canvas.height / height)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  return { canvas, ctx, width, height }
}
function pdfFont(ctx, size, weight = 400) {
  ctx.font = `${weight} ${size}px Arial, sans-serif`
}
function pdfText(ctx, text, x, y, { size = 11, weight = 400, color = PDF_INK, align = 'left' } = {}) {
  pdfFont(ctx, size, weight)
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(String(text ?? ''), x, y)
}
function pdfWrap(ctx, text, width, size = 11, weight = 400) {
  pdfFont(ctx, size, weight)
  const lines = []
  for (const paragraph of String(text ?? '').split(/\r?\n/)) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width <= width) { line = test; continue }
      if (line) { lines.push(line); line = '' }
      if (ctx.measureText(word).width <= width) { line = word; continue }
      for (const char of word) {
        if (line && ctx.measureText(line + char).width > width) { lines.push(line); line = '' }
        line += char
      }
    }
    lines.push(line)
  }
  return lines.length ? lines : ['']
}
function pdfFit(ctx, text, width, size = 12, weight = 400, min = 8) {
  while (size > min) {
    pdfFont(ctx, size, weight)
    if (ctx.measureText(text).width <= width) break
    size -= .5
  }
  return size
}
function pdfEllipsis(ctx, text, width, size = 10, weight = 400) {
  pdfFont(ctx, size, weight)
  let value = String(text ?? '')
  if (ctx.measureText(value).width <= width) return value
  while (value && ctx.measureText(value + '…').width > width) value = value.slice(0, -1)
  return value + '…'
}
function pdfRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}
function pdfRule(ctx, x1, y, x2, color = PDF_LINE) {
  ctx.strokeStyle = color
  ctx.lineWidth = .7
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke()
}

// Incorpora una pagina canvas come JPEG in un PDF standard. Tutto resta sul dispositivo.
function pagesToPdf(pages) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = [0]
  let length = 0
  const add = value => {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value
    chunks.push(bytes); length += bytes.length
  }
  const obj = (id, value) => { offsets[id] = length; add(`${id} 0 obj\n`); add(value); add('\nendobj\n') }
  const stream = (id, dictionary, bytes) => {
    offsets[id] = length
    add(`${id} 0 obj\n<< ${dictionary} /Length ${bytes.length} >>\nstream\n`)
    add(bytes); add('\nendstream\nendobj\n')
  }
  add('%PDF-1.4\n')
  add(new Uint8Array([37, 226, 227, 207, 211, 10]))
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + 3*i} 0 R`).join(' ')}] >>`)
  pages.forEach(({ canvas, width, height }, i) => {
    const pageId = 3 + i * 3, imageId = pageId + 1, contentId = pageId + 2
    const data = atob(canvas.toDataURL('image/jpeg', 0.94).split(',')[1])
    const jpeg = Uint8Array.from(data, c => c.charCodeAt(0))
    obj(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`)
    stream(imageId, `/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpeg)
    stream(contentId, '', encoder.encode(`q\n${width} 0 0 ${height} 0 0 cm\n/Im0 Do\nQ\n`))
  })
  const start = length
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (let i = 1; i < offsets.length; i++) add(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}
function downloadLocalPdf(pages, filename) {
  const url = URL.createObjectURL(pagesToPdf(pages))
  const link = document.createElement('a')
  link.href = url; link.download = filename
  document.body.appendChild(link); link.click(); link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
}

function certificatePages(student, verifiedCount, score) {
  const page = pdfPage(841.89, 595.28)
  const { ctx, width: w, height: h } = page
  const navy = '#102941', navyDeep = '#0b2035', gold = '#b58a3d', goldLight = '#e7ca83', cream = '#fffdf8'
  const serif = 'Georgia, "Times New Roman", serif'
  function text(value, x, y, {size=12,weight=400,italic=false,color=navy,align='center',family=serif,maxWidth=Infinity}={}) {
    const valueString = String(value ?? '')
    const font = n => `${italic?'italic ':''}${weight} ${n}px ${family}`
    ctx.font=font(size)
    while(size>9 && ctx.measureText(valueString).width>maxWidth){size-=.5;ctx.font=font(size)}
    ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color
    if(Number.isFinite(maxWidth))ctx.fillText(valueString,x,y,maxWidth)
    else ctx.fillText(valueString,x,y)
  }
  function polygon(points, fill, stroke, lineWidth=1) {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}
  }
  function line(x1,y1,x2,y2,color=gold,width=.8) {
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function plaque(x,y,width,height,fill,outline=gold,cut=12) {
    polygon([[x+cut,y],[x+width-cut,y],[x+width,y+height/2],[x+width-cut,y+height],[x+cut,y+height],[x,y+height/2]],fill,outline,1.15)
  }
  function laurel(x,y,flip=1,scale=1,color=gold) {
    ctx.save();ctx.translate(x,y);ctx.scale(flip*scale,scale)
    ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(2,25);ctx.quadraticCurveTo(-11,12,-7,-13);ctx.stroke()
    for(let i=0;i<6;i++){
      const yy=19-i*5.7,xx=-2-i*.95
      for(const side of [-1,1]){
        ctx.save();ctx.translate(xx,yy);ctx.rotate(side*.76-.28);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(side*3.1,-3.6,2.1,5,0,0,Math.PI*2);ctx.fill();ctx.restore()
      }
    }
    ctx.restore()
  }
  // Fondo avorio, doppia cornice e fasce ornamentali blu/oro.
  const paper=ctx.createLinearGradient(0,0,w,h)
  paper.addColorStop(0,'#fffefa');paper.addColorStop(.52,'#fffdf9');paper.addColorStop(1,'#f8f2e7')
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h)
  function corner() {
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(216,0);ctx.bezierCurveTo(141,26,57,79,0,137);ctx.closePath()
    const g=ctx.createLinearGradient(0,0,188,115);g.addColorStop(0,navyDeep);g.addColorStop(.55,'#1c3c57');g.addColorStop(1,navy)
    ctx.fillStyle=g;ctx.fill()
    ctx.beginPath();ctx.moveTo(188,0);ctx.lineTo(217,0);ctx.bezierCurveTo(137,30,57,83,0,137);ctx.lineTo(0,123);ctx.bezierCurveTo(58,67,133,19,188,0);ctx.closePath()
    const strip=ctx.createLinearGradient(0,0,206,113);strip.addColorStop(0,'#9b6b28');strip.addColorStop(.48,'#eed497');strip.addColorStop(1,'#b4883d');ctx.fillStyle=strip;ctx.fill()
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(88,0);ctx.quadraticCurveTo(42,33,0,65);ctx.closePath();ctx.fillStyle='#10283e';ctx.fill()
  }
  corner();ctx.save();ctx.translate(w,h);ctx.rotate(Math.PI);corner();ctx.restore()
  ctx.strokeStyle=goldLight;ctx.lineWidth=1.7;ctx.strokeRect(13,13,w-26,h-26)
  ctx.strokeStyle=gold;ctx.lineWidth=.85;ctx.strokeRect(20,20,w-40,h-40)
  for(const [x,y,sx,sy] of [[13,13,1,1],[w-13,13,-1,1],[13,h-13,1,-1],[w-13,h-13,-1,-1]]){
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);ctx.strokeStyle=goldLight;ctx.lineWidth=1.2;ctx.strokeRect(2,2,7,7);ctx.restore()
  }
  // Marchio del progetto e titolo.
  line(115,66,235,66,gold,.75);line(608,66,726,66,gold,.75)
  pdfRect(ctx,260,37,48,48,navyDeep);ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.strokeRect(260,37,48,48);ctx.strokeStyle=goldLight;ctx.lineWidth=.6;ctx.strokeRect(264,41,40,40)
  text('N',284,72,{size:35,weight:700,color:cream})
  line(322,37,322,85,gold,1)
  text('NOVA TECH',339,59,{size:34,weight:700,align:'left'})
  text('LABORATORIO DI ECONOMIA AZIENDALE',340,78,{size:10.4,weight:600,align:'left',maxWidth:264})
  plaque(64,111,w-128,58,navyDeep,gold,24)
  line(94,116,w-94,116,goldLight,.45);line(94,164,w-94,164,goldLight,.45)
  laurel(112,139,1,.75,goldLight);laurel(w-112,139,-1,.75,goldLight)
  text('ATTESTATO DI COMPLETAMENTO',w/2,150,{size:29,weight:700,color:cream,maxWidth:w-270})
  text('Si attesta il completamento con successo del percorso didattico',w/2,193,{size:16,italic:true,maxWidth:w-130})
  text('del progetto NOVA TECH.',w/2,213,{size:16,italic:true,weight:700})
  // Filigrana discreta al centro; tutti i dati personali sono disegnati dinamicamente.
  ctx.save();ctx.globalAlpha=.13
  const cx=w/2, cy=288
  ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx,cy-50);ctx.lineTo(cx+44,cy-31);ctx.lineTo(cx+39,cy+18);ctx.quadraticCurveTo(cx+32,cy+40,cx,cy+53);ctx.quadraticCurveTo(cx-32,cy+40,cx-39,cy+18);ctx.lineTo(cx-44,cy-31);ctx.closePath();ctx.stroke()
  text('N',cx,cy+20,{size:65,weight:700,color:gold})
  laurel(cx-61,cy-4,1,2.1,gold);laurel(cx+61,cy-4,-1,2.1,gold);ctx.restore()
  const nameX=267,classX=652
  plaque(nameX-97,235,194,22,'#fffaf0',gold,9)
  text('NOME E COGNOME',nameX,250,{size:11.5,weight:700})
  plaque(classX-55,235,110,22,'#fffaf0',gold,9)
  text('CLASSE',classX,250,{size:11.5,weight:700})
  text(fullName(student),nameX,294,{size:36,weight:700,italic:true,maxWidth:352})
  text(student.className,classX,294,{size:31,weight:700,italic:true,maxWidth:200})
  line(91,307,443,307,gold,.9);line(549,307,755,307,gold,.9)
  // Due pannelli principali, come nel modello approvato.
  const panelY=352, panelW=255, panelH=79
  function metric(x,label,value,kind){
    const cut=10
    polygon([[x+cut,panelY],[x+panelW-cut,panelY],[x+panelW,panelY+cut],[x+panelW,panelY+panelH-cut],[x+panelW-cut,panelY+panelH],[x+cut,panelY+panelH],[x,panelY+panelH-cut],[x,panelY+cut]],'#f9f3e7',gold,.9)
    plaque(x+10,panelY-12,panelW-20,25,navy,gold,11)
    text(label,x+panelW/2,panelY+5,{size:11.2,weight:700,color:cream,maxWidth:panelW-37})
    const ix=x+47,iy=panelY+47
    ctx.save();ctx.strokeStyle=gold;ctx.fillStyle=gold;ctx.lineWidth=2
    if(kind==='target'){
      for(const r of [15,10,5]){ctx.beginPath();ctx.arc(ix,iy,r,0,Math.PI*2);ctx.stroke()}
      line(ix,iy,ix+17,iy-17,gold,2.3);polygon([[ix+18,iy-18],[ix+9,iy-15],[ix+15,iy-9]],gold)
    }else{
      ctx.beginPath();ctx.moveTo(ix-11,iy-15);ctx.lineTo(ix+11,iy-15);ctx.lineTo(ix+8,iy-2);ctx.quadraticCurveTo(ix+5,iy+7,ix,iy+8);ctx.quadraticCurveTo(ix-5,iy+7,ix-8,iy-2);ctx.closePath();ctx.fill()
      ctx.beginPath();ctx.moveTo(ix-11,iy-12);ctx.lineTo(ix-18,iy-12);ctx.quadraticCurveTo(ix-18,iy+1,ix-8,iy+2);ctx.moveTo(ix+11,iy-12);ctx.lineTo(ix+18,iy-12);ctx.quadraticCurveTo(ix+18,iy+1,ix+8,iy+2);ctx.stroke()
      pdfRect(ctx,ix-2,iy+7,4,9,gold);pdfRect(ctx,ix-10,iy+16,20,3,gold)
    }
    ctx.restore();text(value,x+panelW*.64,panelY+60,{size:35,weight:700,italic:true,maxWidth:panelW-90})
  }
  metric(153,'MISSIONI COMPLETATE',`${missions.length} / ${missions.length}`,'target');metric(w-153-panelW,'PUNTEGGIO FINALE',`${score}/${MAX_SCORE}`,'trophy')
  line(w/2,355,w/2,426,gold,.8)
  text(`Percentuale: ${percentage(score)} · ${verifiedCount} registrazioni verificate`,w/2,454,{size:12,weight:700,color:'#526579'})
  line(106,478,283,478,gold,.75);line(w-283,478,w-106,478,gold,.75)
  text(`Data di emissione: ${pdfDate()}`,w/2,482,{size:13,italic:true,maxWidth:w-570})
  // Nessuna firma, nessun nome o riferimento al docente.
  text('ISIS “V. Fossombroni” · Grosseto',w/2,523,{size:19,weight:700,maxWidth:w-200})
  text('Percorso didattico completato',w/2,543,{size:12.5,italic:true})
  text('Attestato generato dalla simulazione, non costituisce un voto o una certificazione ufficiale.',w/2,565,{size:8.6,color:'#526579',maxWidth:w-155})
  return [page]
}

function reportPages(student, groups, score) {
  const pages = []
  const w = 595.28, h = 841.89, left = 35, right = w-35, width = right-left
  let page, ctx, y
  const total = groups.reduce((s, g) => s+g.operations.length,0)
  const verified = groups.reduce((s,g)=>s+g.operations.filter(o=>o.verified).length,0)
  function startPage() {
    page = pdfPage(w, h); pages.push(page); ctx = page.ctx
    pdfRect(ctx, 0, 0, w, 72, PDF_INK)
    pdfRect(ctx, 0, 72, w, 3, PDF_GOLD)
    pdfText(ctx, 'NOVA TECH', left, 30, { size: 20, weight: 700, color: '#ffffff' })
    pdfText(ctx, 'REPORT DEL LIBRO GIORNALE', left, 52, { size: 11, weight: 700, color: '#d6e0eb' })
    pdfText(ctx, pdfDate(), right, 30, { size: 10, color: '#d6e0eb', align: 'right' })
    pdfText(ctx, `${groups.length} missioni · ${score}/${MAX_SCORE} pt · ${percentage(score)}`, right, 52, { size: 10, color: '#ffffff', align: 'right' })
    const idText = `${fullName(student)}  |  Classe ${student.className}`
    const identity = pdfWrap(ctx, idText, width, 11, 700)
    let top = 96
    for (const line of identity) { pdfText(ctx, line, left, top, { size: 11, weight: 700 }); top += 14 }
    pdfText(ctx, `${verified}/${total} scritture coerenti con la correzione automatica`, left, top+2, { size: 9.5, color: PDF_MUTED })
    y = top+21
  }
  function groupHeading(group, continued = false) {
    pdfRect(ctx, left, y, width, 32, PDF_LIGHT)
    const heading = `MISSIONE 0${group.id}  |  ${group.title}${continued ? ' (continua)' : ''}`
    pdfText(ctx, heading, left+10, y+21, { size: pdfFit(ctx, heading, width-20, 13, 700), weight: 700, color: PDF_ACCENT })
    y += 42
    if (!continued) {
      const stats = `Punti: ${group.score}/100   ·   Tentativi: ${group.attempts}   ·   Suggerimenti: ${group.hints}   ·   Penalità: ${group.penalty} pt`
      pdfText(ctx, stats, left+2, y, {size:9.5,weight:700,color:PDF_MUTED})
      y += 16
      if (group.decision) {
        const decisionLines = pdfWrap(ctx, `Fattura corriere: ${group.decision.wrongChoices} risposte Sì, ${group.decision.journalChecks} tentativi di scrittura; esito finale: non da registrare.`, width-4, 8.5)
        for (const line of decisionLines) { pdfText(ctx,line,left+2,y,{size:8.5,color:PDF_MUTED}); y+=11 }
        y += 4
      }
    }
    y += 5
  }
  function operationLayout(operation) {
    const rows = operation.entries.filter(row=>row.account || row.debit || row.credit)
    const title = `${operation.date} · ${operation.title}`
    const titleLines = pdfWrap(ctx, title, width, 12, 700)
    const descLines = pdfWrap(ctx, operation.description || '', width, 10, 400)
    const accountWidth = 280
    const rowData = rows.map(row => ({ row, lines: pdfWrap(ctx, row.account || '(conto non inserito)', accountWidth-14, 10) }))
    const rowHeights = rowData.map(r=>Math.max(20, r.lines.length*12+8))
    const noRowsHeight = rows.length ? 0 : 20
    const opHeight = titleLines.length*15+14+descLines.length*12+3+22+rowHeights.reduce((s,n)=>s+n,0)+noRowsHeight+39
    return { rows, titleLines, descLines, accountWidth, rowData, rowHeights, opHeight }
  }
  function drawOperation(operation, group) {
    const { rows, titleLines, descLines, accountWidth, rowData, rowHeights, opHeight } = operationLayout(operation)
    if (y + opHeight > h-47) { startPage(); groupHeading(group,true) }
    for (const line of titleLines) { pdfText(ctx,line,left,y,{size:12,weight:700}); y+=15 }
    pdfText(ctx, `Documento ${operation.number} · ${operation.verified ? 'Registrazione verificata' : 'Da ricontrollare'} · Tentativi: ${operation.attempts || 0}`, left,y,{size:9,weight:600,color:operation.verified ? '#236749' : '#9a4c26'})
    y+=14
    for(const line of descLines){ pdfText(ctx,line,left,y,{size:10,color:PDF_MUTED}); y+=12 }
    y+=3
    pdfRect(ctx,left,y,width,22,PDF_INK)
    pdfText(ctx,'CONTO',left+8,y+15,{size:9.5,weight:700,color:'#ffffff'})
    pdfText(ctx,'DARE (€)',left+accountWidth+117,y+15,{size:9.5,weight:700,color:'#ffffff',align:'right'})
    pdfText(ctx,'AVERE (€)',right-9,y+15,{size:9.5,weight:700,color:'#ffffff',align:'right'})
    y+=22
    rowData.forEach(({row,lines},index)=>{
      const rh=rowHeights[index]
      if(index%2===0) pdfRect(ctx,left,y,width,rh,'#f4f7fa')
      lines.forEach((line,j)=>pdfText(ctx,line,left+8,y+13+j*12,{size:10}))
      if(Number(row.debit)) pdfText(ctx,pdfEuro(row.debit),left+accountWidth+117,y+13,{size:10,align:'right'})
      if(Number(row.credit)) pdfText(ctx,pdfEuro(row.credit),right-9,y+13,{size:10,align:'right'})
      y+=rh
    })
    if(!rows.length){pdfText(ctx,'Nessuna riga salvata.',left+8,y+13,{size:10,color:PDF_MUTED});y+=20}
    pdfRect(ctx,left,y,width,22,PDF_LIGHT)
    pdfText(ctx,'TOTALE',left+8,y+15,{size:10,weight:700})
    pdfText(ctx,pdfEuro(rows.reduce((s,r)=>s+(Number(r.debit)||0),0)),left+accountWidth+117,y+15,{size:10,weight:700,align:'right'})
    pdfText(ctx,pdfEuro(rows.reduce((s,r)=>s+(Number(r.credit)||0),0)),right-9,y+15,{size:10,weight:700,align:'right'})
    y+=39
  }
  startPage()
  const totalHints = groups.reduce((sum,group)=>sum+group.hints,0)
  const totalAttempts = groups.reduce((sum,group)=>sum+group.attempts,0)
  const totalPenalty = groups.reduce((sum,group)=>sum+group.penalty,0)
  pdfText(ctx, `Tentativi scritture: ${totalAttempts}  ·  Suggerimenti: ${totalHints}  ·  Penalità: ${totalPenalty} punti`, left, y, {size:10,weight:700})
  y+=22
  groups.forEach(group=>{
    const first = group.operations[0]
    if (first && y+63+(group.decision ? 30 : 0)+operationLayout(first).opHeight > h-47) startPage()
    groupHeading(group)
    group.operations.forEach(op=>drawOperation(op,group))
  })
  pages.forEach(({ctx},i)=>{
    pdfRule(ctx,left,h-34,right)
    pdfText(ctx,'Registrazioni effettivamente salvate nel browser · ANNO N',left,h-17,{size:8.5,color:PDF_MUTED})
    pdfText(ctx,`Pagina ${i+1} di ${pages.length}`,right,h-17,{size:8.5,color:PDF_MUTED,align:'right'})
  })
  return pages
}

function FinalDocuments({ student, groups, onReset, score, penalty }) {
  const [notice, setNotice] = useState('')
  const verified = groups.reduce((sum,group)=>sum+group.operations.filter(op=>op.verified).length,0)
  const total = groups.reduce((sum,group)=>sum+group.operations.length,0)
  function download(kind) {
    try {
      const pages = kind === 'attestato' ? certificatePages(student,verified,score) : reportPages(student,groups,score)
      downloadLocalPdf(pages, `NovaTech_${kind}_${fileNamePart(student)}.pdf`)
      setNotice('Download avviato. Controlla che il PDF sia presente nella cartella Download prima di cancellare la sessione.')
    } catch (error) {
      console.error('Errore nella generazione del PDF:',error)
      setNotice('Non è stato possibile generare il PDF. I dati sono ancora salvati: riprova prima di terminare la sessione.')
    }
  }
  return (
    <section className="entry-card" style={{ marginTop: 24, borderTop: '4px solid #c59a50' }}>
      <span className="eyebrow">PERCORSO COMPLETATO · {missions.length} / {missions.length}</span>
      <h2>Il tuo dossier finale</h2>
      <p>Scarica l’attestato e il report delle tue {total} registrazioni contabili, da conservare o consegnare alla docente.</p>
      <p><strong>Punteggio finale: {score} / {MAX_SCORE} · {percentage(score)}</strong>{penalty > 0 && ` · ${penalty} punti di penalità per i suggerimenti consultati`}</p>
      {verified !== total && <p role="alert" style={{color:'#a34b21'}}>Alcune scritture salvate non coincidono con l’esito di verifica. Il report riporta i dati effettivi e le contrassegna come da ricontrollare.</p>}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,240px),1fr))',gap:12,marginTop:16}}>
        <button type="button" className="primary-button" onClick={()=>download('attestato')} style={{margin:0}}>SCARICA ATTESTATO PDF ↓</button>
        <button type="button" className="primary-button" onClick={()=>download('report')} style={{margin:0}}>SCARICA REPORT PDF ↓</button>
      </div>
      {notice && <p role="status" style={{fontSize:13,marginTop:12}}>{notice}</p>}
      <div style={{marginTop:24,paddingTop:18,borderTop:'1px solid #d6e0e9'}}>
        <h3 style={{fontSize:17,marginBottom:8}}>Hai finito?</h3>
        <p style={{fontSize:14}}>Dopo aver salvato i documenti, termina la sessione. Nome, cognome, classe, punteggi e scritture salvati da NOVA TECH verranno eliminati da questo browser. I PDF già scaricati non verranno cancellati.</p>
        <button type="button" onClick={onReset} style={{padding:'12px 16px',border:'1px solid #a34b21',borderRadius:8,background:'#fff',color:'#9a382b',fontWeight:700,cursor:'pointer'}}>TERMINA SESSIONE E CANCELLA I DATI</button>
      </div>
    </section>
  )
}

function App() {
  const [student, setStudent] = usePersistentState('nova-tech-student', {
    name: '',
    surname: '',
    className: '',
  })

  const [started, setStarted] = usePersistentState('nova-tech-started', false)
  const [hintsUsed, setHintsUsed] = usePersistentState('nova-tech-hints-used', [])
  const [attempts, setAttempts] = usePersistentState('nova-tech-attempts', {})
  const [transportWrongChoices, setTransportWrongChoices] = usePersistentState('nova-tech-transport-wrong-choices', 0)
  const [transportChecks, setTransportChecks] = usePersistentState('nova-tech-transport-checks', 0)
  const [transportDecisionDone, setTransportDecisionDone] = usePersistentState('nova-tech-transport-decision-done', false)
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
  const [records4, setRecords4] = usePersistentState('nova-tech-mission-4-records', initialAdvancedRecords(4))
  const [records5, setRecords5] = usePersistentState('nova-tech-mission-5-records', initialAdvancedRecords(5))

  useEffect(() => {
    function handleSessionRemoved(event) {
      if (event.storageArea === localStorage && event.key === storageKey('nova-tech-started') && event.newValue === null) {
        window.location.reload()
      }
    }
    window.addEventListener('storage', handleSessionRemoved)
    return () => window.removeEventListener('storage', handleSessionRemoved)
  }, [])

  function checkEntry(key, entries, expected, setFeedback, setSuccess, message) {
    setAttempts(previous => ({...previous, [key]: (previous[key] || 0) + 1}))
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
      '15', entry15,
      baseExpected['15'],
      setFeedback15,
      setSuccess15,
      'Ottimo! La registrazione della costituzione di NOVA TECH è corretta.'
    )
  }

  function checkEntry16() {
    checkEntry(
      '16', entry16,
      baseExpected['16'],
      setFeedback16,
      setSuccess16,
      'Perfetto! Anche la registrazione del versamento è corretta.'
    )

    const filled = entry16.filter(row =>
      row.account || row.debit || row.credit
    )
    const valid =
      filled.length === 2 &&
      baseExpected['16'].every(item =>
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
      '20', entry20,
      baseExpected['20'],
      setFeedback20,
      setSuccess20,
      'Ben fatto! Hai registrato correttamente l’acquisto di merci e il trasporto.'
    )
  }

  function checkEntry22Invoice() {
    checkEntry(
      '22Invoice', entry22Invoice,
      baseExpected['22Invoice'],
      setFeedback22Invoice,
      setSuccess22Invoice,
      'Perfetto! La fattura è stata registrata correttamente. Ora puoi registrare il pagamento.'
    )
  }

  function checkEntry22Payment() {
    checkEntry(
      '22Payment', entry22Payment,
      baseExpected['22Payment'],
      setFeedback22Payment,
      setSuccess22Payment,
      'Ottimo! Anche il pagamento in contanti è stato registrato correttamente.'
    )

    const filled = entry22Payment.filter(row =>
      row.account || row.debit || row.credit
    )
    const valid =
      filled.length === 2 &&
      baseExpected['22Payment'].every(item =>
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
      '24', entry24,
      baseExpected['24'],
      setFeedback24,
      setSuccess24,
      'Ben fatto! Hai registrato correttamente la nota di credito relativa al reso.'
    )
  }

  function checkEntry25() {
    checkEntry(
      '25', entry25,
      baseExpected['25'],
      setFeedback25,
      setSuccess25,
      'Ottimo! Hai rilevato correttamente la riduzione del costo e del debito.'
    )
  }

  function checkEntry28() {
    const valid = checkEntry(
      '28', entry28,
      baseExpected['28'],
      setFeedback28,
      setSuccess28,
      'Perfetto! Il debito residuo verso il fornitore è stato saldato correttamente.'
    )
    if (valid && success24 && success25) setMission3Completed(true)
  }

  const completedCount = Number(completed) + Number(mission2Completed) + Number(mission3Completed)
    + Number(mission4Completed) + Number(mission5Completed)
  const completedMissions = [false,completed,mission2Completed,mission3Completed,mission4Completed,mission5Completed]
  const missionPenalty = id => Math.min(100, hintsUsed.filter(key => key.startsWith(`${id}:`)).length * HINT_COST)
  const missionScore = id => completedMissions[id] ? 100 - missionPenalty(id) : 0
  const score = missions.reduce((total,mission)=>total+missionScore(mission.id),0)
  const hintIndex = Math.floor(step / 2)
  const hintKey = `${activeMission}:${hintIndex}`
  const hintPolicy = {
    hint: baseHints[activeMission]?.[hintIndex] ?? advancedMissions[activeMission]?.operations[hintIndex]?.hint,
    revealed: hintsUsed.includes(hintKey),
    completed: Boolean(completedMissions[activeMission]),
    remaining: 100 - missionPenalty(activeMission),
    reveal: () => setHintsUsed(previous => previous.includes(hintKey) ? previous : [...previous,hintKey]),
  }

  function resumeMission(id, isCompleted) {
    if (isCompleted) return 0
    const successes = id === 1 ? [success15,success16] : id === 2 ? [success20,success22Invoice,success22Payment] : id === 3 ? [success24,success25,success28] : (id === 4 ? records4 : records5).map(record=>record.success)
    const index = successes.findIndex(value=>!value)
    return (index < 0 ? successes.length : index) * 2
  }

  const document15 = (
    <DocumentCard
      date="15 SETTEMBRE"
      label="DOCUMENTO AZIENDALE"
      title="Atto di costituzione"
      description="Il signor Andrea Moretti costituisce l'impresa individuale NOVA TECH, apportando i seguenti beni e valori:"
      number="001"
      rows={[
        { label: 'Denaro in cassa', value: '€ 25.000,00' },
        { label: 'Assegni', value: '€ 45.000,00' },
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
      description="Il giorno successivo alla costituzione, Andrea Moretti versa gli assegni ricevuti sul conto corrente bancario dell'azienda."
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
      description="NOVA TECH acquista merci per la rivendita. Il fornitore addebita in fattura anche il trasporto. Entrambi gli importi sono soggetti ad aliquota IVA ordinaria. Il pagamento dovrà essere effettuato entro fine mese mediante bonifico bancario."
      number="003"
      rows={[
        { label: 'Merci', value: '€ 14.000,00' },
        { label: 'Trasporto', value: '€ 400,00' },
        { label: 'Aliquota IVA', value: 'Ordinaria' },
        { label: 'Scadenza pagamento', value: '30 settembre' },
        { label: 'Modalità di pagamento', value: 'Bonifico bancario' },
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
        { label: 'Aliquota IVA', value: '22%' },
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
        { label: 'Aliquota IVA', value: '22%' },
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

  const allCompleted = completedCount === missions.length

  function savedOperation(key, document, entries, success, overrides = {}) {
    const details = document.props
    const actual = Array.isArray(entries) ? entries : []
    return {
      date: details.date, number: details.number, title: details.title,
      description: details.description, ...overrides, entries: actual, attempts: attempts[key] || 0,
      verified: Boolean(success && advancedEntryIsCorrect(actual, baseExpected[key])),
    }
  }

  function advancedReport(id, records) {
    return advancedMissions[id].operations.map((operation, index) => {
      const record = records[index]
      const entries = Array.isArray(record?.entries) ? record.entries : []
      return { date: operation.date, number: operation.number, title: operation.title,
        description: operation.description + (id === 4 && operation.number === '011' && transportDecisionDone ? ' Decisione dello studente: nessuna registrazione della fattura del corriere intestata al venditore.' : ''), entries, attempts: record?.attempts || 0,
        verified: Boolean(record?.success && advancedEntryIsCorrect(entries, operation.expected)) }
    })
  }

  const reportGroups = allCompleted ? [
    { ...missions[0], operations: [
      savedOperation('15', document15, entry15, success15),
      savedOperation('16', document16, entry16, success16),
    ] },
    { ...missions[1], operations: [
      savedOperation('20', document20, entry20, success20),
      savedOperation('22Invoice', document22, entry22Invoice, success22Invoice, { title: 'Acquisto di materiali di consumo: fattura' }),
      savedOperation('22Payment', document22, entry22Payment, success22Payment, { title: 'Pagamento dei materiali di consumo', description: 'Pagamento immediato in contanti della fattura già registrata.' }),
    ] },
    { ...missions[2], operations: [
      savedOperation('24', document24, entry24, success24),
      savedOperation('25', document25, entry25, success25),
      savedOperation('28', document28, entry28, success28),
    ] },
    { ...missions[3], operations: advancedReport(4, records4) },
    { ...missions[4], operations: advancedReport(5, records5) },
  ].map(group => ({...group,
    score: missionScore(group.id),
    hints: hintsUsed.filter(key => key.startsWith(`${group.id}:`)).length,
    penalty: missionPenalty(group.id),
    attempts: group.operations.reduce((total,operation)=>total+(operation.attempts || 0),0),
    decision: group.id === 4 ? { wrongChoices: transportWrongChoices, journalChecks: transportChecks } : null,
  })) : []

  function endSession() {
    if (!allCompleted) return
    if (!window.confirm('Hai già salvato i PDF che desideri conservare?\n\nConfermando, tutti i dati e i progressi di NOVA TECH verranno cancellati da questo browser. L’operazione è irreversibile. I PDF scaricati non saranno cancellati.')) return
    try {
      // Elimina anche le chiavi delle precedenti versioni, senza toccare altri progetti.
      const keys = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith('nova-tech-')) keys.push(key)
      }
      keys.forEach(key => localStorage.removeItem(key))
      window.location.reload()
    } catch (error) {
      console.error('Errore durante la cancellazione:', error)
      window.alert('Non è stato possibile completare la cancellazione. Contatta la docente prima di lasciare la postazione.')
    }
  }

  const finalDocuments = allCompleted ? <FinalDocuments student={student} groups={reportGroups} onReset={endSession} score={score} penalty={missions.reduce((sum,mission)=>sum+missionPenalty(mission.id),0)} /> : null

  return (
    <HintContext.Provider value={hintPolicy}>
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
              <p style={{fontSize:12}}>Nuovo percorso: i progressi delle edizioni precedenti sono stati azzerati.</p>
              <label>Nome</label>
              <input
                value={student.name}
                maxLength={80}
                onChange={e => setStudent({ ...student, name: e.target.value })}
                placeholder="Il tuo nome"
              />
              <label>Cognome</label>
              <input
                value={student.surname}
                maxLength={80}
                onChange={e => setStudent({ ...student, surname: e.target.value })}
                placeholder="Il tuo cognome"
              />
              <label>Classe</label>
              <input
                value={student.className}
                maxLength={30}
                onChange={e => setStudent({ ...student, className: e.target.value })}
                placeholder="Es. 3A SIA"
              />
              <button
                disabled={!student.name.trim() || !student.surname.trim() || !student.className.trim()}
                onClick={() => setStarted(true)}
              >
                ENTRA IN AZIENDA <span>→</span>
              </button>
              <p style={{fontSize:12,lineHeight:1.55,marginTop:14}}>
                Nome, cognome, classe e attività sono salvati in questo browser per consentirti di riprendere il lavoro. I dati inseriti non vengono inviati a un server dall’applicazione. Usa il tuo profilo del browser; alla fine scarica i PDF e cancella la sessione.
              </p>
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
            <div><span>MISSIONI COMPLETATE</span><strong>{completedCount} / {missions.length}</strong></div>
            <div><span>PUNTEGGIO</span><strong>{score} / {MAX_SCORE} pt</strong>{hintsUsed.length > 0 && <small>{hintsUsed.length} suggerimenti consultati · −{hintsUsed.length * HINT_COST} pt</small>}</div>
            <div>
              <span>STATO</span>
              <strong className="active">
                {allCompleted ? 'Completato' : completedCount > 0 ? 'In attività' : 'In formazione'}
              </strong>
            </div>
          </section>

          {finalDocuments}
          {!allCompleted && <p style={{fontSize:13,marginTop:14}}>Puoi riprendere il lavoro in un altro giorno usando lo stesso browser e lo stesso profilo. Chiudere la pagina non cancella i progressi.</p>}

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
                        {isCompleted ? `Completata · ${missionScore(mission.id)}/100 pt` : isAvailable ? 'Disponibile' : 'Bloccata'}
                      </span>
                      {isAvailable
                        ? (
                          <button onClick={() => {
                            setStep(resumeMission(mission.id,isCompleted))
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
                description="Gli assegni vengono versati sul conto corrente aziendale. Devi registrare l'aumento della disponibilità bancaria e la diminuzione degli assegni in portafoglio."
                hint="La Banca c/c aumenta e si registra in Dare. Gli assegni diminuiscono e si registrano in Avere."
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
                <p>16 settembre: versamento degli assegni per € 45.000.</p>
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
                description="Esamina il documento e determina autonomamente i conti e gli importi da registrare."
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
          records={activeMission === 4 ? records4 : records5}
          setRecords={activeMission === 4 ? setRecords4 : setRecords5}
          finalDocuments={finalDocuments} score={score} transportDecisionDone={transportDecisionDone} setTransportDecisionDone={setTransportDecisionDone}
          onTransportWrongChoice={() => setTransportWrongChoices(value=>value+1)} onTransportCheck={() => setTransportChecks(value=>value+1)}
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
    </HintContext.Provider>
  )
}

export default App
