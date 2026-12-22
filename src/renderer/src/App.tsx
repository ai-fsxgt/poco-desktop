import { useState } from 'react'
import { Button } from '@/components/ui/button'
import logo from '../../../build/icon.png'

const { version, platform, arch } = window.poco
const system = platform === 'darwin' ? 'macOS' : 'Windows'

export default function App() {
  const [showVersion, setShowVersion] = useState(false)

  return (
    <main className="welcome flex min-h-screen flex-col items-center justify-center text-center">
      <img className="emblem" src={logo} alt="" draggable={false} />
      <h1 className="mt-7 text-5xl font-semibold tracking-[-0.045em]">Poco Desktop</h1>
      <p className="mt-3 text-base tracking-widest text-muted-foreground">智能办公助手</p>
      <Button
        type="button"
        className="mt-9"
        variant="outline"
        aria-expanded={showVersion}
        aria-controls="version"
        onClick={() => setShowVersion(!showVersion)}
      >
        版本信息
        <svg data-icon="inline-end" aria-hidden="true" viewBox="0 0 16 16" fill="none">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </Button>
      <div className="mt-3 h-5">
        <p id="version" hidden={!showVersion} className="text-sm text-muted-foreground select-text">
          v{version} · {system} · {arch}
        </p>
      </div>
    </main>
  )
}
