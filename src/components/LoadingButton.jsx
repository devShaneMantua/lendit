import React from 'react'

export default function LoadingButton({
  loading = false,
  loadingLabel = 'Loading',
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  title,
  ariaLabel,
  ...buttonProps
}) {
  const resolvedDisabled = disabled || loading

  return (
    <button
      type={type}
      className={`${className} ${loading ? 'is-loading' : ''}`.trim()}
      disabled={resolvedDisabled}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel || (loading ? loadingLabel : undefined)}
      aria-busy={loading || undefined}
      {...buttonProps}
    >
      {loading ? (
        <>
          <span className="button-spinner" aria-hidden="true" />
          <span>{loadingLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}