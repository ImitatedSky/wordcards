import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surface in the console; a proper error-reporting service would hook in here.
    console.error('ErrorBoundary caught an error', error, info)
  }

  private handleReset = () => {
    this.setState({ error: null })
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-[40vh] flex items-center justify-center p-6">
          <div className="max-w-md text-center">
            <h2 className="mb-3 text-xl font-bold">發生錯誤</h2>
            <p className="mb-4 break-words text-sm text-muted-foreground">
              {this.state.error.message}
            </p>
            <Button type="button" onClick={this.handleReset}>
              重試
            </Button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
