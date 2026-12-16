// Let Node run the game's TypeScript pixel code: "@/" -> src/, extensionless imports -> .ts
const SRC = new URL("../../src/", import.meta.url).href;
export async function resolve(spec, ctx, next) {
  if (spec.startsWith("@/")) spec = SRC + spec.slice(2);
  try {
    return await next(spec, ctx);
  } catch (e) {
    if ((spec.startsWith(".") || spec.startsWith("file:")) && !/\.\w+$/.test(spec)) return next(spec + ".ts", ctx);
    throw e;
  }
}
