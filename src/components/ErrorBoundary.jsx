import { Component } from 'react'
import { Sparkles, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-grid-dark flex min-h-screen w-full items-center justify-center p-6 text-[#1F1B18]">
          <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-xl ring-1 ring-black/6">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DC8E0A] text-white shadow-md">
              <Sparkles className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#6E655E]">
              We hit an unexpected hiccup. Reload to jump right back into Conocer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#DC8E0A] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Conocer
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
