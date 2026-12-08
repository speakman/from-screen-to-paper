/**
 * A visible text, supplied by the caller and read again on every `refresh()`,
 * so that a control's labels follow the page language. The controls in this
 * folder have no text of their own.
 */
export type Text = () => string
