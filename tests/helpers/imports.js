/** Turns `import("x")`, which Jest can't run, into `require("x")` a moment later. */
module.exports = ({ template }) => {
  const later = template.expression(
    "Promise.resolve().then(() => require(FILE))"
  );
  return {
    visitor: {
      ImportExpression: (path) =>
        void path.replaceWith(later({ FILE: path.node.source })),
      CallExpression(path) {
        if (path.node.callee.type !== "Import") return;
        path.replaceWith(later({ FILE: path.node.arguments[0] }));
      },
    },
  };
};
