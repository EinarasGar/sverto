// Rejections are swallowed on purpose: a failed warm must not turn a hover into a
// route error. The component that needs the data reports the failure itself.
export function warm(requests: readonly Promise<unknown>[]): void {
  for (const request of requests) {
    void request.catch(ignore)
  }
}

function ignore(): void {}
