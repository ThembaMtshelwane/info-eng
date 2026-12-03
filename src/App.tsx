import { useState } from 'react'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const SAMPLE_TEXT = 'Meet me at midnight.'

type Mode = 'encrypt' | 'decode'
type CipherKey = Record<string, string>

function randomInteger(maxExclusive: number) {
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
  const value = new Uint32Array(1)
  let number: number

  do {
    crypto.getRandomValues(value)
    number = value[0]
  } while (number >= limit)

  return number % maxExclusive
}

function createSubstitutionKey(): CipherKey {
  const shuffled = ALPHABET.split('')

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInteger(index + 1)
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }

  return Object.fromEntries(
    ALPHABET.split('').map((letter, index) => [letter, shuffled[index]]),
  )
}

function transformText(text: string, mapping: CipherKey) {
  return [...text]
    .map((character) => {
      const upperCharacter = character.toUpperCase()
      const replacement = mapping[upperCharacter]

      if (!replacement) return character
      return character === upperCharacter ? replacement : replacement.toLowerCase()
    })
    .join('')
}

function encryptText(text: string, key: CipherKey) {
  return transformText(text, key)
}

function decryptText(text: string, key: CipherKey) {
  const inverseKey = Object.fromEntries(
    Object.entries(key).map(([plainLetter, cipherLetter]) => [cipherLetter, plainLetter]),
  )

  return transformText(text, inverseKey)
}

