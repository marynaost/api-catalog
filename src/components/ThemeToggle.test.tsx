import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { ThemeToggle } from './ThemeToggle'

const root = document.documentElement

function stubStorage(theme: string | null) {
  const items = new Map(theme === null ? [] : [['theme', theme]])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  })
}

function blockStorage() {
  const block = () => {
    throw new DOMException('Access is denied', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: block, setItem: block })
}

beforeEach(() => stubStorage(null))

afterEach(() => {
  cleanup()
  root.classList.remove('dark')
  vi.unstubAllGlobals()
})

describe('ThemeToggle', () => {
  it('switches the theme and saves the choice', () => {
    root.classList.add('dark')
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(root.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(root.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeDefined()
  })

  it('switches the theme when the storage is blocked', () => {
    blockStorage()
    render(<ThemeToggle />)

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(root.classList.contains('dark')).toBe(true)
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeDefined()
  })
})

describe('theme script in index.html', () => {
  function runThemeScript(systemTheme: 'light' | 'dark') {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === `(prefers-color-scheme: ${systemTheme})`,
    }))
    const page = new DOMParser().parseFromString(indexHtml, 'text/html')
    const script = page.querySelector('head script:not([src])')!.textContent
    new Function(script)()
  }

  it.each([
    ['dark', 'light', true],
    ['light', 'dark', false],
    [null, 'dark', true],
    [null, 'light', false],
    ['unknown', 'dark', true],
    ['unknown', 'light', false],
  ] as const)('saved %s, system %s: dark is %s', (saved, system, isDark) => {
    stubStorage(saved)
    runThemeScript(system)

    expect(root.classList.contains('dark')).toBe(isDark)
  })

  it('uses the system theme when the storage is blocked', () => {
    blockStorage()
    runThemeScript('dark')

    expect(root.classList.contains('dark')).toBe(true)
  })
})
