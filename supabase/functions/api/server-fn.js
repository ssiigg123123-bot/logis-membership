// TanStack Start의 createServerFn 모양을 흉내 냅니다: 정의만 모아 두고 index.js가 실행합니다.
export function createServerFn(options = {}) {
  const def = { method: options.method || "POST", middleware: [], validator: null, handler: null };
  const builder = {
    middleware(list) {
      def.middleware = list;
      return builder;
    },
    validator(schema) {
      def.validator = schema;
      return builder;
    },
    inputValidator(schema) {
      def.validator = schema;
      return builder;
    },
    handler(fn) {
      def.handler = fn;
      def.__serverFn = true;
      return def;
    },
  };
  return builder;
}
