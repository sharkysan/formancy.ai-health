/** The name of the language `tag` is of, in the page's language: the browser's own, or the tag where it knows none. */
export function languageName(tag: string, page: string): string {
  try {
    return new Intl.DisplayNames([page], { type: 'language' }).of(tag) ?? tag
  } catch {
    return tag
  }
}