function App() {
  const [key, setKey] = useState(createSubstitutionKey)
  const [mode, setMode] = useState<Mode>('encrypt')
  const [plainText, setPlainText] = useState(SAMPLE_TEXT)
  const [cipherInput, setCipherInput] = useState(() => encryptText(SAMPLE_TEXT, key))
  const [copyMessage, setCopyMessage] = useState('')

  const cipherText = encryptText(plainText, key)
  const decodedText = decryptText(cipherInput, key)
  const cipherAlphabet = ALPHABET.split('')
    .map((letter) => key[letter])
    .join('')

  function generateNewKey() {
    const nextKey = createSubstitutionKey()
    setKey(nextKey)
    setCipherInput(encryptText(plainText, nextKey))
    setCopyMessage('')
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopyMessage('Copied to clipboard.')
    } catch {
      setCopyMessage('Clipboard access is unavailable. Select the text to copy it.')
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Cipher Lab home">
          <span className="brand-mark" aria-hidden="true">c.</span>
          <span>Cipher Lab</span>
        </a>
        <div className="local-badge">
          <span className="local-dot" />
          Runs locally in your browser
        </div>
      </header>

      <section className="intro">
        <p className="eyebrow"><span className="eyebrow-line" />A LITTLE CRYPTOGRAPHY</p>
        <h1>Secret messages,<br /><span>made simple.</span></h1>
        <p className="intro-copy">
          Turn ordinary text into a coded message, then bring it back with the same key.
        </p>
      </section>

      <section className="workspace" aria-label="Substitution cipher tool">
        <div className="workspace-heading">
          <div className="mode-switch" aria-label="Choose a tool">
            <button
              className={mode === 'encrypt' ? 'mode-button active' : 'mode-button'}
              type="button"
              aria-pressed={mode === 'encrypt'}
              onClick={() => {
                setMode('encrypt')
                setCopyMessage('')
              }}
            >
              <span className="mode-number">01</span>
              Encrypt
            </button>
            <button
              className={mode === 'decode' ? 'mode-button active' : 'mode-button'}
              type="button"
              aria-pressed={mode === 'decode'}
              onClick={() => {
                setMode('decode')
                setCopyMessage('')
              }}
            >
              <span className="mode-number">02</span>
              Decode
            </button>
          </div>
          <button className="key-button" type="button" onClick={generateNewKey}>
            <span aria-hidden="true">↻</span>
            Generate new key
          </button>
        </div>

        {mode === 'encrypt' ? (
          <div className="editor-grid" id="encrypt-panel">
            <div className="editor-column">
              <div className="field-heading">
                <label htmlFor="plain-text">Your message</label>
                <span>{plainText.length} characters</span>
              </div>
              <textarea
                id="plain-text"
                value={plainText}
                onChange={(event) => {
                  setPlainText(event.target.value)
                  setCopyMessage('')
                }}
                placeholder="Type a message to encrypt..."
                spellCheck={false}
              />
              <p className="field-hint">Letters are substituted; spaces and punctuation stay the same.</p>
            </div>

            <div className="editor-column result-column">
              <div className="field-heading">
                <span className="result-label"><span className="result-dot" />Encrypted message</span>
                <span>{cipherText.length} characters</span>
              </div>
              <div className="result-box" aria-live="polite">
                {cipherText || <span className="placeholder">Your encrypted message will appear here.</span>}
              </div>
              <div className="result-actions">
                <button
                  className="text-button"
                  type="button"
                  onClick={() => void copyToClipboard(cipherText)}
                  disabled={!cipherText}
                >
                  <span aria-hidden="true">▢</span>
                  Copy output
                </button>
                <button
                  className="text-button decode-link"
                  type="button"
                  onClick={() => {
                    setCipherInput(cipherText)
                    setMode('decode')
                    setCopyMessage('')
                  }}
                >
                  Decode this message <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            <div className="round-trip-note">
              <span className="check-mark" aria-hidden="true">✓</span>
              <span><strong>Round-trip ready.</strong> Decode this output with the current key to get your original message back.</span>
            </div>
          </div>
        ) : (
          <div className="editor-grid" id="decode-panel">
            <div className="editor-column">
              <div className="field-heading">
                <label htmlFor="cipher-text">Cipher text</label>
                <span>{cipherInput.length} characters</span>
              </div>
              <textarea
                id="cipher-text"
                value={cipherInput}
                onChange={(event) => {
                  setCipherInput(event.target.value)
                  setCopyMessage('')
                }}
                placeholder="Paste a message encrypted with this key..."
                spellCheck={false}
              />
              <button
                className="text-button use-latest"
                type="button"
                onClick={() => {
                  setCipherInput(cipherText)
                  setCopyMessage('')
                }}
              >
                Use the latest encrypted message <span aria-hidden="true">↗</span>
              </button>
            </div>

            <div className="editor-column result-column">
              <div className="field-heading">
                <span className="result-label"><span className="result-dot decoded-dot" />Decoded message</span>
                <span>{decodedText.length} characters</span>
              </div>
              <div className="result-box" aria-live="polite">
                {decodedText || <span className="placeholder">Your decoded message will appear here.</span>}
              </div>
              <div className="result-actions">
                <button
                  className="text-button"
                  type="button"
                  onClick={() => void copyToClipboard(decodedText)}
                  disabled={!decodedText}
                >
                  <span aria-hidden="true">▢</span>
                  Copy output
                </button>
                <span className="key-match">
                  <span className="check-mark" aria-hidden="true">✓</span>
                  Current key
                </span>
              </div>
            </div>

            <div className="round-trip-note">
              <span className="info-mark" aria-hidden="true">i</span>
              <span>Decoding only works with the same substitution key that was used to encrypt the message.</span>
            </div>
          </div>
        )}

        {copyMessage && <p className="copy-message" role="status">{copyMessage}</p>}

        <details className="key-details">
          <summary>
            <span className="key-summary-title">Your substitution key</span>
            <span className="key-summary-hint">See which letters map to each other</span>
          </summary>
          <div className="key-table" aria-label="Substitution alphabet">
            <div className="key-row">
              <span className="key-row-label">Plain</span>
              {ALPHABET.split('').map((letter) => <span key={letter}>{letter}</span>)}
            </div>
            <div className="key-row cipher-key-row">
              <span className="key-row-label">Cipher</span>
              {cipherAlphabet.split('').map((letter, index) => <span key={`${letter}-${index}`}>{letter}</span>)}
            </div>
          </div>
        </details>
      </section>

      <aside className="disclaimer">
        <span className="disclaimer-icon" aria-hidden="true">!</span>
        <p><strong>For learning, not for secrets.</strong> A substitution cipher is easy to break and should never be used to protect sensitive information.</p>
      </aside>

      <footer className="footer">
        <span>MADE FOR THE CURIOUS</span>
        <span>Your messages stay on this device.</span>
      </footer>
    </main>
  )
}

export default App
