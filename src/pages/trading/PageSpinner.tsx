/** Centered spinner shown while a page's gating query resolves. */
export default function PageSpinner() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand" />
    </div>
  )
}
