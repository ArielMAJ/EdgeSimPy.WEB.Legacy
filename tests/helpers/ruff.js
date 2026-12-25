/**
 * In the place of Ruff, which is a program that browsers download and run. It says what a
 * test wrote in `problems`, and tidies the spaces around "=".
 */
let problems = () => [];
class Workspace {
  static fromToml() {
    return new Workspace();
  }
  check(code) {
    return problems(code);
  }
  format(code) {
    if (code.includes("!!")) throw new Error("Not Python");
    return code.replace(/ *= */g, " = ");
  }
}
module.exports = {
  __esModule: true,
  default: async () => {},
  Workspace,
  PositionEncoding: { Utf16: 1 },
  says: (next) => (problems = next),
};
