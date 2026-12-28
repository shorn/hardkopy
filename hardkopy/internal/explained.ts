/** An error that says where it was. It keeps the stack of the one that was thrown, because
    that has the line in the site's file. */
export function explained(what: string, err: unknown): Error {
  const { message, stack = '', cause } = err instanceof Error ? err : new Error(String(err));
  // Node prints a cause that's undefined too.
  const error = new Error(`${what}: ${message}`, cause === undefined ? {} : { cause });
  error.stack = `Error: ${error.message}\n${stack.split('\n').filter((line) => /^\s+at /.test(line)).join('\n')}`;
  return error;
}
